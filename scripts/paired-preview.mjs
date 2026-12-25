// Built site on loopback. Only the operator and its socket on private Wi-Fi.
// No public tunnel, cloud account, development tools or repo files on the LAN.
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { BlockList } from 'node:net';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { readFile } from 'node:fs/promises';
import { WebSocketServer } from 'ws';
import { createRuntime } from '../studio/pairing/runtime.mjs';
import { serveStatic } from './hero-preview.mjs';

// Use the local QR encoder bundled with npm. Pairing links never leave this machine for encoding.
const require = createRequire(import.meta.url);
const npmDir = process.env.npm_execpath
  ? dirname(dirname(process.env.npm_execpath))
  : join(dirname(process.execPath), 'node_modules', 'npm');
const qrPath = join(npmDir, 'node_modules', 'qrcode-terminal', 'vendor', 'QRCode');
const QRCode = require(qrPath);
const ecc = require(join(qrPath, 'QRErrorCorrectLevel'));
function matrix(link) {
  const qr = new QRCode(0, ecc.M);
  qr.addData(link);
  qr.make();
  return qr.modules.map((row) => row.map(Number).join(''));
}

const loop = '127.0.0.1';
const port = 4321;
const desktop = 'http://' + loop + ':' + port;
const adapter = process.env.PAIR_INTERFACE || 'Wi-Fi';
const wifi = networkInterfaces()[adapter]?.find(
  (ip) =>
    ip.family === 'IPv4' &&
    !ip.internal &&
    /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip.address),
);
const subnet = new BlockList();
if (wifi) subnet.addSubnet(wifi.address, Number(wifi.cidr.split('/')[1]));
const phone = wifi ? 'http://' + wifi.address + ':' + port : desktop;
const { runtime, dispatch } = createRuntime(desktop, phone);
await runtime.ready;
const files = new Map([
  ['/pair/operator/', ['operator.html', 'text/html; charset=utf-8']],
  ['/pair/operator.css', ['operator.css', 'text/css']],
  ['/pair/client.js', ['client.js', 'text/javascript']],
]);
const wsServer = new WebSocketServer({ noServer: true, maxPayload: 192, perMessageDeflate: false });
// Check the browser hop only. A phone losing Wi-Fi must not leave a
// phantom operator attached, and pings must not wake the Durable Object.
const awaitingPong = new WeakSet();
setInterval(() => {
  for (const ws of wsServer.clients) {
    if (awaitingPong.has(ws)) ws.terminate();
    else if (ws.readyState === 1) {
      awaitingPong.add(ws);
      ws.ping();
    }
  }
}, 15000).unref();

function budget(max, period) {
  let count = 0,
    reset = 0;
  return () => {
    if (reset <= Date.now()) {
      count = 0;
      reset = Date.now() + period;
    }
    return ++count <= max;
  };
}
const creation = budget(10, 60000);
function serverAt(origin, lan) {
  const upgrades = budget(24, 10000);
  const host = new URL(origin).host;
  const allowed = (req) =>
    req.headers.host === host && (!lan || subnet.check(req.socket.remoteAddress));
  const server = createServer({ maxHeaderSize: 8192 }, async (req, res) => {
    if (!allowed(req)) return res.writeHead(403).end();
    if (!lan && !req.url.startsWith('/pair/')) return serveStatic(req, res);
    res.setHeader('cache-control', 'no-store');
    res.setHeader('referrer-policy', 'no-referrer');
    res.setHeader('x-content-type-options', 'nosniff');
    res.setHeader(
      'content-security-policy',
      "default-src 'none'; style-src 'self'; script-src 'self'; frame-ancestors 'none'; base-uri 'none'; connect-src ws://" +
        host,
    );
    try {
      if (req.method === 'GET' && files.has(req.url)) {
        const [file, type] = files.get(req.url);
        const data = await readFile(new URL('../studio/pairing/' + file, import.meta.url));
        return res.writeHead(200, { 'content-type': type }).end(data);
      }
      if (lan || req.url !== '/pair/session' || req.method !== 'POST')
        return res.writeHead(404).end();
      if (
        req.headers.origin !== desktop ||
        req.headers['x-pair'] !== 'open' ||
        req.headers['transfer-encoding'] ||
        Number(req.headers['content-length'] ?? 0) !== 0
      )
        return res.writeHead(403).end();
      if (!creation()) return res.writeHead(429).end();
      const result = await dispatch(req.url, desktop);
      if (!result.ok) throw Error();
      const { room, desktop: key, operator, expires } = await result.json();
      const link = '/pair/operator/#' + room + '.' + operator;
      res.writeHead(200, { 'content-type': 'application/json' }).end(
        JSON.stringify({
          room,
          key,
          expires,
          link,
          lan: Boolean(wifi),
          matrix: wifi ? matrix(phone + link) : null,
        }),
      );
    } catch {
      res.writeHead(503).end();
    }
  });
  server.maxConnections = lan ? 24 : 128;
  server.on('upgrade', async (req, socket, head) => {
    socket.on('error', () => socket.destroy());
    const match = /^\/pair\/socket\/(desktop|operator)\/[a-f0-9]{64}$/.exec(req.url);
    const token = /^pair\.([a-f0-9]{32})$/.exec(req.headers['sec-websocket-protocol']);
    if (
      !allowed(req) ||
      req.headers.origin !== origin ||
      !match ||
      !token ||
      (lan && match[1] !== 'operator') ||
      !upgrades()
    )
      return socket.destroy();
    // The local boundary enforces a wire size limit. The Worker owns the
    // actual upgrade, credentials, role checks and all state transitions.
    wsServer.handleUpgrade(req, socket, head, async (downstream) => {
      let upstream;
      downstream.on('pong', () => awaitingPong.delete(downstream));
      downstream.on('error', () => downstream.terminate());
      downstream.on('close', () => upstream?.close(1000, 'Left'));
      try {
        const result = await dispatch(req.url, origin, token[1]);
        if (!result.webSocket) {
          const code = { 403: 4003, 410: 4001, 429: 4008 }[result.status] ?? 1011;
          return downstream.close(code);
        }
        upstream = result.webSocket;
        upstream.addEventListener('message', (e) => {
          if (downstream.readyState === 1) downstream.send(e.data);
        });
        upstream.addEventListener('close', (e) => downstream.close(e.code >= 4000 ? e.code : 1000));
        upstream.addEventListener('error', () => downstream.close(1011));
        downstream.on('message', (bytes, binary) => {
          if (binary) return downstream.close(1008);
          if (upstream.readyState === 1) upstream.send(bytes.toString('utf8'));
        });
        upstream.accept();
        if (downstream.readyState !== 1) upstream.close(1000, 'Left');
      } catch {
        downstream.close(1011);
      }
    });
  });
  return server.listen(port, new URL(origin).hostname, () =>
    console.log(
      lan
        ? 'Operator only ' + origin + '/pair/operator/ (scan a fresh QR)'
        : 'Desktop ' + origin + '/',
    ),
  );
}
const local = serverAt(desktop, false);
const mobile = wifi && serverAt(phone, true);
if (!wifi) console.warn('No private IPv4 on ' + adapter + '. Same-device mode only.');
async function shutdown() {
  local.close();
  mobile?.close();
  for (const ws of wsServer.clients) ws.terminate();
  await runtime.dispose();
  process.exit(0);
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

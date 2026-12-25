// Loopback-only preview of the combined Astro + Vite tree with the built CSP.
// Refreshes its compressed response cache when the file changes on disk.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';
import { composer } from './lib/cloudflare-headers.mjs';

const dir = resolve('dist');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.glb': 'model/gltf-binary',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.pdf': 'application/pdf',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain',
  '.xml': 'application/xml',
};
const cache = new Map();
export async function serveStatic(req, res) {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    let file = resolve(dir, '.' + path);
    if ((file !== dir && !file.startsWith(dir + sep)) || !['GET', 'HEAD'].includes(req.method))
      throw Error();
    if ((await stat(file)).isDirectory()) {
      if (!path.endsWith('/')) {
        res.writeHead(308, { location: encodeURI(path + '/') }).end();
        return;
      }
      file = resolve(file, 'index.html');
    }
    const ext = extname(file);
    if (!Object.hasOwn(types, ext)) throw Error();
    const { mtimeMs } = await stat(file);
    const compressed =
      /\bbr\b/.test(req.headers['accept-encoding']) &&
      /\.(css|js|glb|svg|json|html|txt)$/.test(file);
    const key = (compressed ? 'br:' : '') + file;
    let payload = cache.get(key);
    if (!payload || payload.mtimeMs !== mtimeMs) {
      const raw = await readFile(file);
      const body = compressed
        ? brotliCompressSync(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } })
        : raw;
      payload = { mtimeMs, body };
      cache.set(key, payload);
    }
    const headers = composer(await readFile(resolve(dir, '_headers'), 'utf8'))(path);
    res.writeHead(200, {
      ...headers,
      'content-type': types[ext],
      'content-length': payload.body.length,
      'cache-control': 'no-store',
      vary: 'Accept-Encoding',
      ...(compressed ? { 'content-encoding': 'br' } : {}),
    });
    res.end(req.method === 'HEAD' ? undefined : payload.body);
  } catch {
    res.writeHead(404).end('Not found');
  }
}
if (import.meta.main) {
  createServer(serveStatic).listen(4321, '127.0.0.1', () =>
    console.log('Preview http://127.0.0.1:4321/'),
  );
}

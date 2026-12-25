import { DurableObject } from 'cloudflare:workers';

const unavailable = (status) => new Response(null, { status });
const secret = () => crypto.randomUUID().replaceAll('-', '');
const actions = new Set(['light', 'clean', 'tap']);

// Only the local preview gateway can forward requests to workerd. Roles are
// capabilities, separate from the public room identifier and from each other.
export default {
  async fetch(req, env) {
    if (!env.GATE || req.headers.get('x-gate') !== env.GATE) return unavailable(403);
    const path = new URL(req.url).pathname;
    const desktop = req.headers.get('origin') === env.DESKTOP;
    if (path === '/pair/session' && req.method === 'POST' && desktop) {
      const id = env.ROOMS.newUniqueId();
      return env.ROOMS.get(id).fetch(req);
    }
    const match = /^\/pair\/socket\/(desktop|operator)\/([a-f0-9]{64})$/.exec(path);
    if (!match || req.method !== 'GET' || req.headers.get('upgrade')?.toLowerCase() !== 'websocket')
      return unavailable(400);
    if (!desktop && (match[1] !== 'operator' || req.headers.get('origin') !== env.PHONE))
      return unavailable(403);
    let id;
    try {
      id = env.ROOMS.idFromString(match[2]);
    } catch {
      return unavailable(404);
    }
    return env.ROOMS.get(id).fetch(req);
  },
};

export class PairRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
  }

  session() {
    // Also handles stale links after deleteAll, without recreating any tables.
    if (!this.sql.exec("SELECT 1 FROM sqlite_master WHERE name = 'session'").toArray().length)
      return null;
    return this.sql.exec('SELECT * FROM session').toArray()[0];
  }

  async fetch(req) {
    if (req.method === 'POST') {
      const desktop = secret(),
        operator = secret();
      const expires = Date.now() + Number(this.env.TTL_MS);
      this.sql.exec('CREATE TABLE session (desktop TEXT, operator TEXT, expires INTEGER)');
      this.sql.exec('INSERT INTO session VALUES (?, ?, ?)', desktop, operator, expires);
      this.sql.exec(
        'CREATE TABLE tickets (n INTEGER PRIMARY KEY, id TEXT UNIQUE, op TEXT UNIQUE, action TEXT, phase TEXT)',
      );
      this.sql.exec('CREATE TABLE limits (role TEXT PRIMARY KEY, start INTEGER, count INTEGER)');
      await this.ctx.storage.setAlarm(expires);
      return Response.json({ room: this.ctx.id.toString(), desktop, operator, expires });
    }
    const s = this.session();
    if (!s || Date.now() >= s.expires) return unavailable(410);
    const role = new URL(req.url).pathname.split('/')[3];
    if (req.headers.get('x-key') !== s[role]) return unavailable(403);
    if (this.ctx.getWebSockets(role).length >= 3) return unavailable(429);
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1], [role]);
    pair[1].serializeAttachment({ role });
    this.broadcast(s);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  latest() {
    return (
      this.sql
        .exec('SELECT n, id, action, phase FROM tickets ORDER BY n DESC LIMIT 1')
        .toArray()[0] ?? null
    );
  }

  broadcast(s, skip) {
    const sockets = this.ctx.getWebSockets().filter((ws) => ws !== skip && ws.readyState === 1);
    const connected = new Set(sockets.map((ws) => ws.deserializeAttachment().role));
    const snapshot = JSON.stringify({
      type: 'state',
      expires: s.expires,
      now: Date.now(),
      ticket: this.latest(),
      desktop: connected.has('desktop'),
      operator: connected.has('operator'),
    });
    for (const ws of sockets) ws.send(snapshot);
  }

  // Budgets survive hibernation and reconnects. Entire read/change/broadcast
  // path is synchronous. The storage output gate holds sends until commit.
  webSocketMessage(ws, raw) {
    const s = this.session();
    if (!s || Date.now() >= s.expires) return ws.close(4001, 'Expired');
    const { role } = ws.deserializeAttachment();
    const fail = (error) => ws.send(JSON.stringify({ type: 'error', error }));
    const now = Date.now();
    const prior = this.sql.exec('SELECT * FROM limits WHERE role = ?', role).toArray()[0];
    if (!prior || prior.start + 10000 <= now)
      this.sql.exec('INSERT OR REPLACE INTO limits VALUES (?, ?, 1)', role, now);
    else if (prior.count >= 10) return ws.close(4008, 'Rate limit');
    else this.sql.exec('UPDATE limits SET count=count+1 WHERE role=?', role);
    if (typeof raw !== 'string' || raw.length > 192) return ws.close(1008, 'Invalid packet');
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return fail('invalid');
    }
    if (
      !msg ||
      typeof msg !== 'object' ||
      Object.keys(msg).length !== 2 ||
      typeof msg.id !== 'string' ||
      !(role === 'operator' ? /^[a-f0-9]{32}$/ : /^[a-f0-9]{12}$/).test(msg.id)
    )
      return fail('invalid');
    const current = this.latest();
    if (role === 'operator') {
      if (!actions.has(msg.action)) return fail('invalid');
      const duplicate = this.sql.exec('SELECT action FROM tickets WHERE op=?', msg.id).toArray()[0];
      if (duplicate) {
        if (duplicate.action !== msg.action) return fail('invalid');
        return this.broadcast(s);
      }
      if (current && current.phase !== 'resolved') return fail('busy');
      if (current?.n >= 20) return fail('limit');
      this.sql.exec(
        "INSERT INTO tickets(id, op, action, phase) VALUES (?, ?, ?, 'reported')",
        secret().slice(0, 12),
        msg.id,
        msg.action,
      );
    } else {
      if (msg.id !== current?.id) return fail('stale');
      const next = current.phase === 'reported' ? 'acknowledged' : 'resolved';
      if (msg.phase === current.phase) return this.broadcast(s);
      if (msg.phase !== next) return fail('invalid');
      this.sql.exec('UPDATE tickets SET phase=? WHERE id=?', next, msg.id);
    }
    this.broadcast(s);
  }

  webSocketClose(ws, code, reason) {
    if (ws.readyState < 2) ws.close(code, reason);
    const s = this.session();
    if (s && Date.now() < s.expires) this.broadcast(s, ws);
  }
  webSocketError(ws) {
    this.webSocketClose(ws, 1011, 'Disconnected');
  }
  async alarm() {
    for (const ws of this.ctx.getWebSockets()) ws.close(4001, 'Expired');
    await this.ctx.storage.deleteAll();
  }
}

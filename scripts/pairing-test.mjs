// Protocol checks on an isolated, short-lived local workerd instance.
import assert from 'node:assert/strict';
import { createRuntime } from '../studio/pairing/runtime.mjs';

const desk = 'http://127.0.0.1:4321';
const mobile = 'http://192.168.1.10:4321';
const { runtime, dispatch } = createRuntime(desk, mobile, 5500);
function inbox(socket) {
  const events = [],
    pending = [];
  function push(value) {
    if (pending.length) pending.shift()(value);
    else events.push(value);
  }
  socket.addEventListener('message', (event) => push(JSON.parse(event.data)));
  socket.addEventListener('close', (event) => push({ close: event.code }));
  socket.accept();
  return {
    send: (msg) => socket.send(typeof msg === 'string' ? msg : JSON.stringify(msg)),
    disconnect: () => socket.close(1000),
    async next() {
      if (events.length) return events.shift();
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(Error('Missing Worker event')), 9000);
        pending.push((data) => {
          clearTimeout(timer);
          resolve(data);
        });
      });
    },
  };
}
const open = (s, role, origin, token = s[role]) =>
  dispatch('/pair/socket/' + role + '/' + s.room, origin, token);
const create = async () => (await dispatch('/pair/session', desk)).json();
async function join(s, role) {
  const r = await open(s, role, role === 'desktop' ? desk : mobile);
  assert.equal(r.status, 101);
  return inbox(r.webSocket);
}
try {
  await runtime.ready;
  assert.equal((await dispatch('/pair/session', mobile)).status, 400);
  const a = await create(),
    b = await create();
  assert.notEqual(a.room, b.room);
  assert.notEqual(a.desktop, a.operator);
  assert.equal((await open(a, 'desktop', mobile)).status, 403);
  assert.equal((await open(a, 'operator', mobile, b.operator)).status, 403);
  assert.equal((await open(a, 'desktop', desk, a.operator)).status, 403);
  const desktop = await join(a, 'desktop');
  assert.equal((await desktop.next()).operator, false);
  const phone = await join(a, 'operator');
  assert.equal((await desktop.next()).operator, true);
  assert.equal((await phone.next()).ticket, null);
  const report = { id: 'a'.repeat(32), action: 'light' };
  phone.send({ ...report, extra: 'no' });
  assert.equal((await phone.next()).error, 'invalid');
  phone.send({ ...report, action: 'other' });
  assert.equal((await phone.next()).error, 'invalid');
  phone.send(report);
  const created = (await desktop.next()).ticket;
  assert.match(created.id, /^[0-9a-f]{12}$/);
  assert.equal(created.phase, 'reported');
  assert.deepEqual((await phone.next()).ticket, created);
  phone.send(report);
  assert.deepEqual((await desktop.next()).ticket, created);
  assert.deepEqual((await phone.next()).ticket, created);
  phone.send({ ...report, id: 'b'.repeat(32) });
  assert.equal((await phone.next()).error, 'busy');
  phone.send({ id: created.id, phase: 'acknowledged' });
  assert.equal((await phone.next()).error, 'invalid');
  desktop.send({ id: created.id, phase: 'resolved' });
  assert.equal((await desktop.next()).error, 'invalid');
  for (const phase of ['acknowledged', 'resolved']) {
    desktop.send({ id: created.id, phase });
    assert.equal((await phone.next()).ticket.phase, phase);
    assert.equal((await desktop.next()).ticket.phase, phase);
  }
  phone.send(report);
  assert.equal((await phone.next()).ticket.phase, 'resolved');
  assert.equal((await desktop.next()).ticket.n, 1);
  const isolated = await join(b, 'operator');
  assert.equal((await isolated.next()).ticket, null);
  for (let i = 0; i < 10; i++) {
    isolated.send('bad');
    assert.equal((await isolated.next()).error, 'invalid');
  }
  isolated.send('bad');
  assert.equal((await isolated.next()).close, 4008);
  const second = await join(a, 'operator');
  assert.equal((await second.next()).ticket.phase, 'resolved');
  await phone.next();
  await desktop.next();
  second.send(' '.repeat(193));
  assert.equal((await second.next()).close, 1008);
  console.log(
    'Authenticated roles, room isolation, validation, duplicate reports, ordering, reconnect and limits passed.',
  );
  // Presence changes may precede the real alarm.
  for (const peer of [desktop, phone]) {
    let event;
    do {
      event = await peer.next();
    } while (event.type === 'state');
    assert.equal(event.close, 4001);
  }
  assert.equal((await open(a, 'operator', mobile)).status, 410);
  assert.equal((await open(a, 'desktop', desk)).status, 410);
  console.log('Expiry alarm closed both roles. Both stale links refused.');
} finally {
  await runtime.dispose();
}

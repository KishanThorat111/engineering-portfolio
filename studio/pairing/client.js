// This module is requested only inside the local pairing preview.
const $ = (id) => document.getElementById('pair-' + id);
const operator = Boolean(document.getElementById('operator'));
const buttons = [...document.querySelectorAll('button[data-action]')];
const titles = { light: 'Faulty ward light', clean: 'Urgent cleaning', tap: 'Leaking tap' };
const phases = ['reported', 'acknowledged', 'resolved'];
const labels = ['Reported', 'Acknowledged', 'Resolved'];
let session, socket, ticket, deadline, timer, retry, timeout;
let attempts = 0,
  lastSignal = '',
  ready = false;

function signal(phase = '') {
  if (operator || lastSignal === phase) return;
  lastSignal = phase;
  window.dispatchEvent(new CustomEvent('pair-state', { detail: phase }));
}

function lock(disabled) {
  for (const button of buttons) button.disabled = disabled;
  if (!operator) $('next').disabled = disabled;
}

function stop(message, expired = false) {
  ready = false;
  clearTimeout(retry);
  clearTimeout(timeout);
  const previous = socket;
  socket = null;
  previous?.close();
  signal();
  lock(true);
  $('status').textContent = message;
  $('label').textContent = 'Local demonstration';
  $('ticket').hidden = true;
  if (!operator) {
    $('connect').hidden = $('next').hidden = true;
    $('tab').removeAttribute('href');
  }
  if (expired) {
    session = null;
    clearInterval(timer);
    $('clock').textContent = '';
    if (operator) sessionStorage.removeItem('operator-link');
    else {
      $('code').width = 0;
      $('code').hidden = true;
    }
  }
  $('retry').textContent = expired ? 'Start new session' : 'Try again';
  $('retry').hidden = expired && operator;
}

function tick() {
  const left = Math.ceil((deadline - Date.now()) / 1000);
  if (left <= 0) return stop('Session expired. Scan a fresh code to pair again.', true);
  $('clock').textContent =
    Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') + ' left';
}

function render(state) {
  clearTimeout(timeout);
  ready = true;
  attempts = 0;
  deadline = Date.now() + state.expires - state.now;
  clearInterval(timer);
  timer = setInterval(tick, 1000);
  tick();
  if (!session) return;
  $('label').textContent = 'Live local Worker / Durable Object session';
  $('retry').hidden = true;
  const peer = operator ? state.desktop : state.operator;
  $('status').textContent = peer
    ? operator
      ? 'Desktop connected'
      : 'Operator connected'
    : operator
      ? 'Waiting for desktop'
      : 'Waiting for operator';
  ticket = state.ticket;
  const active = ticket && ticket.phase !== 'resolved';
  if (ticket) {
    $('ref').textContent = 'DEMO / ' + ticket.id.toUpperCase();
    $('title').textContent = titles[ticket.action];
    const step = phases.indexOf(ticket.phase);
    $('phase').textContent = labels[step];
    document
      .querySelectorAll('#pair-ticket li')
      .forEach((item, i) => item.classList.toggle('done', i <= step));
    signal(ticket.phase);
  } else signal();
  $('ticket').hidden = !ticket;
  if (operator) {
    document.getElementById('actions').hidden = Boolean(active);
    lock(!peer || Boolean(active));
  } else {
    $('tab').target = '_blank';
    $('tab').rel = 'noopener noreferrer';
    $('tab').href = session.link;
    $('connect').hidden = Boolean(ticket && peer);
    $('next').hidden = !active;
    $('next').textContent = ticket?.phase === 'reported' ? 'Acknowledge' : 'Resolve';
    lock(false);
  }
}

function reconnect() {
  if (!session || socket) return;
  clearTimeout(retry);
  $('retry').hidden = true;
  $('status').textContent = 'Connecting…';
  const role = operator ? 'operator' : 'desktop';
  const ws = new WebSocket(
    'ws://' + location.host + '/pair/socket/' + role + '/' + session.room,
    'pair.' + session.key,
  );
  socket = ws;
  timeout = setTimeout(() => ws.close(), 6000);
  ws.onmessage = (event) => {
    if (socket !== ws) return;
    const data = JSON.parse(event.data);
    if (data.type === 'state') render(data);
    else if (data.error === 'limit')
      stop('Ticket limit reached. Start a fresh session on desktop.', true);
    else {
      clearTimeout(timeout);
      $('status').textContent = 'Request declined. Check the current ticket.';
      lock(false);
    }
  };
  ws.onclose = ({ code }) => {
    if (socket !== ws) return;
    if (code === 4001 || code === 4003)
      return stop('Session expired or invalid. Scan a fresh code.', true);
    if (code === 4008) return stop('Session limit reached. Wait a moment and retry.');
    stop('Disconnected. No updates while offline.');
    if (++attempts <= 3 && navigator.onLine) retry = setTimeout(reconnect, attempts * 1400);
  };
}

function submit(message) {
  if (!ready || socket?.readyState !== WebSocket.OPEN) return;
  lock(true);
  socket.send(JSON.stringify(message));
  // A missing confirmation must never turn into a speculative success.
  timeout = setTimeout(() => socket?.close(), 6000);
}

async function create() {
  $('retry').hidden = true;
  $('status').textContent = 'Creating local session…';
  try {
    const res = await fetch('/pair/session', {
      method: 'POST',
      headers: { 'x-pair': 'open' },
      signal: AbortSignal.timeout(6000),
    });
    if (res.status === 429) return stop('Session limit reached. Try again in a minute.');
    if (!res.ok) throw Error();
    session = await res.json();
    const qr = $('code');
    qr.hidden = !session.lan;
    if (session.lan) {
      const matrix = session.matrix;
      qr.width = qr.height = (matrix.length + 8) * 10;
      const ctx = qr.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, qr.width, qr.height);
      ctx.fillStyle = '#061520';
      matrix.forEach((row, y) =>
        [...row].forEach((cell, x) => {
          if (cell === '1') ctx.fillRect((x + 4) * 10, (y + 4) * 10, 10, 10);
        }),
      );
    }
    $('hint').textContent = session.lan
      ? 'Scan with your phone on the same Wi-Fi.'
      : 'Wi-Fi unavailable. Pair in this browser.';
    reconnect();
  } catch {
    session = null;
    stop('Local Worker unavailable. The layer inspection still works.');
  }
}

$('retry').onclick = () => {
  attempts = 0;
  clearTimeout(retry);
  if (session) reconnect();
  else if (!operator) create();
};
window.addEventListener('offline', () => {
  if (session) stop('Offline. Reconnect to resume.');
});
window.addEventListener('online', reconnect);
window.addEventListener('pagehide', () => {
  if (session) stop('Disconnected.');
});
window.addEventListener('pageshow', (e) => {
  if (e.persisted) reconnect();
});

export function startDesktop() {
  $('next').onclick = () =>
    submit({ id: ticket.id, phase: ticket.phase === 'reported' ? 'acknowledged' : 'resolved' });
  create();
}

if (operator) {
  const link = location.hash.slice(1) || sessionStorage.getItem('operator-link') || '';
  history.replaceState(null, '', location.pathname);
  if (/^[a-f0-9]{64}\.[a-f0-9]{32}$/.test(link)) {
    sessionStorage.setItem('operator-link', link);
    const [room, key] = link.split('.');
    session = { room, key };
    for (const button of buttons)
      button.onclick = () => {
        // The LAN origin is HTTP. getRandomValues also works outside secure contexts.
        const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
          b.toString(16).padStart(2, '0'),
        ).join('');
        submit({ id, action: button.dataset.action });
      };
    reconnect();
  } else stop('Scan a fresh code from Physical entry to begin.', true);
}

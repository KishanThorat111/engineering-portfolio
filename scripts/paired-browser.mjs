// Run with the paired preview listening. Decode the actual desktop pixels
// in memory (Python + OpenCV). Never save a session link or QR screenshot.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';

const url = 'http://127.0.0.1:4321/';
const wifi = networkInterfaces()[process.env.PAIR_INTERFACE || 'Wi-Fi']?.find(
  (ip) => ip.family === 'IPv4',
);
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--enable-gpu',
    '--ignore-gpu-blocklist',
    '--force_high_performance_gpu',
    ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []),
  ],
});
const errors = [];
const observe = (page) => {
  page.setDefaultTimeout(9000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (e) => {
    if (e.type() === 'error' && !e.text().includes('503') && !e.text().includes('404'))
      errors.push(e.text());
  });
};
async function open(page) {
  observe(page);
  await page.goto(url);
  await page.locator('#inspect').click();
  await page.locator('.assembly-row[data-select="0"]').click();
  await page.locator('[data-page="0"] #pairing-preview summary').click();
}
const text = async (page, id, expected) =>
  page.waitForFunction(
    ([id, expected]) => document.querySelector('#pair-' + id)?.textContent.includes(expected),
    [id, expected],
  );
const shot = (page, name) =>
  page.screenshot({
    path: 'build/hero/pair-' + name + '.png',
    mask: [page.locator('#pair-code:visible')],
    maskColor: '#f6f3ed',
  });
async function measure() {
  const canvas = document.querySelector('#world');
  const gl = canvas.getContext('webgl2');
  const original = gl.drawElements;
  const frames = [];
  const buffers = new Set();
  const start = performance.now();
  let drew = false;
  gl.drawElements = function (...args) {
    drew = true;
    return original.apply(gl, args);
  };
  try {
    await new Promise((resolve) => {
      const sample = (t) => {
        if (drew) {
          frames.push(t);
          buffers.add(canvas.width + 'x' + canvas.height);
        }
        drew = false;
        if (t - start < 4200) requestAnimationFrame(sample);
        else resolve();
      };
      requestAnimationFrame(sample);
    });
  } finally {
    gl.drawElements = original;
  }
  const sorted = frames
    .slice(1)
    .map((t, i) => t - frames[i])
    .sort((a, b) => a - b);
  return {
    buffers: [...buffers],
    drawFps: (1000 * (frames.length - 1)) / (frames.at(-1) - frames[0]),
    p95: sorted[Math.ceil(sorted.length * 0.95) - 1],
  };
}
try {
  await mkdir('build/hero', { recursive: true });
  const page = await browser.newPage({ viewport: { width: 3840, height: 2160 } });
  await page.addInitScript(() => {
    window.transitions = [];
    addEventListener('pair-state', (e) => window.transitions.push(e.detail));
  });
  await open(page);
  await text(page, 'status', 'Waiting for operator');
  await page.waitForTimeout(950);
  await shot(page, 'desktop');
  const tabLink = await page.locator('#pair-tab').getAttribute('href');
  if (!wifi) throw Error('No Wi-Fi interface for the QR test');
  const pixels = await page.locator('#pair-code').screenshot();
  const decoded = execFileSync(
    'python',
    [
      '-c',
      [
        'import cv2,numpy as np,sys',
        'img=cv2.imdecode(np.frombuffer(sys.stdin.buffer.read(),np.uint8),0)',
        'print(cv2.QRCodeDetector().detectAndDecode(img)[0])',
      ].join(';'),
    ],
    { input: pixels, encoding: 'utf8' },
  ).trim();
  const lan = 'http://' + wifi.address + ':4321';
  assert.ok(decoded === lan + tabLink, 'QR did not decode to the operator capability');
  assert.equal((await fetch(lan + '/')).status, 404);
  assert.equal((await fetch(lan + '/pair/session', { method: 'POST' })).status, 404);
  assert.equal((await fetch(url + 'pair/session', { method: 'POST' })).status, 403);
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  observe(phone);
  await phone.goto(decoded);
  await text(phone, 'status', 'Desktop connected');
  await text(page, 'status', 'Operator connected');
  assert.ok(phone.url() === lan + '/pair/operator/');
  for (const name of [
    'Report a faulty ward light',
    'Request urgent cleaning',
    'Report a leaking tap',
  ]) {
    assert.ok(await phone.getByRole('button', { name, exact: true }).isEnabled(), name);
  }
  const announced = async (phase) => {
    for (const device of [phone, page]) {
      const live = device.getByRole('status').filter({ hasText: phase });
      await live.waitFor({ state: 'visible' });
      assert.match(await live.ariaSnapshot(), new RegExp(phase));
    }
  };
  await shot(phone, 'operator');
  assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  console.log(
    'Decoded 4K canvas. Emulated phone connected via LAN. LAN root and session creation denied.',
  );
  // Allow the normal adaptive governor a full recovery window after
  // lossless screenshot capture and the launch of the second context.
  await page.waitForTimeout(11000);
  const motion = page.evaluate(measure);
  await phone.locator('[data-action="light"]').tap();
  await text(page, 'phase', 'Reported');
  await text(phone, 'phase', 'Reported');
  await announced('Reported');
  const ref = await page.locator('#pair-ref').innerText();
  assert.equal(await phone.locator('#pair-ref').innerText(), ref);
  await page.waitForTimeout(880);
  await page.locator('#pair-next').click();
  await text(phone, 'phase', 'Acknowledged');
  await announced('Acknowledged');
  await page.waitForTimeout(930);
  await page.locator('#pair-next').click();
  await text(phone, 'phase', 'Resolved');
  await text(page, 'phase', 'Resolved');
  await announced('Resolved');
  const fps = await motion;
  assert.ok(fps.drawFps > 0);
  console.log('Paired 4K ticket cycle', fps);
  assert.deepEqual(await page.evaluate(() => window.transitions), [
    'reported',
    'acknowledged',
    'resolved',
  ]);
  await shot(page, 'resolved');
  await shot(phone, 'resolved-mobile');
  await phone.reload();
  await text(phone, 'phase', 'Resolved');
  await phone.locator('[data-action="clean"]').tap();
  await text(page, 'title', 'Urgent cleaning');
  await text(page, 'phase', 'Reported');
  assert.notEqual(await page.locator('#pair-ref').innerText(), ref);
  await shot(page, 'ticket');
  await phone.close();
  await text(page, 'status', 'Waiting for operator');
  const [tab] = await Promise.all([
    page.context().waitForEvent('page'),
    page.locator('#pair-tab').click(),
  ]);
  observe(tab);
  await text(tab, 'title', 'Urgent cleaning');
  await page.locator('#pair-next').click();
  await text(tab, 'phase', 'Acknowledged');
  await page.locator('#pair-next').click();
  await text(tab, 'phase', 'Resolved');
  await tab.locator('[data-action="tap"]').click();
  await text(page, 'title', 'Leaking tap');
  await page.context().setOffline(true);
  await text(page, 'status', 'Offline');
  assert.equal(await page.locator('#pair-next').isVisible(), false);
  await page.context().setOffline(false);
  await text(page, 'status', 'Operator connected');
  await text(page, 'phase', 'Reported');
  console.log('All three actions, shared IDs, reload, direct tab fallback and reconnect passed.');
  await tab.close();
  await page.close();

  const offline = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    reducedMotion: 'reduce',
  });
  await offline.route('**/pair/session', (route) => route.fulfill({ status: 503, body: '' }), {
    times: 1,
  });
  await open(offline);
  await text(offline, 'status', 'Worker unavailable');
  assert.equal(await offline.locator('#pair-tab').isVisible(), false);
  assert.equal(await offline.locator('#pair-code').isVisible(), false);
  await offline.locator('#pair-retry').click();
  await text(offline, 'status', 'Waiting for operator');
  await shot(offline, 'laptop');
  await offline.keyboard.press('Escape');
  await offline.locator('.assembly-row[data-select="1"]').click();
  await offline.locator('#layer-1').waitFor();
  assert.deepEqual(errors, []);
  console.log('Worker 503, retry, reduced motion and continued inspection passed.');
} finally {
  await browser.close();
}

// Run against the combined local build so the real static headers apply.
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright-core';

const root = 'http://127.0.0.1:4321';
const pages = [
  'about',
  'experience',
  'engineering',
  'systems',
  'cv',
  'systems/hospital-operations',
  'systems/menu-platform',
  'systems/electrical-platform',
];
const dir = 'build/review';
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
function monitor(page) {
  page.setDefaultTimeout(6000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  page.on('request', (r) => {
    if (/\/pair\/|\.glb$|\/health|\/v1\//.test(r.url())) errors.push(r.url());
  });
}
async function layout(page, route) {
  await page.evaluate(() => document.fonts.ready);
  const width = page.viewportSize().width;
  const stats = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - innerWidth,
    moving: document.getAnimations().length,
    hidden: [...document.querySelectorAll('[data-reveal]')].filter(
      (el) => getComputedStyle(el).opacity === '0',
    ).length,
    links: [...document.querySelectorAll('a[href^="#"]')]
      .filter((a) => !document.getElementById(a.hash.slice(1)))
      .map((a) => a.hash),
  }));
  assert.deepEqual(
    stats,
    { overflow: 0, moving: 0, hidden: 0, links: [] },
    route + ' at ' + width + 'px ' + JSON.stringify(stats),
  );
}
const galleries = {
  'systems/hospital-operations': ['clinical', 'clean', 'dashboard', 'ticket', 'report', 'kiosk'],
  'systems/menu-platform': ['menu', 'diner', 'editor', 'card', 'platform'],
  'systems/electrical-platform': ['electrical', 'inspection', 'guest', 'assets'],
};

async function verifyGallery(page, route) {
  const [folder, ...views] = galleries[route];
  const gallery = page.locator('#gallery');
  assert.match(await gallery.innerText(), /Recorded demonstration · Local build/);
  const figures = gallery.locator('figure');
  assert.equal(await figures.count(), views.length, route);
  for (const [index, view] of views.entries()) {
    const figure = figures.nth(index);
    const url = '/evidence/' + folder + '/' + view + '.webp';
    assert.equal(await figure.locator('a').getAttribute('href'), url);
    assert.match(await figure.locator('figcaption').innerText(), /Demo tenant · Synthetic records/);
    const image = figure.locator('img');
    assert.equal(await image.getAttribute('src'), url);
    await image.scrollIntoViewIfNeeded();
    assert.ok(
      await image.evaluate(async (el) => {
        await el.decode();
        return (
          el.alt.trim() &&
          el.naturalWidth === Number(el.getAttribute('width')) &&
          el.naturalHeight === Number(el.getAttribute('height')) &&
          el.getBoundingClientRect().width > 0
        );
      }),
      url,
    );
  }
}

async function mobile(route) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  monitor(page);
  const session = await page.context().newCDPSession(page);
  await session.send('Network.enable');
  await session.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: 500000,
    uploadThroughput: 125000,
    connectionType: 'cellular4g',
  });
  await session.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.addInitScript(() => {
    window.shift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.shift += entry.value;
    }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((list) => {
      window.paint = list.getEntries().at(-1).startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  });
  await page.goto(root + '/' + route + '/');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  const { paint, shift } = await page.evaluate(() => ({
    paint: window.paint,
    shift: window.shift,
  }));
  console.log(route, 'LCP ms', paint, 'CLS', shift);
  if (!(paint > 0 && paint < 1800 && shift < 0.05)) errors.push({ route, paint, shift });
  await page.close();
}
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  monitor(page);
  const plain = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 360, height: 800 },
    reducedMotion: 'reduce',
  });
  monitor(plain);
  for (const route of pages) {
    const url = root + '/' + route + '/';
    const res = await page.goto(url);
    assert.equal(res.status(), 200);
    const assets = await page.evaluate(() => ({
      css: [...document.querySelectorAll('link[rel="stylesheet"]')].map(
        (link) => new URL(link.href).pathname,
      ),
      scripts: [...document.scripts]
        .filter((s) => s.type !== 'application/ld+json')
        .map((s) => (s.src ? { path: new URL(s.src).pathname } : { inline: s.textContent })),
    }));
    let size = gzipSync(await res.body()).length,
      js = 0;
    for (const path of assets.css) size += gzipSync(await readFile('dist' + path)).length;
    for (const script of assets.scripts) {
      const bytes = gzipSync(
        script.path ? await readFile('dist' + script.path) : script.inline,
      ).length;
      js += bytes;
      if (script.path) size += bytes;
    }
    console.log(route, 'gzip bytes', size, 'JS', js);
    assert.ok(size < 90000 && js < 15000);
    assert.equal(await page.locator('h1').count(), 1);
    assert.equal(
      await page.locator('#site-nav [aria-current="page"]').getAttribute('href'),
      '/' + route.split('/')[0] + '/',
    );
    for (const width of [320, 390, 768, 900, 999, 1000, 1440, 3840]) {
      await page.setViewportSize({
        width,
        height: width === 3840 ? 2160 : width === 1440 ? 940 : 844,
      });
      await layout(page, route);
      if (width === 390 || width === 1440)
        await page.screenshot({ path: dir + '/' + route.split('/').pop() + width + '.png' });
      if (width === 390) {
        const toggle = page.locator('.nav-toggle');
        await toggle.focus();
        await page.keyboard.press('Enter');
        await page.keyboard.press('Tab');
        assert.equal(await page.locator(':focus').getAttribute('href'), '/work/');
        await page.keyboard.press('Escape');
        assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
        assert.ok(await toggle.evaluate((el) => el === document.activeElement));
      }
    }
    await plain.goto(url);
    await layout(plain, route);
    assert.ok(await plain.locator('#site-nav [href="/work/"]').isVisible());
    if (galleries[route]) await verifyGallery(plain, route);
    if (route === 'engineering') {
      const sources = await page.locator('.decision-source').evaluateAll((links) =>
        links.map((link) => ({
          url: link.href,
          title: link.closest('article').querySelector('h3').textContent,
        })),
      );
      assert.equal(sources.length, 6);
      for (const source of sources) {
        await plain.goto(source.url);
        const target = plain.locator(':target');
        assert.equal(await target.locator('h3, h4').textContent(), source.title);
        assert.ok(await target.isVisible());
      }
    }
    if (route === 'cv') {
      const pdf = await page.request.get(root + '/cv.pdf');
      assert.deepEqual(await pdf.body(), await readFile('apps/static/public/cv.pdf'));
      await page.emulateMedia({ media: 'print' });
      assert.equal(
        await page.locator('.site-header:visible,.site-footer:visible,.no-print:visible').count(),
        0,
      );
      await page.emulateMedia({ media: 'screen' });
    }
  }
  for (const route of pages) await mobile(route);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

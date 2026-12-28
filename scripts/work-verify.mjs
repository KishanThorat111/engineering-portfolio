// Verify built HTML, keyboard operation, transfer and all local destinations.
// Run with the project preview listening on loopback.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { serveStatic } from './hero-preview.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
const root = 'http://127.0.0.1:4321';
const dir = 'build/work';
await mkdir(dir, { recursive: true });
const html = await readFile('dist/work/index.html', 'utf8');
const sheets = Array.from(html.matchAll(/href="(\/_astro\/[^"]+\.css)"/g), (m) => m[1]);
const weight =
  gzipSync(html).length +
  (
    await Promise.all(sheets.map(async (path) => gzipSync(await readFile('dist' + path)).length))
  ).reduce((a, b) => a + b, 0);
const js = gzipSync(
  Array.from(
    html.matchAll(/<script(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/g),
    (m) => m[1],
  ).join(''),
).length;
console.log({ weight, js });
assert.ok(weight < 90000 && js < 15000);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const results = {};
try {
  for (const [name, width, height] of [
    ['desktop', 1440, 900],
    ['phone', 390, 844],
    ['mobile4g', 390, 844],
    ['small', 320, 640],
    ['tablet', 820, 1024],
    ['wide', 3840, 2160],
    ['noscript', 1280, 800],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: name === 'mobile4g',
      hasTouch: name === 'mobile4g',
      deviceScaleFactor: name === 'mobile4g' ? 2 : 1,
      javaScriptEnabled: name !== 'noscript',
      reducedMotion: name === 'phone' ? 'reduce' : 'no-preference',
    });
    if (name === 'mobile4g') {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 150,
        downloadThroughput: 500000,
        uploadThroughput: 125000,
        connectionType: 'cellular4g',
      });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    }
    const errors = [];
    page.setDefaultTimeout(5000);
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    page.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text());
    });
    await page.addInitScript(() => {
      window.shift = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) if (!e.hadRecentInput) window.shift += e.value;
      }).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver((list) => {
        window.paint = list.getEntries().at(-1).startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    });
    try {
      const res = await page.goto(root + '/work/');
      assert.equal(res.status(), 200);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(390);
      if (['desktop', 'phone', 'tablet', 'small', 'wide'].includes(name))
        await page.screenshot({ path: dir + '/' + name + '.png' });
      const stats = await page.evaluate(() => ({
        title: document.title,
        overflow: document.documentElement.scrollWidth - innerWidth,
        shift: window.shift,
        lcp: window.paint,
        scripts: document.querySelectorAll('script[src]').length,
        canvas: document.querySelectorAll('canvas').length,
        resources: performance.getEntriesByType('resource').map((r) => new URL(r.name).pathname),
      }));
      results[name] = stats;
      console.log(name, stats.overflow, stats.lcp, stats.shift, errors);
      assert.ok(stats.title.includes('Selected work'));
      assert.equal(stats.overflow, 0);
      if (name === 'mobile4g') {
        assert.ok(stats.lcp > 0 && stats.lcp < 1800, '4G LCP ' + stats.lcp);
        assert.ok(stats.shift < 0.05, '4G CLS ' + stats.shift);
      }
      assert.equal(stats.canvas + stats.scripts, 0);
      assert.ok(!stats.resources.some((url) => /\/health|\/v1\/|\/pair\/|\.glb$/.test(url)));
      assert.equal(await page.locator('#enter ul:visible li').count(), 4);
      await page.locator('.primary').click();
      await page.waitForURL('**/work/#systems');
      for (const s of await page.locator('article summary').all()) {
        await s.focus();
        await page.keyboard.press('Enter');
        assert.equal(await s.evaluate((el) => el.parentElement.open), true);
      }
      assert.equal(await page.locator('.story details[open]').count(), 3);
      const paragraphs = await page.locator('.story details p:not(.source)').evaluateAll((nodes) =>
        nodes.map((p) => {
          const style = getComputedStyle(p);
          return style.display === 'block' && style.textDecorationLine === 'none';
        }),
      );
      assert.ok(
        paragraphs.length >= 3 && paragraphs.every(Boolean),
        'Evidence must read as paragraphs',
      );
      if (['desktop', 'phone'].includes(name)) {
        await page.locator('#recordings').scrollIntoViewIfNeeded();
        await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
        await page.screenshot({ path: dir + '/' + name + '-all.png', fullPage: true });
      }
      assert.equal(await page.locator('#recordings [href^="/live/"]').count(), 5);
      assert.equal(await page.locator('#measurement:visible').count(), name === 'noscript' ? 0 : 1);
      assert.deepEqual(errors, []);
      if (name === 'desktop') {
        const links = await page
          .locator('a')
          .evaluateAll((els) => [
            ...new Set(els.map((e) => e.href).filter((s) => s.startsWith(location.origin))),
          ]);
        for (const link of links) {
          const r = await page.request.get(link);
          assert.equal(r.status(), 200, link);
          const hash = new URL(link).hash.slice(1);
          if (hash) assert.ok((await r.text()).includes('id="' + hash + '"'), link);
        }
        console.log('Verified', links.length, 'local links and anchors');
      }
    } finally {
      await writeFile(dir + '/results.json', JSON.stringify(results, null, 2));
      await page.close();
    }
  }
  // Exercise public navigation without the privileged loopback pairing origin.
  const server = createServer(serveStatic).listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const preview = 'http://127.0.0.1:' + server.address().port;
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    page.setDefaultTimeout(8000);
    const pairingRequests = [];
    page.on('request', (req) => {
      if (new URL(req.url()).pathname.startsWith('/pair/')) pairingRequests.push(req.url());
    });
    await page.goto(preview + '/');
    await page.waitForSelector('#world:is([data-state="ready"], [data-state="fallback"])', {
      state: 'attached',
    });
    await page.locator('#inspect:visible, #read-layers:visible').click();
    await page.locator('.assembly-row[data-select="0"]').click();
    await page.locator('#pairing-preview summary').click();
    await page.locator('#pair-alternative').click();
    await page.waitForURL(preview + '/work/#recordings');
    assert.equal(await page.locator('#recordings [href^="/live/"]').count(), 5);
    assert.deepEqual(pairingRequests, []);
    await page.goto(preview + '/about/');
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 999, 1000, 1050, 1150, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const toggle = page.locator('.nav-toggle');
      assert.equal(await toggle.isVisible(), width < 1000);
      if (width < 1000) await toggle.click();
      await page.locator('#site-nav a[href="/work/"]').waitFor();
      if (width < 1000) await page.keyboard.press('Escape');
      else {
        const fits = await page.evaluate(() => {
          const brand = document.querySelector('.brand').getBoundingClientRect();
          const links = [...document.querySelectorAll('#site-nav a')].map((a) =>
            a.getBoundingClientRect(),
          );
          return (
            links[0].left > brand.right &&
            links.at(-1).right <= innerWidth &&
            links.every((r) => r.top < brand.bottom && r.bottom > brand.top)
          );
        });
        assert.ok(fits, 'Shared navigation layout at ' + width);
      }
    }
    await page.locator('#site-nav a[href="/work/"]').click();
    await page.waitForURL(preview + '/work/');
    console.log('Public recording fallback and shared navigation passed');
    await page.close();
  } finally {
    server.close();
  }
} finally {
  await browser.close();
}

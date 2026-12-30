/**
 * Run `node scripts/hero-verify.mjs` against scripts/paired-preview.mjs.
 * One fresh Chrome context per scenario. No server, browser download or deployment.
 */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const url = 'http://127.0.0.1:4321/';
const output = 'build/hero';
const desktop = { viewport: { width: 3840, height: 2160 }, deviceScaleFactor: 1 };
const portrait = {
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 2,
};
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
const report = { url, chrome: browser.version(), date: new Date().toISOString(), runs: {} };
const shot = (page, file) => page.screenshot({ path: `${output}/${file}.png` });
const settle = (page) =>
  page.evaluate(
    () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res))),
  );

function observe(noWebGL) {
  if (noWebGL) {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (name, ...args) {
      return /webgl/i.test(name) ? null : get.call(this, name, ...args);
    };
  }
  performance.setResourceTimingBufferSize(2000);
  window.lcp = null;
  new PerformanceObserver((list) => {
    const last = list.getEntries().at(-1);
    if (last) window.lcp = { ms: last.startTime, element: last.element?.tagName, size: last.size };
  }).observe({ type: 'largest-contentful-paint', buffered: true });
}

function snapshot() {
  const canvas = document.querySelector('#world');
  const gl = canvas.dataset.state === 'ready' && canvas.getContext('webgl2');
  const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
  return {
    ...canvas.dataset,
    renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null,
    viewport: [innerWidth, innerHeight],
    buffer: [canvas.width, canvas.height],
    dpr: devicePixelRatio,
    overflow: document.documentElement.scrollWidth - innerWidth,
    scroll: scrollY,
  };
}

function transfers() {
  const mark = performance.getEntriesByName('hero-ready', 'mark')[0]?.startTime;
  const resources = ['navigation', 'resource']
    .flatMap((kind) => performance.getEntriesByType(kind))
    .filter((r) => /^https?:/.test(r.name))
    .map((r) => ({
      path: r.name.replace(location.origin, ''),
      start: r.startTime,
      end: r.responseEnd,
      body: r.encodedBodySize,
      decoded: r.decodedBodySize,
      transfer: r.transferSize,
    }));
  const sum = (rows, key) => rows.reduce((n, r) => n + r[key], 0);
  const totals = (rows) => ({
    requests: rows.length,
    encodedBodyBytes: sum(rows, 'body'),
    decodedBodyBytes: sum(rows, 'decoded'),
    transferBytes: sum(rows, 'transfer'),
  });
  // A request already in flight at first render still consumes network capacity.
  // Report it separately from the resources that actually finished by that mark.
  return {
    readyMs: mark,
    lcp: window.lcp,
    completedByReady: totals(resources.filter((r) => r.end <= mark)),
    startedByReady: totals(resources.filter((r) => r.start <= mark)),
    streamedAfterReady: totals(resources.filter((r) => r.start > mark)),
    total: totals(resources),
    resources,
  };
}

async function sampleMotion(page, cycle = false) {
  // Count active canvas draw intervals separately from browser animation callbacks.
  // A demand-rendered or stalled scene can have a healthy rAF rate while drawing nothing.
  const sample = page.evaluate(async () => {
    const gl = document.querySelector('#world').getContext('webgl2');
    let draws = 0;
    let moves = 0;
    const pointer = () => moves++;
    addEventListener('pointermove', pointer);
    const methods = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'];
    const originals = methods.map((key) => gl[key]);
    const times = [];
    const active = [];
    try {
      methods.forEach((key, i) => {
        gl[key] = function (...args) {
          draws++;
          return originals[i].apply(this, args);
        };
      });
      await new Promise((resolve) => {
        const tick = (t) => {
          times.push(t);
          if (draws) active.push(t);
          draws = 0;
          if (t - times[0] >= 4000) resolve();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    } finally {
      methods.forEach((key, i) => (gl[key] = originals[i]));
      removeEventListener('pointermove', pointer);
    }
    const durationMs = times.at(-1) - times[0];
    const deltas = times
      .slice(1)
      .map((t, i) => t - times[i])
      .sort((a, b) => a - b);
    const p = (q) => deltas[Math.ceil(deltas.length * q) - 1];
    return {
      durationMs,
      pointerEvents: moves,
      drawFrames: active.length,
      drawFps: (Math.max(0, active.length - 1) * 1000) / durationMs,
      rafFps: (deltas.length * 1000) / durationMs,
      p50Ms: p(0.5),
      p95Ms: p(0.95),
      worstMs: deltas.at(-1),
    };
  });
  const start = performance.now();
  let toggles = 0;
  while (performance.now() - start < 4100) {
    const t = (performance.now() - start) / 1000;
    if (cycle === 'inspect' && toggles < 5 && t > 0.18 + toggles * 0.72) {
      await page.keyboard.press('ArrowRight');
      toggles++;
    }
    if (cycle === true && toggles < 2 && t > 0.25 + toggles * 1.68) {
      await page.locator('#inspect').click();
      toggles++;
    }
    await page.mouse.move(2700 + 850 * Math.sin(t * 3), 1150 + 570 * Math.cos(t * 4));
    await page.waitForTimeout(8);
  }
  return sample;
}

async function visitLayers(page, name, result) {
  const desktop = name === 'desktop';
  const mobile = name === 'portrait';
  const stage = page.locator('#inspection');
  const state = async (expected) => {
    await page.waitForFunction(
      (value) => document.documentElement.dataset.layer === value,
      expected,
    );
    await settle(page);
  };
  const menu = stage.locator('.assembly-row');
  const rail = stage.locator('.stop');
  const proof = stage.locator('.evidence:visible');
  await state('overview');
  assert.equal(await menu.count(), 5);
  result.layers = [];
  if (desktop) {
    result.inspection = await sampleMotion(page, 'inspect');
    await state('5');
    result.afterInspection = await page.evaluate(snapshot);
    assert.ok(result.inspection.drawFrames > 0 && result.inspection.pointerEvents > 0);
    await page.keyboard.press('Escape');
    await state('overview');
    await page.waitForTimeout(900);
    const pin = page.locator('[data-pin="3"]');
    await pin.hover();
    await page.waitForSelector('.assembly-row[data-select="3"][data-lit]');
    await pin.click();
    await state('4');
    await rail.nth(2).hover();
    await state('3');
    await stage.locator('.return-all').click();
    await state('overview');
    await page.mouse.move(1100, 340);
    await page.waitForTimeout(850);
    // Pick the shutter geometry itself, away from its overlaid number.
    await page.mouse.click(2770, 1400);
    await state('4');
    await page.keyboard.press('Escape');
    await state('overview');
  }
  if (mobile) await menu.first().tap();
  else await menu.first().click();
  for (let i = 0; i < 5; i++) {
    if (i > 0) {
      if (mobile) await rail.nth(i).tap();
      else await page.keyboard.press('ArrowRight');
    }
    await state(String(i + 1));
    assert.equal(await rail.nth(i).getAttribute('aria-pressed'), 'true');
    const title = await stage.locator('article:visible h2').innerText();
    result.layers.push(title);
    if (name === 'reduced') {
      assert.equal(await stage.evaluate((node) => node.getAnimations({ subtree: true }).length), 0);
    }
    assert.equal(await stage.locator('article:visible').count(), 1);
    if (desktop || mobile) {
      await page.waitForTimeout(710);
      await shot(page, name + '-focus-' + (i + 1));
    }
    await proof.locator('summary').click();
    await proof.locator('a[href="/systems/hospital-operations/"]').waitFor();
    assert.match(await proof.innerText(), /Production evidence/);
    if (i === 0) {
      await page.locator('[data-page="0"] #pairing-preview summary').click();
      await page.locator('#pairing-slot').waitFor();
      await page.locator('#pair-tab[href]').waitFor();
      assert.equal(
        await page.locator('#pair-label').innerText(),
        'Live local Worker / Durable Object session',
      );
      assert.equal(await page.locator('#pairing-slot :is(iframe,form)').count(), 0);
      await page.locator('.evidence[open]').waitFor({ state: 'hidden' });
      await page.waitForTimeout(490);
      await page.screenshot({
        path: output + '/' + name + '-preview.png',
        mask: [page.locator('#pair-code')],
        maskColor: '#eee',
      });
    }
    if (i === 3) assert.match(await proof.innerText(), /unreleased/);
    assert.equal((await page.evaluate(snapshot)).overflow, 0);
  }
  await page.keyboard.press('Escape');
  await state('overview');
  if (desktop) {
    // Native scroll and reverse scroll visit every stop along the sticky track.
    let previous = 0;
    for (const i of [1, 2, 3, 4, 5, 4, 3, 2, 1, 0]) {
      await page.mouse.wheel(0, (i - previous) * 1123);
      previous = i;
      await state(i === 0 ? 'overview' : String(i));
    }
  }
}

async function run(name, options) {
  const result = { errors: [] };
  report.runs[name] = result;
  const page = await browser.newPage({ ...options, serviceWorkers: 'block' });
  page.setDefaultTimeout(15_000);
  page.on('pageerror', (error) => result.errors.push(error.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') result.errors.push(msg.text());
  });
  try {
    let resume;
    if (name === 'delayed') {
      const hold = new Promise((resolve) => {
        resume = resolve;
      });
      await page.route(/\/breakwater\/(pavilion\.glb|[a-z]+-bake\.webp)$/, async (route) => {
        await hold;
        await route.continue();
      });
    }
    await page.addInitScript(observe, name === 'fallback');
    const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
    assert.equal(response?.status(), 200);
    if (name === 'portrait') {
      await page.waitForSelector('#world[data-state="preview"]');
      await page.waitForFunction(() => window.lcp?.ms > 0);
      await page.locator('#inspect:enabled').waitFor();
      await shot(page, 'portrait-first-frame');
      await page.touchscreen.tap(345, 530);
    }
    await page.waitForSelector('#world:is([data-state="ready"], [data-state="fallback"])', {
      state: 'attached',
    });
    result.initial = await page.evaluate(snapshot);
    assert.equal(result.initial.overflow, 0, 'Horizontal overflow');
    await page.getByRole('heading', { name: 'Kishan Thorat', exact: true }).waitFor();
    for (const path of ['/work/', '/cv/']) {
      await page.locator(`a[href="${path}"]:visible`).first().waitFor();
    }
    if (name === 'fallback') {
      assert.equal(result.initial.state, 'fallback');
      assert.equal(await page.locator('#interaction').isVisible(), false);
      await shot(page, name);
      await page.locator('#read-layers').click();
      await visitLayers(page, name, result);
      await page.locator('#read-layers').click();
      await page.locator('#inspection').waitFor({ state: 'hidden' });
      return;
    }
    assert.equal(result.initial.state, 'ready');
    if (name === 'delayed') {
      await shot(page, 'first-pass');
      const btn = page.locator('#inspect');
      await btn.click();
      await page.waitForFunction(
        () => Number(document.querySelector('#world').dataset.aperture) > 0.99,
      );
      result.coarseOpen = await page.evaluate(snapshot);
      assert.ok(+result.coarseOpen.triangles < 5000 && +result.coarseOpen.triangles > 3700);
      await shot(page, 'first-open');
      await btn.click();
      await page.waitForFunction(
        () => Number(document.querySelector('#world').dataset.aperture) < 0.01,
      );
      resume();
    }
    await page.waitForSelector('#world[data-detail="ready"]', { timeout: 30_000 });
    await page.evaluate(() => document.fonts.ready);
    await settle(page);
    result.loaded = await page.evaluate(snapshot);
    result.network = await page.evaluate(transfers);
    await shot(page, name);
    assert.ok(Number.isFinite(result.network.readyMs), 'Missing hero-ready performance mark');
    assert.ok(result.network.lcp?.ms > 0, 'LCP missing before first interaction');
    assert.ok(Number(result.loaded.triangles) > 50000 && Number(result.loaded.draws) > 0);
    assert.ok(Number(result.loaded.reflected) > 50000);
    assert.ok(result.network.startedByReady.transferBytes < 500000, 'Critical transfer > 500 KB');
    if (name === 'delayed') return;
    if (name === 'desktop') {
      result.motion = await sampleMotion(page);
      result.afterMotion = await page.evaluate(snapshot);
      assert.ok(result.motion.pointerEvents > 0 && result.motion.drawFrames > 0);
    }
    if (name === 'reduced') {
      await page.evaluate(() => {
        const canvas = document.querySelector('#world');
        window.apertures = [];
        new MutationObserver(() => window.apertures.push(Number(canvas.dataset.aperture))).observe(
          canvas,
          { attributes: true, attributeFilter: ['data-aperture'] },
        );
      });
    }
    const toggle = page.locator('#inspect');
    const aperture = (open) =>
      page.waitForFunction((expected) => {
        const value = Number(document.querySelector('#world').dataset.aperture);
        return Math.abs(value - expected) < 0.01;
      }, open);
    await aperture(0);
    if (name === 'reduced') {
      await toggle.focus();
      await page.keyboard.press('Enter');
      await page.locator('.assembly-row:focus').waitFor();
      await page.keyboard.press('Enter');
      await page.waitForSelector('html[data-layer="1"] #layer-0');
      await page.keyboard.press('Escape');
      await page.waitForSelector('html[data-layer="overview"] .assembly-row:focus');
    } else await toggle.click();
    await aperture(1);
    result.open = await page.evaluate(snapshot);
    assert.ok(Number(result.open.triangles) > 80000 && Number(result.open.reflected) === 0);
    await shot(page, name === 'desktop' ? 'section' : name + '-open');
    await visitLayers(page, name, result);
    await toggle.click();
    await aperture(0);
    if (name === 'portrait') {
      await page.setViewportSize({ width: 844, height: 390 });
      await page.waitForFunction(
        () => document.querySelector('#world').width > document.querySelector('#world').height,
      );
      await settle(page);
      result.rotated = await page.evaluate(snapshot);
      assert.equal(result.rotated.overflow, 0);
      await shot(page, 'landscape');
      return;
    }
    if (name === 'reduced') {
      result.apertures = await page.evaluate(() => [...new Set(window.apertures)]);
      assert.ok(
        result.apertures.every((v) => v === 0 || v === 1),
        'Animated reduced-motion reveal',
      );
    } else {
      await page.mouse.move(3000, 1450);
      await page.mouse.down();
      await page.mouse.move(2700, 480, { steps: 20 });
      await page.mouse.up();
      await aperture(1);
      result.drag = await page.evaluate(snapshot);
      await toggle.click();
      await aperture(0);
      await page.mouse.move(2000, 1000);
      await page.mouse.wheel(0, 600);
      await page.waitForFunction(
        () => scrollY > 0 && Number(document.querySelector('#world').dataset.aperture) > 0.02,
      );
      await page.waitForTimeout(500);
      result.scrolled = await page.evaluate(snapshot);
      assert.ok(+result.scrolled.aperture > 0.4 && +result.scrolled.aperture < 0.55);
      await shot(page, 'scroll');
      await page.keyboard.press('Escape');
      await aperture(0);
      result.cycle = await sampleMotion(page, true);
      result.afterCycle = await page.evaluate(snapshot);
      assert.ok(+result.afterCycle.aperture < 0.01);
    }
  } catch (error) {
    result.failure = error.stack;
    result.failureState = await page
      .evaluate(() => [
        scrollY,
        document.documentElement.dataset.layer,
        document.activeElement.outerHTML.slice(0, 120),
      ])
      .catch(() => null);
    await shot(page, name + '-failed').catch(() => {});
  } finally {
    await page.close();
    console.log(name, result.failure ?? result.loaded ?? result.initial);
    if (result.motion) console.log('Motion', result.motion, 'LCP', result.network.lcp);
    if (result.errors.length) console.error(result.errors);
    if (result.failure || result.errors.length) process.exitCode = 1;
    await writeFile(`${output}/metrics.json`, JSON.stringify(report, null, 2) + '\n');
  }
}

try {
  await mkdir(output, { recursive: true });
  await run('desktop', desktop);
  await run('portrait', portrait);
  await run('reduced', { ...desktop, reducedMotion: 'reduce' });
  await run('fallback', desktop);
  await run('delayed', { viewport: { width: 1600, height: 900 } });
  report.routes = {};
  const staticPage = await browser.newPage({ javaScriptEnabled: false });
  for (const path of [
    '/',
    '/work/',
    '/cv/',
    '/live/',
    '/systems/hospital-operations/',
    '/systems/menu-platform/',
    '/systems/electrical-platform/',
  ]) {
    const response = await staticPage.goto(new URL(path, url).href, {
      waitUntil: 'domcontentloaded',
    });
    report.routes[path] = response.status();
    assert.equal(response.status(), 200, path);
    if (path === '/') {
      await staticPage.locator('a[href="/cv/"]:visible').first().waitFor();
      await staticPage.locator('a[href="/work/"]:visible').first().waitFor();
      assert.equal(await staticPage.locator('#interaction').isVisible(), false);
      await shot(staticPage, 'noscript');
    }
  }
  await staticPage.close();
  await writeFile(output + '/metrics.json', JSON.stringify(report, null, 2) + '\n');
} finally {
  await browser.close();
}

// Node 24 can exercise the exact TypeScript used by R3F without building the app.
import assert from 'node:assert/strict';
import test from 'node:test';
import { QualityGovernor } from '../apps/experience/src/render/quality.ts';

function setup(tier) {
  const changes = [];
  const governor = new QualityGovernor(tier, (next) => changes.push(next));
  const run = (hz, seconds) => {
    for (let i = 0; i < hz * seconds; i++) governor.sample(1000 / hz);
  };
  return { governor, changes, run };
}

for (const hz of [60, 90, 120, 144]) {
  test(`${hz} Hz needs the same sustained 8 s before a promotion`, () => {
    const { governor, changes, run } = setup(1);
    run(hz, 2);
    assert.equal(governor.report.samples, 2 * hz);
    assert.equal(governor.report.fps, hz);
    assert.equal(governor.report.p95, 1000 / hz);
    run(hz, 5);
    assert.deepEqual(changes, []);
    run(hz, 1);
    assert.deepEqual(changes, [2]);
    run(hz, 10);
    assert.deepEqual(changes, [2, 3]);
  });
}

for (const hz of [30, 45]) {
  test(`${hz} fps drops one tier per bad window and stays at the floor`, () => {
    const { governor, changes, run } = setup(3);
    run(hz, 2);
    assert.equal(governor.tier, 2);
    run(hz, 12);
    assert.equal(governor.report.fps, hz);
    assert.deepEqual(changes, [2, 1]);
  });
}

test('a failed promotion rolls back promptly and waits for ten active seconds', () => {
  const { governor, changes, run } = setup(2);
  run(60, 8);
  run(45, 2);
  assert.deepEqual(changes, [3, 2]);
  governor.sample(60_000);
  run(120, 8);
  assert.deepEqual(changes, [3, 2]);
  run(120, 2);
  assert.deepEqual(changes, [3, 2, 3]);
});

test('a skipped 120 Hz vsync is in budget but frequent skips prevent promotion', () => {
  const { governor, changes } = setup(2);
  for (let i = 0; i < 2_000; i++) governor.sample(1000 / (i % 6 === 0 ? 60 : 120));
  assert.equal(governor.report.p95, 1000 / 60);
  assert.deepEqual(changes, []);
});

test('a noisy 60 Hz clock can recover without treating a stalled tab as headroom', () => {
  const { governor, changes, run } = setup(2);
  run(60, 7);
  governor.sample(360_000);
  run(60, 3);
  governor.resetWindow();
  for (const invalid of [NaN, Infinity, 0, -1]) governor.sample(invalid);
  for (let i = 0; i < 479; i++) governor.sample([17, 16, 17][i % 3]);
  assert.deepEqual(changes, []);
  governor.sample(17);
  assert.deepEqual(changes, [3]);
  assert.equal(governor.report.fps, 60);
  assert.equal(governor.report.p95, 17);
});

test('sustained p95 pressure wins over a fast median and an isolated hitch is tolerated', () => {
  const { governor, changes, run } = setup(2);
  governor.sample(150);
  run(90, 2);
  assert.deepEqual(changes, []);
  governor.resetWindow();
  for (let i = 0; i < 240; i++) governor.sample(i % 10 === 0 ? 24 : 8);
  assert.equal(governor.report.p50, 8);
  assert.equal(governor.report.p95, 24);
  assert.deepEqual(changes, [1]);
});

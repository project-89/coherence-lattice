import { createRingPair } from '../src/js/learn/ring-pair.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLattice, columns, count, dt, separation } from '../src/js/sky-physics.js';

function advance(lattice, steps) {
  for (let i = 0; i < steps; i++) lattice.step();
}

function changed(a, b) {
  return Array.from(a.phase.keys()).filter(i => separation(a.phase[i], b.phase[i]) > 0.01);
}

test('a pulse changes exactly five phases across both periodic seams, then spreads', () => {
  const field = createLattice();
  advance(field, 23);
  const twin = createLattice(field);
  assert.notEqual(field.bond.buffer, twin.bond.buffer);
  assert.notEqual(field.phase.buffer, twin.phase.buffer);
  const initial = field.bond.slice();
  field.pulse(0);
  assert.deepEqual(changed(field, twin), [0, 1, columns - 1, columns, count - columns]);
  assert.deepEqual(field.bond, twin.bond);
  advance(twin, 1 / dt);
  advance(field, 1 / dt);
  assert.notDeepEqual(twin.bond, initial);
  assert.notDeepEqual(field.bond, twin.bond);
  assert.ok(changed(field, twin).length > 5);
  assert.ok(separation(0, 2 * Math.PI) < 1e-12);
});

test('a replay from the beginning recovers the field and its control, including adaptive bonds', () => {
  const live = createLattice();
  const events = [[8, count - 1], [8, 0], [39, 835]];
  advance(live, 8);
  live.pulse(count - 1);
  live.pulse(0);
  advance(live, 31);
  const control = createLattice(live);
  live.pulse(835);
  advance(live, 6 / dt);
  advance(control, 6 / dt);

  const replay = createLattice();
  let clock = 0;
  let sibling;
  for (const [time, site] of events) {
    advance(replay, time - clock);
    clock = time;
    sibling = createLattice(replay);
    replay.pulse(site);
  }
  for (const [copy, original] of [[replay, live], [sibling, control]]) {
    advance(copy, 6 / dt);
    assert.ok(copy.phase.every(Number.isFinite));
    assert.ok(copy.bond.every(k => Number.isFinite(k) && k > 0));
    assert.deepEqual(copy.phase, original.phase);
    assert.deepEqual(copy.bond, original.bond);
  }
});

test('lesson five gives both rings the same cue, noise and opportunity to respond', () => {
  const trial = createRingPair();
  const { fixed, adaptive } = trial;
  assert.deepEqual(adaptive, fixed);
  trial.sendCue();
  trial.step();
  // A bond first changes after it has contributed to the phase update.
  assert.deepEqual(adaptive.theta, fixed.theta);
  assert.deepEqual(adaptive.excitation, fixed.excitation);
  // The first synchronous step also carries activity to immediate neighbours.
  // No other sites outside the first group should light up.
  const reached = new Set(Array.from({ length: 16 }, (_, i) => i));
  for (const { a, b } of fixed.edges) {
    if (a < 16) reached.add(b);
    if (b < 16) reached.add(a);
  }
  fixed.excitation.forEach((x, i) => assert.equal(x > 0, reached.has(i)));
  let fixedOpened = false;
  let adaptiveOpened = false;
  for (let i = 0; i < 70; i++) {
    trial.step();
    fixedOpened ||= fixed.gateAmp > .2;
    adaptiveOpened ||= adaptive.gateAmp > .2;
  }
  assert.ok(fixedOpened && adaptiveOpened);
  assert.ok(adaptive.edges.some(edge => edge.K !== .4));
  const beforeQuiet = adaptive.edges.map(edge => edge.K);
  trial.quietInterval();
  assert.deepEqual(beforeQuiet, adaptive.edges.map(edge => edge.K));
  while (trial.quietSteps) {
    assert.equal(trial.receivingCue, false);
    trial.step();
  }
  assert.notDeepEqual(beforeQuiet, adaptive.edges.map(edge => edge.K));
  assert.ok(fixed.edges.every(edge => edge.K === .4));
});

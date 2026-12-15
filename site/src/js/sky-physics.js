import { R0 } from './common.js';

// A small numerical experiment, not a claim of cognition. Nearest neighbours
// on a periodic grid interact through reciprocal, adaptive bonds. Each edge
// is stored once (forward along a thread and across to the next thread).
export const rows = 84;
export const columns = 36;
export const count = rows * columns;
export const dt = 1 / 60;
const tau = Math.PI * 2;
const frequency = new Float64Array(count);
const neighbour = new Uint16Array(2 * count);
const initial = new Float64Array(count);

for (let i = 0; i < count; i++) {
  const row = Math.floor(i / columns);
  const col = i % columns;
  const u = tau * row / rows;
  const v = tau * col / columns;
  initial[i] = 3 * u + v + .45 * Math.sin(2 * u + 3 * v) + .22 * Math.sin(i * 4.71);
  frequency[i] = .68 + .10 * Math.cos(5 * u + v) + .14 * Math.sin(i * 7);
  neighbour[2 * i] = row * columns + (col + 1) % columns;
  neighbour[2 * i + 1] = (i + columns) % count;
}

export function createLattice(source) {
  const phase = new Float64Array(source?.phase ?? initial);
  const bond = source ? source.bond.slice() : new Float64Array(2 * count).fill(1.15);
  const velocity = new Float64Array(count);

  function step() {
    // Synchronous Euler. Angle rates use the old K, before CLR changes it.
    // CLR with η = 0.8, r = 6, no auxiliary drive (Spine.clr).
    velocity.set(frequency);
    for (let edge = 0; edge < bond.length; edge++) {
      const i = edge >> 1;
      const j = neighbour[edge];
      const d = phase[j] - phase[i];
      const k = bond[edge];
      const flow = k * Math.sin(d);
      velocity[i] += flow;
      velocity[j] -= flow;
      bond[edge] += dt * .8 * (R0(k) * Math.cos(d) - k / 3);
    }
    for (let i = 0; i < count; i++) phase[i] += dt * velocity[i];
  }

  function pulse(site) {
    // Only the centre and its four neighbours receive external input.
    // Changes outside this patch must travel through the lattice.
    const col = site % columns;
    phase[site] += 2.45;
    phase[site - col + (col + columns - 1) % columns] += 1.5;
    phase[site - col + (col + 1) % columns] += 1.5;
    phase[(site + columns) % count] += 1.5;
    phase[(site + count - columns) % count] += 1.5;
  }

  return { phase, bond, step, pulse };
}

// Chord distance on the phase circle. Equivalent phases must have zero
// separation even if the two trajectories cross the wrap at different times.
export function separation(a, b) {
  return 2 * Math.abs(Math.sin((a - b) / 2));
}

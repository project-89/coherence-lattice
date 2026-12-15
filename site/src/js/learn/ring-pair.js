// The changing ring and its control differ only in whether the bonds adapt.
// This is a teaching model. Group membership and initial rhythms are supplied.
import { R0 } from '../common.js';

export const size = 48;
export const group = i => Math.floor(i / 16);
const omega = Array.from({ length: size }, (_, i) =>
  [-.95, .05, .9][group(i)] + .14 * Math.sin(i * 9.73));
const dt = .042;
const degree = new Uint8Array(size);
const links = [];
function add(a, b) {
  if (links.some(link => link.a === b && link.b === a)) return;
  links.push({ a, b, sameOrgan: group(a) === group(b) });
  degree[a]++;
  degree[b]++;
}
for (let i = 0; i < size; i++) {
  add(i, (i + 1) % size);
  add(i, (i + 2) % size);
  const start = group(i) * 16;
  for (const offset of [4, 7]) add(i, start + (i + offset) % 16);
}
for (const i of [16, 32, 48]) {
  add(i - 2, (i + 1) % size);
  add(i - 4, (i + 3) % size);
}

function createRing() {
  return {
    theta: Float64Array.from(omega, (_, i) => group(i) * 2.1 + Math.sin(i * 3.7) * 1.1),
    excitation: new Float64Array(size),
    edges: links.map(link => ({ ...link, K: .4, dK: 0 })),
    innerLoopEnergy: 0, gateAmp: 0, gatePhase: 0, muEff: -.34,
    gateWave: new Float32Array(64),
    liveMetrics: { kIn: .4, kCross: .4, meanAbsDK: 0, meanR0: R0(.4), meanCos: 0, Iphi: 0, eta: 0 },
  };
}

export function createRingPair() {
  const fixed = createRing();
  const adaptive = createRing();
  const noise = new Float64Array(size);
  const pull = new Float64Array(size);
  const spread = new Float64Array(size);
  let seed = 8923;
  let cue = 0;
  let quiet = 0;
  function evolve(ring, eta) {
    const { theta, excitation, edges, gateWave } = ring;
    if (cue > 0) {
      const target = .4 + (62 - cue) * dt * .8;
      for (let i = 0; i < 16; i++) {
        theta[i] += .24 * Math.sin(target - theta[i]);
        excitation[i] = Math.min(1, excitation[i] + .16);
      }
    }
    // All clock rates, signal transfers and bond increments use the same
    // pre-step state. Process each undirected edge once.
    pull.fill(0);
    spread.fill(0);
    let sumAbsDK = 0, sumR0 = 0, sumCos = 0, within = 0, across = 0, nWithin = 0;
    for (const edge of edges) {
      const { a, b, K } = edge;
      const angle = theta[b] - theta[a];
      const flow = K * Math.sin(angle);
      pull[a] += flow;
      pull[b] -= flow;
      const signal = K * (excitation[b] - excitation[a]);
      spread[a] += Math.max(0, signal);
      spread[b] += Math.max(0, -signal);
      const agree = Math.cos(angle);
      const r0 = R0(K);
      // CLR with no structural drive, r = 5.4 and a nonnegative bond floor.
      const next = Math.max(0, K + dt * eta * (r0 * agree - 2 * K / 5.4));
      edge.dK = (next - K) / dt;
      edge.K = next;
      sumAbsDK += Math.abs(edge.dK);
      sumR0 += r0;
      sumCos += agree;
      if (edge.sameOrgan) { within += next; nWithin++; }
      else across += next;
    }
    let activity = 0, agreement = 0;
    for (let g = 0; g < 3; g++) {
      let x = 0, y = 0;
      for (let i = g * 16; i < (g + 1) * 16; i++) {
        theta[i] += dt * (omega[i] + 1.75 * pull[i] / degree[i]) + noise[i];
        excitation[i] = Math.min(1, .986 * excitation[i] + .085 * spread[i] / degree[i]);
        activity += excitation[i] / size;
        x += Math.cos(theta[i]);
        y += Math.sin(theta[i]);
      }
      agreement += Math.hypot(x, y) / size;
    }
    // Both rings use the same leaky activity meter and output threshold.
    const target = Math.min(1, activity * 1.9 * agreement);
    ring.innerLoopEnergy += .07 * (target - ring.innerLoopEnergy);
    ring.muEff = -.34 + 1.55 * agreement * ring.innerLoopEnergy;
    const amp = ring.gateAmp;
    const seedKick = ring.muEff > .02 && amp < .05 ? .03 : 0;
    ring.gateAmp = Math.max(0, Math.min(1, amp + .16 * (ring.muEff - amp ** 2) * amp + seedKick));
    ring.gatePhase += .24 + ring.gateAmp * .12;
    gateWave.copyWithin(0, 1);
    gateWave[gateWave.length - 1] = ring.gateAmp * Math.sin(ring.gatePhase);
    Object.assign(ring.liveMetrics, {
      meanAbsDK: sumAbsDK / edges.length, eta, meanR0: sumR0 / edges.length,
      kIn: within / nWithin, kCross: across / (edges.length - nWithin),
      meanCos: sumCos / edges.length, Iphi: agreement,
    });
  }

  function step() {
    for (let i = 0; i < size; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      noise[i] = (seed / 2147483648 - 1) * (quiet ? .035 : .11) * Math.sqrt(dt);
    }
    evolve(fixed, 0);
    evolve(adaptive, .24);
    if (cue) cue--;
    if (quiet) quiet--;
  }

  return {
    fixed, adaptive, step,
    sendCue() { quiet = 0; cue = 62; },
    quietInterval() { cue = 0; quiet = 86; },
    get quietSteps() { return quiet; },
    get receivingCue() { return cue > 0; },
  };
}

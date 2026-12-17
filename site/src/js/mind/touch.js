// Sample the same deterministic interventions as the full Genesis lab. A
// slider reads a frame. It cannot integrate an extra step or change a twin.
import {DEFAULT_SEED, Trial} from '../genesis/engine.js';
import {response} from '../genesis/awareness/response.js';
import {TAU, N} from '../genesis/mind/garden.js';

export const finalTick = 252;
export const touchAngle = 2.45;
export const tickAt = fraction => Math.round(fraction * finalTick);

export function siteAt(x, y) {
  // Origin at the centre, y increases downwards. The lab numbers from 1.
  return 1 + (N + Math.round(N * Math.atan2(x, -y) / TAU)) % N;
}

export function touchRun({site = 1, radius = 1, amplitude = touchAngle} = {}) {
  const trial = new Trial(response, {initial:{site, radius, amplitude}}, {bytes:0});
  const {breaks} = trial.state;
  const frames = [];
  for (let t = 0; t <= finalTick; t++) {
    if (t) trial.advance();
    const {arms, signal, cut} = trial.state;
    const sample = (i, gap) => ({
      // The two untreated arms provide a genuine pre-touch view at t = 0.
      phase: arms[i].theta.slice(), twin: arms[i+1].theta.slice(),
      effect: gap.slice(),
    });
    frames.push({
      intact: sample(0, signal), broken: sample(2, cut),
      reach: trial.read().reach, severed: trial.read().severed,
    });
  }
  const initial = pair => ({phase:pair.twin, twin:pair.twin, effect:new Float64Array(N)});
  const before = {intact:initial(frames[0].intact), broken:initial(frames[0].broken), reach:0, severed:0};
  return {site, radius, amplitude, breaks, frames, before};
}

// Genesis has a separate view for each member of a comparison. No state,
// special viewer, or consent to execute the solver is encoded in the URL.
export function genesisURL(scene, tick, view, parameters) {
  const query = new URLSearchParams({scene, seed:DEFAULT_SEED, ...parameters, tick, view});
  return '../genesis/?' + query;
}

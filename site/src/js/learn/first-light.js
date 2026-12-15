// Small, deterministic experiments. Sample history in model time so that
// pausing, scrubbing, a slow display and a reduced-motion visit all agree.
import {DT, ETA, TAU, response} from '../genesis/world/field.js';

export const period = 72;
const beat = TAU / (DT * period);
const link = (k, alignment) => k + DT * ETA * (response(k) * alignment - k/4);

// One undirected bond. All three updates read the same old state.
export function stepPair({a, b, k}, omega = beat) {
  const torque = k * Math.sin(b-a);
  return {
    a: a + DT * (omega + torque),
    b: b + DT * (omega - torque),
    k: link(k, Math.cos(b-a))
  };
}

export function blinkingLights() {
  let p = {a:-TAU/4, b:-TAU/4 - TAU/3, k:0};
  const frames = [];
  for (let t=0; t<=period*7; t++) {
    // A second unconnected light starts a third of a turn behind.
    // Adding the bond and the later setback are external interventions.
    if (t===period*3) p = {...p,k:.65};
    if (t===period*5) p = {...p,b:p.b-TAU/3};
    frames.push(p);
    p = stepPair(p);
  }
  return frames;
}

// x points right, y up, z towards the viewer. Each move uses an axis
// fixed in the room. The camera projection has no role in the calculation.
export function turn(point, kind, amount=1) {
  const [x,y,z] = point;
  const arc = amount * (kind==='short' ? TAU/8 : TAU/4);
  const c = Math.cos(arc), s = Math.sin(arc);
  return kind==='tip' ? [x, c*y+s*z, -s*y+c*z] : [c*x+s*y, -s*x+c*y,z];
}

export function moves(reverse, flat) {
  const blue = flat ? 'short' : 'tip';
  return reverse ? [blue,'spin'] : ['spin',blue];
}

export const north = [0,1,0];
export function pose(point, order, turns) {
  return order.reduce((p, move, i) => turn(p,move,Math.max(0, Math.min(1,turns-i))),point);
}

// The fourth picture gives the clocks inertia. Angles are measured in a
// rotating frame. The first light is moved by hand for one smooth pulse.
// Both rows have identical changing bonds, loss and boundary conditions.
export const sites = 19;
export const waveSteps = 450;
export const waveSource = t => t >= 0 && t < 80 ? .7*Math.sin(Math.PI*t/80)**2 : 0;
export function waveTrain(slowStart = -1) {
  const phase = Array(sites).fill(0), velocity = Array(sites).fill(0);
  const bonds = Array(sites-1).fill(1);
  const inertia = phase.map((_, i) => slowStart > 0 && i>=slowStart && i<slowStart+4 ? 4 : 1);
  const frames = [];
  for (let t=0; t<=waveSteps; t++) {
    phase[0] = waveSource(t);
    frames.push(phase.slice());
    const torque = velocity.map((v,i) => -v*(i===sites-1 ? 1 : .025));
    for (let i=0; i<bonds.length; i++) {
      const gap = phase[i+1] - phase[i], old = bonds[i];
      const force = old * Math.sin(gap);
      torque[i] += force;
      torque[i+1] -= force;
      bonds[i] = link(old,Math.cos(gap));
    }
    for (let i=1; i<sites; i++) {
      velocity[i] += DT * torque[i] / inertia[i];
      phase[i] += DT * velocity[i];
    }
  }
  return {frames, inertia, bonds};
}

// An operational memory test. Equalise the clocks, keep both links
// adaptive through a quiet wait, then perturb both senders by a quarter
// turn. Swap and match intervene on K alone. Wait changes only the
// duration for which the aligned state evolves before the same read.
export const timing = {match:80, probe:140, end:160};
export function traceTrial(intervention='keep', nudged=1) {
  let rows = [0,1].map(i => ({a:i===nudged ? .45*TAU : 0,b:0,k:.65}));
  const frames = [];
  for (let t=0; t<=timing.end; t++) {
    if (t===timing.match) rows = rows.map(({k}) => ({a:0,b:0,k}));
    if (t===timing.probe) {
      if (intervention==='wait') {
        for (let n=0; n<1000; n++) rows=rows.map(p=>stepPair(p,0));
      }
      const [x,y] = rows.map(p=>p.k);
      const links = intervention==='swap' ? [y,x] : intervention==='match' ? [(x+y)/2,(x+y)/2] : [x,y];
      rows = links.map(k=>({a:TAU/4,b:0,k}));
    }
    frames.push(rows);
    rows = rows.map(p=>stepPair(p,0));
  }
  return frames;
}

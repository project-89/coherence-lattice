// Equatorial Schwarzschild null geodesics in units of r_s = 2GM/c².
// φ increases clockwise from the negative x axis, measured from the incoming
// asymptote. The image is a polar coordinate diagram, not a camera projection.
export const critical = 1.5 * Math.sqrt(3);
export const photonRadius = 1.5;
const turn = 2 * Math.PI;
const accel = u => u * (1.5 * u - 1);

// u = r_s/r,  u'² = b⁻² − u² + u³. Integrating the second-order equation
// carries momentum continuously through a turning point, unlike taking a
// square root and changing the sign at an approximate minimum.
function advance(u, v, h) {
  const a = accel(u);
  const v2 = v + h * a / 2;
  const b = accel(u + h * v / 2);
  const v3 = v + h * b / 2;
  const c = accel(u + h * v2 / 2);
  const v4 = v + h * c;
  const d = accel(u + h * v3);
  return [u + h / 6 * (v + 2*v2 + 2*v3 + v4), v + h / 6 * (a + 2*b + 2*c + d)];
}

export function traceRay(impact, step = 0.006) {
  if (!(impact > 0 && Number.isFinite(impact)) || !(step >= 0.0001 && step <= 0.02)) {
    throw new RangeError('Expected a positive impact parameter and a resolved angular step.');
  }
  const points = [];
  const balanced = impact === critical;
  const phase0 = Math.atanh(1 / Math.sqrt(3));
  let u = 0, v = 1 / impact, phi = 0, peak = 0, length = 0;
  // At the separatrix numerical roundoff eventually forces a false capture or
  // escape. Use the double-root solution and show only its first few turns.
  const stop = balanced ? 3 * turn : 8 * turn;
  function record() {
    peak = Math.max(peak, u);
    if (u < 1 / 40) return; // clip only the illustration, still solve to infinity
    const x = -Math.cos(phi) / u, y = -Math.sin(phi) / u;
    const prev = points.at(-1);
    if (prev) length += Math.hypot(x - prev.x, y - prev.y);
    points.push({x, y, length, u, v, phi});
  }
  while (phi < stop) {
    const h = Math.min(step, stop - phi);
    if (balanced) {
      phi += h;
      const z = Math.tanh(phi / 2 + phase0);
      u = z*z - 1/3;
      v = z*(1 - z*z);
    } else {
      const [next, speed] = advance(u, v, h);
      const capture = next >= 1, escape = next <= 0;
      if (capture || escape || (speed < 0 && v >= 0)) {
        let low = 0, high = h;
        for (let i = 0; i < 30; ++i) {
          const mid = (low + high)/2;
          const [pos, vel] = advance(u, v, mid);
          if (capture ? pos >= 1 : escape ? pos <= 0 : vel <= 0) high = mid;
          else low = mid;
        }
        if (capture || escape) {
          phi += high;
          u = capture ? 1 : 0;
          v = capture ? 1/impact : -1/impact;
          record();
          return {
            outcome: capture ? 'capture' : 'escape',
            closest: 1 / peak, deflection: escape ? phi - Math.PI : null, points, phi
          };
        }
        peak = Math.max(peak, advance(u, v, high)[0]);
      }
      u = next;
      v = speed;
      phi += h;
    }
    record();
  }
  if (!balanced) throw new RangeError('Unresolved near-critical ray');
  return {outcome: 'critical', closest: photonRadius, deflection: null, points, phi};
}

// Beacon falling radially from rest at infinity. We begin recording at 4r_s.
// dτ/dr = −√r in units of r_s/c. The ratio for outward pulses includes
// gravitational AND Doppler shifts. Integrating d(arrival)/dτ = 1/ratio
// gives arrival differences at infinity with the common travel time removed.
export const crossingTime = 14/3;
const primitive = y => 2*(y**3/3 + y*y/2 + y + Math.log(y - 1));
export function beacon(fraction) {
  if (!(fraction >= 0 && fraction <= 1)) throw new RangeError('Expected progress from zero to one');
  const y = Math.cbrt(8 - 7 * fraction);
  return {
    radius: y*y, proper: fraction * crossingTime, ratio: 1 - 1/y,
    arrival: fraction === 1 ? Infinity : primitive(2) - primitive(y)
  };
}

// A classical two-share code. The random mask must be fresh and uniform for
// each message. XOR undoes itself. This analogy does not simulate evaporation.
export function encode(message, mask) {
  return message.map((bit, i) => bit ^ mask[i]);
}

export function limit90(curve) {
  let peak = 0;
  for (let i = 0; i < curve.length; ++i) {
    const [amplitude, fraction] = curve[i];
    if (fraction >= .9) {
      if (i === 0) return amplitude;
      const last = curve[i - 1][0];
      return last + (.9 - peak) / (fraction - peak) * (amplitude - last);
    }
    peak = Math.max(peak, fraction);
  }
  return null;
}

// Homogeneous pressureless sphere collapsing from rest at R₀ = 4 r_s.
// Kanai, Siino & Hosoya, `IV, (45), (46) and the discussion after Fig. 2.
// Radius units r_s = 2GM/c². Time units r_s/c. η is a parameter, not time.
export function collapse(eta) {
  const start=4;
  const crossing=Math.acos(2/start-1);
  const birth=crossing-Math.asin(1/Math.sqrt(start));
  const radius=start*(1+Math.cos(eta))/2;
  const time=.5*start**1.5*(eta+Math.sin(eta));
  const horizon=eta<birth ? null : eta>=crossing ? 1 :
    Math.sqrt(start)*radius*Math.sin(eta-birth);
  return {time,radius,horizon,birth,crossing};
}

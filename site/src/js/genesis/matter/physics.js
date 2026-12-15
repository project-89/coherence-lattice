// No worktree or network dependency at runtime. Source modules run under Node
// as well as at /js/genesis/matter/ on the static site.
export async function readData(name) {
  const url = new URL('../../../data/' + name + '.json', import.meta.url);
  if (url.protocol === 'file:') {
    const {readFile} = await import('node:fs/promises');
    const file = import.meta.url.includes('/src/js/') ? new URL('../../../../public/data/' + name + '.json', import.meta.url) : url;
    return JSON.parse(await readFile(file, 'utf8'));
  }
  const response = await fetch(url);
  if (!response.ok) throw Error('Could not load ' + name + ' (' + response.status + ')');
  return response.json();
}

const modules = {
  94: 'LivingMultiNucleonPlatonicSkyrmionsAndBindingClosure',
  95: 'LivingStiefelManifoldPeriodicTableAndCouplingAtlas',
  96: 'LivingCovalentBondingAndReactionPathwayGeometry',
};
export function proof(module, identifier, note) {
  const name = modules[module];
  return {
    decl: 'Foundation.Rung2.' + name + '.' + identifier, note,
    file: 'Foundation/Rung2_Matter_3D/' + name + '.lean', repo: 'foundation',
    rev: module === 96 ? '8991bf39354599224e3a1d93f606bccffdbddafa' : '360151131d255ecb98a6bd3ebff3663c61b453ef',
  };
}
export const BOHR_ANGSTROM = .529177210903;
export const HARTREE_KCAL = 627.5094740631;
export const cap = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const indices = (n, f) => Array.from({length:n}, (_, i) => f(i));
export const nearest = (v, x) => v.reduce((j, b, i) => Math.abs(b - x) < Math.abs(v[j] - x) ? i : j, 0);

// U(1) CliffordCLR in the LP-096 dimensionless convention η=1, r=6.
// Continued fraction of I₁/I₀, Lentz's algorithm and RK4 as in the C99 kernel.
export function besselRatio(k) {
  if (k <= 0) return 0;
  if (k < 1e-6) return k / 2 * (1 - k*k/8);
  let c = 1e-30, d = 0, f = c;
  for (let i = 1; i <= 200; i++) {
    const b = 2*i/k;
    c = b + 1/c;
    d = 1/(b + d);
    const delta = c*d;
    f *= delta;
    if (Math.abs(delta - 1) < 1e-16) break;
  }
  return f;
}
export function relax(c, k, duration, n) {
  const dt = duration / n;
  const drift = v => v > 0 ? c*besselRatio(v) - 2*v/6 : 0;
  for (let i = 0; i < n; i++) {
    const a = drift(k), b = drift(k + .5*dt*a), d = drift(k + .5*dt*b), e = drift(k + dt*d);
    k = Math.max(0, k + dt/6 * (a + 2*b + 2*d + e));
  }
  return k;
}

// Same non-uniform three-point gradient and one-sided ends as numpy.gradient.
export function slope(x, y, i) {
  if (i === 0) return (y[1] - y[0]) / (x[1] - x[0]);
  if (i === x.length-1) return (y[i] - y[i-1]) / (x[i] - x[i-1]);
  const l = x[i] - x[i-1], r = x[i+1] - x[i];
  return -r/(l*(l+r))*y[i-1] + (r-l)/(l*r)*y[i] + l/(r*(l+r))*y[i+1];
}

export function response(images, mode, horizon) {
  const s = images.map(a => a.s_mw);
  const reverse = mode === 'reverse';
  function integrate(side) {
    const v = [];
    for (let j = 0; j < images.length; j++) {
      const i = reverse ? images.length-1-j : j;
      const prev = i + (reverse ? 1 : -1);
      const {c_AB:c, K_star:eq} = images[i][side];
      if (!j || mode === 'instant') v[i] = eq;
      else if (mode === 'frozen') v[i] = v[prev];
      else {
        const k = c > 2/3 ? Math.max(.02, v[prev]) : v[prev];
        v[i] = relax(c, k, horizon * Math.max(.05, Math.abs(s[i]-s[prev])), 80);
      }
    }
    return v;
  }
  const loss = integrate('break'), gain = integrate('form');
  const flux = s.map((_, i) => mode === 'frozen' ? 0 : Math.abs(slope(s, loss, i)) + Math.abs(slope(s, gain, i)));
  // LP-096 locates R4 by |W6| alone, despite the longer name in the receipt.
  const signal = images.map((pt, i) => pt.W6 == null ? flux[i] : Math.abs(pt.W6));
  const peak = signal.indexOf(Math.max(...signal));
  // Follow the driver's convention for a weakening link crossing a rising
  // link. This interpolates a scalar observable, never nuclear coordinates.
  let crossing=null;
  for(let i=0;i<s.length-1;i++) {
    const u=loss[i]-gain[i],v=loss[i+1]-gain[i+1];
    if(u>=0 && v<=0 && u-v>1e-15) {
      crossing=s[i]+u/(u-v)*(s[i+1]-s[i]);
      break;
    }
  }
  return {loss, gain, flux, peak, crossing};
}

export function directionalGap(images, a, b) {
  const gaps=images.map((_,i)=>Math.abs(a.loss[i]-b.loss[i])+Math.abs(a.gain[i]-b.gain[i]));
  let area=0;
  for (let i=1;i<images.length;i++)
    area+=.5*(gaps[i-1]+gaps[i])*(images[i].s_mw-images[i-1].s_mw);
  return {gaps,area};
}

// Axial symmetry leaves one transverse coordinate. The basis set already
// includes normalized primitive coefficients. X and Z are in Bohr radii.
export function densityFunction(orbitals, {R, P}) {
  const chi = new Float64Array(orbitals.length);
  return (x, z) => {
    for (let i = 0; i < orbitals.length; i++) {
      const [atom, lx, , lz, terms] = orbitals[i];
      const dz = z + (atom === 0 ? .5 : -.5)*R, r2 = x*x + dz*dz;
      let g = 0;
      for (const [alpha, coeff] of terms) g += coeff * Math.exp(-alpha*r2);
      chi[i] = lx ? x*g : lz ? dz*g : g;
    }
    let q = 0, j = 0;
    for (let a = 0; a < chi.length; a++) {
      let subtotal = 0;
      for (let b = 0; b < a; b++) subtotal += P[j++]*chi[b];
      q += chi[a] * (2*subtotal + P[j++]*chi[a]);
    }
    return Math.max(0, q);
  };
}

// The quadrature integrates radial counts q(r) dr, already including 4πr².
// This direct transform gives the isotropic elastic scattering amplitude.
export function formFactor(profile, frame, k) {
  const {weight, radius} = profile;
  return frame.radial.reduce((sum, v, i) => {
    const u = k*radius[i];
    return sum + weight[i]*v*(u ? Math.sin(u)/u : 1);
  }, 0);
}

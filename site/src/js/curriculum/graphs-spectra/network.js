// Small real symmetric eigensystems. Cyclic Jacobi rotations avoid random
// initialization and the slow convergence of power iteration near a weak bridge.
export function spectrum(edges, n, k) {
  const a = Array.from({length:n}, () => new Float64Array(n));
  const v = Array.from({length:n}, (_,i) => Float64Array.from({length:n}, (_,j) => Number(i === j)));
  for (const [i,j,w=1] of edges) {
    a[i][i] += w; a[j][j] += w; a[i][j] -= w; a[j][i] -= w;
  }
  for (let sweep = 0; sweep < 60; sweep++) {
    let changed = false;
    for (let p = 0; p < n; p++) for (let q = p+1; q < n; q++) {
      const off = a[p][q];
      if (Math.abs(off) < 1e-13) continue;
      changed = true;
      const tau = (a[q][q] - a[p][p]) / (2*off);
      const t = (tau < 0 ? -1 : 1) / (Math.abs(tau) + Math.hypot(tau, 1));
      const c = 1 / Math.hypot(1,t), s = t*c;
      a[p][p] -= t*off; a[q][q] += t*off;
      a[p][q] = a[q][p] = 0;
      for (let i = 0; i < n; i++) {
        if (i !== p && i !== q) {
          const x = a[i][p], y = a[i][q];
          a[p][i] = a[i][p] = c*x-s*y;
          a[q][i] = a[i][q] = s*x+c*y;
        }
        const x = v[p][i], y = v[q][i];
        v[p][i] = c*x-s*y; v[q][i] = s*x+c*y;
      }
    }
    if (!changed) break;
  }
  return v.map((vec,i) => {
    const sign = vec.find(x=>Math.abs(x)>1e-9) < 0 ? -1 : 1;
    return {lam:a[i][i] < 1e-11 ? 0 : a[i][i], v:vec.map(x=>x*sign)};
  }).sort((x,y)=>x.lam-y.lam).slice(0,k);
}

export const N12 = 12;
export const CLUSTER_EDGES = [
  [0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[0,2],[3,5],
  [6,7],[7,8],[8,9],[9,10],[10,11],[11,6],[6,8],[7,10],[9,11],
];
export const BRIDGE = [2,8];
export const POS12 = Array.from({length:N12}, (_,i) => {
  const angle = (i-2)*Math.PI/3;
  return [(i<6 ? -1 : 1)*(1.05 - 0.55*Math.cos(angle)), 0.55*Math.sin(angle)];
});

export function motion(id) {
  const button = document.getElementById(id);
  let running = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  function label() { button.textContent = running ? 'Pause motion' : 'Play motion'; }
  button.addEventListener('click', () => { running = !running; label(); });
  label();
  return () => running;
}

export function report(el, text) {
  if (el.textContent !== text) el.textContent = text;
}

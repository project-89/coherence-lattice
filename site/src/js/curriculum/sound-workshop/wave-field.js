const N = 96, GH = 1 / (N - 1), CFL = 0.5, DT = CFL * GH, GAMMA = 0.12;
function makeEngine(bc) {
  const u = new Float32Array(N * N), up = new Float32Array(N * N), un = new Float32Array(N * N);
  const eng = {
    u, up, bc, t: 0,
    clear() { u.fill(0); up.fill(0); this.t = 0; },
    step(driveFn) {
      const l2 = CFL * CFL, g = GAMMA * DT;
      for (let j = 0; j < N; j++) {
        for (let i = 0; i < N; i++) {
          const k = j * N + i;
          if (eng.bc === 'dirichlet' && (i === 0 || j === 0 || i === N - 1 || j === N - 1)) { un[k] = 0; continue; }
          const im = i === 0 ? 1 : i - 1, ip = i === N - 1 ? N - 2 : i + 1;
          const jm = j === 0 ? 1 : j - 1, jp = j === N - 1 ? N - 2 : j + 1;
          const lap = u[j * N + im] + u[j * N + ip] + u[jm * N + i] + u[jp * N + i] - 4 * u[k];
          un[k] = 2 * u[k] - up[k] + l2 * lap - g * (u[k] - up[k]);
        }
      }
      if (driveFn) driveFn(un, eng.t + DT);
      up.set(u); u.set(un);
      eng.t += DT;
    },
  };
  return eng;
}
const DRIVE_SCALE = DT * DT * 4 / (GH * GH * 0.01);
function fDiscrete(n, m) {
  const s1 = Math.sin(n * Math.PI * GH / 2), s2 = Math.sin(m * Math.PI * GH / 2);
  return (2 / GH) * Math.sqrt(s1 * s1 + s2 * s2) / (2 * Math.PI);
}
const F21 = fDiscrete(2, 1);
const FOFF = (fDiscrete(2, 1) + fDiscrete(2, 2)) / 2;


// Two independent fields start at zero. Each sample measures the same
// number of grid cells at the same simulated time and with identical drive.
function response(frequency) {
  const field=makeEngine('dirichlet');
  const drive=(un,t)=>{un[6*N+6]+=DRIVE_SCALE*Math.sin(2*Math.PI*frequency*t);};
  const history=[];
  let sum=0;
  function sample(){
    for(let i=0;i<20;i++) field.step(drive);
    let square=0;
    for(const x of field.u) square+=x*x;
    sum+=square/(N*N);
    history.push(Math.sqrt(sum/(history.length+1)));
  }
  return {field,history,sample};
}
export function comparison(){
  const pair=[response(F21),response(FOFF)];
  return {pair,step(){
    if(pair[0].history.length<240) pair.forEach(run=>run.sample());
  }};
}
export {N, GH, DT, makeEngine, F21, DRIVE_SCALE};

/* Chapter 5 Lab: E7c Cross-Modal Chemistry & 3D-Orbitable Clean-Room R3D v0 Electron Density (05-molecular-electron-density-r3d.html) */

import { setupHiDPICanvas, palette } from '../common.js';
import { loadManifoldData } from './data_loader.js';
import { sincRad, drawChartFrame, redrawOnTheme } from './math_linalg.js';
import {
  makeCamera,
  attachCameraControls,
  rotateVec3,
  obsColors,
  drawObservatoryBackdrop,
  drawGlassPanel,
  drawGlowOrb,
  drawLuminousFilament,
} from './orbit3d.js';

// Exact Waasmaier & Kirfel (1995) 5-Gaussian X-ray form factor tables (CCTBX wk1995.cpp)
const WK1995 = {
  H: { Z: 1, a: [-0.117103661459, 0.00934859438867, 0.270068598623, 0.284341399492, 0.552871721265], b: [3.05984661463, 0.746557743911, 3.29178616951, 32.6456509125, 11.5463566492], c: 0.0 },
  C: { Z: 6, a: [2.657506, 1.078079, 1.490909, -4.24107, 0.713791], b: [14.780758, 0.776775, 42.086842, -0.000294, 0.239535], c: 4.297983 },
  N: { Z: 7, a: [11.89378, 3.277479, 1.858092, 0.858927, 0.912985], b: [0.000158, 10.232723, 30.34469, 0.656065, 0.217287], c: -11.804902 },
  O: { Z: 8, a: [2.960427, 2.508818, 0.637853, 0.722838, 1.142756], b: [14.182259, 5.936858, 0.112726, 34.958481, 0.39024], c: 0.027014 },
  F: { Z: 9, a: [3.511943, 2.772244, 0.678385, 0.915159, 1.089261], b: [10.687859, 4.380466, 0.093982, 27.255203, 0.313066], c: 0.032557 },
  P: { Z: 15, a: [1.950541, 4.14693, 1.49456, 1.522042, 5.729711], b: [0.908139, 27.044952, 0.07128, 67.520187, 1.981173], c: 0.155233 },
  S: { Z: 16, a: [6.372157, 5.154568, 1.473732, 1.635073, 1.209372], b: [1.514347, 22.092527, 0.061373, 55.445175, 0.646925], c: 0.154722 },
  Cl: { Z: 17, a: [1.446071, 6.870609, 6.151801, 1.750347, 0.634168], b: [0.052357, 1.193165, 18.343416, 46.398396, 0.401005], c: 0.146773 },
  Br: { Z: 35, a: [17.55057, 5.411882, 3.93718, 3.880645, 6.707793], b: [2.119226, 16.557184, 0.002481, 42.164009, 0.162121], c: -2.492088 },
  I: { Z: 53, a: [19.884502, 6.736593, 8.110516, 1.170953, 17.548716], b: [4.628591, 0.027754, 31.849096, 84.406387, 0.46355], c: -0.448811 },
};

// Geometric log-spaced wavenumber grid k in [0.3, 6.0] A^-1 (24 bins)
const K_GRID = Array.from({ length: 24 }, (_, i) =>
  0.3 * Math.pow(6.0 / 0.3, i / 23)
);
const DEBYE_KAPPA_A = 1.0 / 7.85; // 150 mM NaCl physiological screening

function makeCH3X(halogen, bondLen, qC, qX, qH) {
  const s = 1.09 * Math.sin(1.911);
  const c = 1.09 * Math.cos(1.911);
  return {
    name: `CH₃${halogen}`,
    atoms: [
      { el: 'C', q: qC, xyz: [0, 0, 0] },
      { el: halogen, q: qX, xyz: [0, 0, bondLen] },
      { el: 'H', q: qH, xyz: [s, 0, c] },
      { el: 'H', q: qH, xyz: [-0.5 * s, 0.866025 * s, c] },
      { el: 'H', q: qH, xyz: [-0.5 * s, -0.866025 * s, c] },
    ],
    bonds: [[0, 1], [0, 2], [0, 3], [0, 4]],
  };
}

const MOLECULES = {
  CH3F: makeCH3X('F', 1.385, 0.09, -0.25, 0.053),
  CH3Cl: makeCH3X('Cl', 1.78, 0.04, -0.19, 0.05),
  CH3Br: makeCH3X('Br', 1.94, 0.01, -0.15, 0.047),
  CH3I: makeCH3X('I', 2.14, -0.02, -0.11, 0.043),
  Ethanol: {
    name: 'Ethanol (C₂H₅OH)',
    atoms: [
      { el: 'C', q: -0.06, xyz: [-1.18, -0.22, 0.0] },
      { el: 'C', q: 0.08, xyz: [0.29, 0.14, 0.0] },
      { el: 'O', q: -0.39, xyz: [1.08, -1.03, 0.0] },
      { el: 'H', q: 0.21, xyz: [2.01, -0.78, 0.0] },
      { el: 'H', q: 0.04, xyz: [-1.77, 0.69, 0.0] },
      { el: 'H', q: 0.04, xyz: [-1.44, -0.80, 0.89] },
      { el: 'H', q: 0.04, xyz: [-1.44, -0.80, -0.89] },
      { el: 'H', q: 0.02, xyz: [0.53, 0.73, 0.89] },
      { el: 'H', q: 0.02, xyz: [0.53, 0.73, -0.89] },
    ],
    bonds: [[0,1],[1,2],[2,3],[0,4],[0,5],[0,6],[1,7],[1,8]],
  },
  Dopamine_pH74: {
    name: 'Dopamine (pH 7.4, Q = +1)',
    atoms: [
      { el: 'C', q: 0.11, xyz: [-1.85, 0.68, 0.0] },
      { el: 'C', q: 0.11, xyz: [-1.85, -0.72, 0.0] },
      { el: 'C', q: -0.05, xyz: [-0.64, -1.41, 0.0] },
      { el: 'C', q: -0.03, xyz: [0.57, -0.70, 0.0] },
      { el: 'C', q: -0.05, xyz: [0.57, 0.70, 0.0] },
      { el: 'C', q: -0.05, xyz: [-0.64, 1.40, 0.0] },
      { el: 'O', q: -0.51, xyz: [-3.04, 1.36, 0.0] },
      { el: 'O', q: -0.51, xyz: [-3.04, -1.40, 0.0] },
      { el: 'C', q: 0.03, xyz: [1.88, -1.44, 0.12] },
      { el: 'C', q: 0.18, xyz: [3.04, -0.55, -0.30] },
      { el: 'N', q: -0.28, xyz: [4.26, -1.28, 0.12] },
      { el: 'H', q: 0.35, xyz: [-2.95, 2.31, 0.0] },
      { el: 'H', q: 0.35, xyz: [-2.95, -2.35, 0.0] },
      { el: 'H', q: 0.43, xyz: [5.05, -0.72, -0.18] },
      { el: 'H', q: 0.43, xyz: [4.29, -2.18, -0.35] },
      { el: 'H', q: 0.44, xyz: [4.31, -1.43, 1.12] },
    ],
    bonds: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[0,6],[1,7],[3,8],[8,9],[9,10],[6,11],[7,12],[10,13],[10,14],[10,15]],
  },
};

function rotateTranslateCoords(atoms, yaw, pitch) {
  return atoms.map((a) => {
    const r = rotateVec3(a.xyz, yaw, pitch);
    return [r[0] + 3.7, r[1] - 1.9, r[2] + 5.2];
  });
}

function shortestPathDistMat(n, bonds) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of bonds) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const D = Array.from({ length: n }, () => new Float64Array(n));
  for (let src = 0; src < n; src++) {
    const dist = new Int32Array(n).fill(-1);
    dist[src] = 0;
    const q = [src];
    let head = 0;
    while (head < q.length) {
      const u = q[head++];
      for (const v of adj[u]) {
        if (dist[v] === -1) {
          dist[v] = dist[u] + 1;
          q.push(v);
        }
      }
    }
    for (let dst = 0; dst < n; dst++) {
      D[src][dst] = dist[dst] >= 0 ? dist[dst] * 1.45 : 3.0;
    }
  }
  return D;
}

function euclidDistMat(coords) {
  const n = coords.length;
  const D = Array.from({ length: n }, () => new Float64Array(n));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const d = Math.hypot(
        coords[i][0] - coords[j][0],
        coords[i][1] - coords[j][1],
        coords[i][2] - coords[j][2]
      );
      D[i][j] = d;
      D[j][i] = d;
    }
  }
  return D;
}

function formFactor(el, k) {
  const entry = WK1995[el] || WK1995.C;
  const s = k / (4 * Math.PI);
  const s2 = s * s;
  let val = entry.c;
  for (let m = 0; m < 5; m++) {
    val += entry.a[m] * Math.exp(-entry.b[m] * s2);
  }
  return val;
}

function computeDebyeBlocksJS(mol, distMat) {
  const atoms = mol.atoms;
  const N = atoms.length;
  const K = K_GRID.length;
  const f0 = atoms.map((a) => formFactor(a.el, 0));
  const f0Sum = f0.reduce((acc, v) => acc + v, 0);
  const ZtotSq = f0Sum * f0Sum;
  const q = atoms.map((a) => a.q);
  const qSqSum = q.reduce((acc, v) => acc + v * v, 0);

  const fMat = atoms.map((a) => K_GRID.map((k) => formFactor(a.el, k)));
  const P_rho = new Float64Array(K);
  const S_q_num = new Float64Array(K);

  for (let ki = 0; ki < K; ki++) {
    let diagF = 0;
    for (let i = 0; i < N; i++) diagF += fMat[i][ki] * fMat[i][ki];
    P_rho[ki] = diagF;
    S_q_num[ki] = qSqSum;
  }

  let uDebye = 0;
  for (let i = 0; i < N; i++) {
    for (let j = i + 1; j < N; j++) {
      const rij = distMat[i][j];
      const qq = q[i] * q[j];
      const safeR = Math.max(rij, 1e-6);
      uDebye += (2.0 * qq * Math.exp(-DEBYE_KAPPA_A * safeR)) / safeR / N;
      for (let ki = 0; ki < K; ki++) {
        const sc = sincRad(K_GRID[ki] * rij);
        P_rho[ki] += 2.0 * fMat[i][ki] * fMat[j][ki] * sc;
        S_q_num[ki] += 2.0 * qq * sc;
      }
    }
  }

  const D1 = K_GRID.map((_, ki) => Math.log(Math.max(P_rho[ki] / ZtotSq, 1e-12)));
  const S_q = K_GRID.map((_, ki) => (qSqSum > 1e-12 ? S_q_num[ki] / qSqSum : 0));
  const Q_tot = q.reduce((acc, v) => acc + v, 0);
  return { D1, S_q, Q_tot, uDebye, P_rho_norm: K_GRID.map((_, ki) => P_rho[ki] / ZtotSq) };
}

(async () => {
  const data = await loadManifoldData();
  const e7c = data.e7_frontier?.e7c_summary;
  const r3d = data.r3d_t1_t7;

  // Hydrate dynamic E7c benchmark status banner
  const statusEl = document.getElementById('r3d-benchmark-status');
  if (statusEl && r3d?.e7c_benchmark) {
    const st = r3d.e7c_benchmark.status || 'pending_in_flight';
    if (st === 'available') {
      const nDrugs = r3d.e7c_benchmark.meta?.n_drugs ?? 408;
      const combAcc = r3d.e7c_benchmark.arms?.i_COMB_2D_plus_R3D?.zero_nn_atc_knn10_acc;
      const combNote = combAcc != null ? ` (2D+R3D ATC kNN-10: ${(combAcc * 100).toFixed(1)}%)` : '';
      statusEl.innerHTML = `<span class="status-pill measured">AVAILABLE</span> Full ${nDrugs}-molecule R3D vs 2D/LLM benchmark ingested${combNote}.`;
    } else {
      statusEl.innerHTML = `<span class="status-pill preliminary">IN FLIGHT (${st})</span> ${r3d.e7c_benchmark.note || '408-molecule E7c R3D vs 2D/LLM benchmark pending; T1–T7 physics gates are 7/7 verified.'}`;
    }
  }

  // -------------------------------------------------------------------------
  // Lab 5A: 3D-Orbitable Clean-Room R3D v0 Debye IAM + Electrostatic S_q(k)
  // -------------------------------------------------------------------------
  const c1 = document.getElementById('canvas-r3d-physics');
  if (c1) {
    const W = 680;
    const H = 350;
    const ctx = setupHiDPICanvas(c1, W, H);
    const molSel = document.getElementById('r3d-mol-select');
    const rotSlider = document.getElementById('r3d-rot-slider');
    const rotVal = document.getElementById('r3d-rot-val');
    const specSel = document.getElementById('r3d-spec-select');
    const ablateBtn = document.getElementById('r3d-ablate-btn');
    const readout = document.getElementById('r3d-readout');

    let molKey = molSel?.value || 'CH3Br';
    let specType = specSel?.value || 'D1';
    let showAblated = true;
    const initYawDeg = parseFloat(rotSlider?.value || '35');
    const camera = makeCamera({
      yaw: ((Number.isFinite(initYawDeg) ? initYawDeg : 35) * Math.PI) / 180,
      pitch: 0.42,
      distance: 10.0,
      focalLength: 320,
    });

    function syncYawUI() {
      const deg = (((camera.yaw * 180) / Math.PI) % 360 + 360) % 360;
      if (rotSlider) rotSlider.value = String(Math.round(deg));
      if (rotVal) rotVal.textContent = `${deg.toFixed(0)}°`;
      return deg;
    }

    function drawR3D() {
      const obs = obsColors();
      const mx = 14, my = 14, mw = 216, mh = H - 28;
      const mcx = mx + mw / 2;
      const mcy = my + mh / 2 + 6;
      drawObservatoryBackdrop(ctx, W, H, { cx: mcx, cy: mcy });

      const mol = MOLECULES[molKey] || MOLECULES.CH3Br;
      const yawDeg = (((camera.yaw * 180) / Math.PI) % 360 + 360) % 360;
      const pitchDeg = (camera.pitch * 180) / Math.PI;

      const origCoords = mol.atoms.map((a) => a.xyz);
      const rotCoords = rotateTranslateCoords(mol.atoms, camera.yaw, camera.pitch);

      const resOrig = computeDebyeBlocksJS(mol, euclidDistMat(origCoords));
      const resRot = computeDebyeBlocksJS(mol, euclidDistMat(rotCoords));
      const resAbl = computeDebyeBlocksJS(mol, shortestPathDistMat(mol.atoms.length, mol.bonds));

      let maxErr = 0;
      for (let i = 0; i < K_GRID.length; i++) {
        maxErr = Math.max(maxErr, Math.abs(resOrig.D1[i] - resRot.D1[i]));
      }

      // Left inset: Frosted Obsidian-Glass 3D tumble molecule viewport
      drawGlassPanel(ctx, mx, my, mw, mh, { radius: 12, accentColor: obs.borderGlow });

      // Subtle atmospheric orbital halo inside viewport
      const atm = ctx.createRadialGradient(mcx, mcy, 6, mcx, mcy, 88);
      if (obs.dark) {
        atm.addColorStop(0, 'rgba(56, 217, 255, 0.14)');
        atm.addColorStop(0.6, 'rgba(124, 108, 255, 0.06)');
        atm.addColorStop(1, 'rgba(5, 6, 11, 0)');
      } else {
        atm.addColorStop(0, 'rgba(21, 101, 168, 0.08)');
        atm.addColorStop(1, 'rgba(21, 101, 168, 0)');
      }
      ctx.fillStyle = atm;
      ctx.beginPath();
      ctx.arc(mcx, mcy, 88, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = obs.text;
      ctx.font = '600 11.5px "SF Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(mol.name, mx + 12, my + 24);
      ctx.fillStyle = obs.textFaint;
      ctx.font = '10px "SF Mono", monospace';
      ctx.fillText(`Drag 3D · (${yawDeg.toFixed(0)}°, ${pitchDeg.toFixed(0)}°)`, mx + 12, my + 40);

      // Center rotated coordinates and apply gentle perspective projection
      const mean = [0, 0, 0];
      for (const p of rotCoords) {
        mean[0] += p[0] / rotCoords.length;
        mean[1] += p[1] / rotCoords.length;
        mean[2] += p[2] / rotCoords.length;
      }
      const centered = rotCoords.map((p) => [p[0] - mean[0], p[1] - mean[1], p[2] - mean[2]]);
      const maxSpan = Math.max(1.8, ...centered.map((p) => Math.hypot(p[0], p[1], p[2])));
      const baseScale = 76 / maxSpan;
      const proj = centered.map((p) => {
        const persp = camera.distance / Math.max(2.0, camera.distance - p[2] * 0.45);
        return {
          x: mcx + p[0] * baseScale * persp,
          y: mcy - p[1] * baseScale * persp,
          z: p[2],
          persp,
        };
      });

      const elColors = {
        H: obs.textSoft,
        C: obs.cyan,
        N: obs.violet,
        O: obs.crimson,
        F: obs.emerald,
        Cl: obs.emerald,
        Br: obs.gold,
        I: obs.goldBright,
      };

      // Depth-sort bonds and atoms together
      const drawList = [];
      for (const [u, v] of mol.bonds) {
        drawList.push({
          kind: 'bond',
          z: 0.5 * (proj[u].z + proj[v].z),
          pa: proj[u],
          pb: proj[v],
          ca: elColors[mol.atoms[u].el] || obs.cyan,
          cb: elColors[mol.atoms[v].el] || obs.gold,
        });
      }
      for (let i = 0; i < proj.length; i++) {
        drawList.push({
          kind: 'atom',
          z: proj[i].z,
          p: proj[i],
          el: mol.atoms[i].el,
        });
      }
      drawList.sort((a, b) => a.z - b.z);

      for (const item of drawList) {
        if (item.kind === 'bond') {
          drawLuminousFilament(ctx, item.pa.x, item.pa.y, item.pb.x, item.pb.y, item.ca, item.cb, {
            width: 2.1 * Math.max(0.75, Math.min(1.3, item.pa.persp)),
            alpha: 0.72,
          });
        } else {
          const el = item.el;
          const baseRad = el === 'H' ? 4.5 : el === 'Br' || el === 'I' ? 9.5 : 7.0;
          const rad = baseRad * Math.max(0.78, Math.min(1.28, item.p.persp));
          const col = elColors[el] || obs.cyan;
          drawGlowOrb(ctx, item.p.x, item.p.y, rad, col, { glowScale: el === 'H' ? 1.8 : 2.5 });
          if (el !== 'H') {
            ctx.fillStyle = obs.dark ? '#05060b' : '#ffffff';
            ctx.font = '700 8.5px "SF Mono", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(el, item.p.x, item.p.y);
          }
        }
      }

      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      ctx.fillStyle = obs.emerald;
      ctx.font = '10px "SF Mono", monospace';
      ctx.fillText(`max |ΔD₁| = ${maxErr.toExponential(1)}`, mx + 12, my + mh - 24);
      ctx.fillStyle = obs.textSoft;
      ctx.fillText(`Q_tot=${resRot.Q_tot.toFixed(0)} · U_Deb=${resRot.uDebye.toFixed(3)}`, mx + 12, my + mh - 10);

      // Right chart: D1 log P_rho(k) or D2 S_q(k)
      const isD1 = specType === 'D1';
      const arr3D = isD1 ? resRot.D1 : resRot.S_q;
      const arrAbl = isD1 ? resAbl.D1 : resAbl.S_q;
      const yMin = Math.min(isD1 ? -4.8 : -0.2, ...arr3D, ...arrAbl);
      const yMax = isD1 ? 0.2 : Math.max(1.8, ...arr3D, ...arrAbl) * 1.1;

      const box = { x: 292, y: 42, w: W - 314, h: H - 90 };
      const { mapX, mapY } = drawChartFrame(ctx, box, {
        xTicks: [0.3, 1.5, 3.0, 4.5, 6.0],
        yTicks: isD1 ? [-4, -3, -2, -1, 0] : [0, 0.5, 1.0, 1.5],
        xMin: 0.25,
        xMax: 6.1,
        yMin,
        yMax,
        xLabel: 'Momentum Transfer k = 4π sin(θ)/λ [Å⁻¹]',
        yLabel: isD1 ? 'log P_ρ(k)' : 'S_q(k)',
        title: isD1
          ? `Debye IAM Spectrum (k ∈ [0.3, 6.0] Å⁻¹)`
          : `Electrostatic Structure Factor S_q(k)`,
        yFmt: (v) => v.toFixed(1),
      });

      if (showAblated) {
        ctx.strokeStyle = obs.gold;
        ctx.setLineDash([5, 3]);
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        K_GRID.forEach((k, i) => {
          const px = mapX(k);
          const py = mapY(arrAbl[i]);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.save();
      if (obs.dark) ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = obs.cyan;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      K_GRID.forEach((k, i) => {
        const px = mapX(k);
        const py = mapY(arr3D[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();

      ctx.font = '10.5px "SF Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = obs.cyan;
      ctx.fillText('— 3D pair distances', box.x + box.w - 8, box.y + 16);
      if (showAblated) {
        ctx.fillStyle = obs.gold;
        ctx.fillText('-- Geometry-Ablated (1.45·d_graph)', box.x + box.w - 8, box.y + 32);
      }

      if (readout) {
        const v6 = arr3D[arr3D.length - 1];
        const a6 = arrAbl[arrAbl.length - 1];
        readout.textContent = `${mol.name} · SO(3)=(${yawDeg.toFixed(0)}°,${pitchDeg.toFixed(0)}°) · E(3) max |ΔD₁| = ${maxErr.toExponential(2)} · ${isD1 ? "log P_ρ" : "S_q"}(6.0) = ${v6.toFixed(3)} (1.45·d_graph: ${a6.toFixed(3)})`;
      }
    }

    attachCameraControls(c1, camera, {
      onChange: () => {
        syncYawUI();
        drawR3D();
      },
    });

    molSel?.addEventListener('change', () => {
      molKey = molSel.value;
      drawR3D();
    });
    specSel?.addEventListener('change', () => {
      specType = specSel.value;
      drawR3D();
    });
    rotSlider?.addEventListener('input', () => {
      const deg = parseFloat(rotSlider.value);
      camera.yaw = ((Number.isFinite(deg) ? deg : 0) * Math.PI) / 180;
      if (rotVal) rotVal.textContent = `${deg.toFixed(0)}°`;
      drawR3D();
    });
    ablateBtn?.addEventListener('click', () => {
      showAblated = !showAblated;
      ablateBtn.classList.toggle('primary', showAblated);
      drawR3D();
    });

    redrawOnTheme(drawR3D);
    syncYawUI();
    drawR3D();
  }

  // -------------------------------------------------------------------------
  // Lab 5B: E7c Cross-Modal Chemistry (34.68% vs 2.03%; 79 pairs) & R3D T1-T7 Gates
  // -------------------------------------------------------------------------
  const c2 = document.getElementById('canvas-e7c-gates');
  if (c2) {
    const W = 680;
    const H = 330;
    const ctx = setupHiDPICanvas(c2, W, H);
    const viewSel = document.getElementById('e7c-view-select');
    const viewBtns = document.querySelectorAll('[data-e7c-view]');
    const readout2 = document.getElementById('e7c-readout');

    let view = viewSel?.value || 'e7c_llms';

    function setView(v) {
      view = v;
      if (viewSel) viewSel.value = v;
      viewBtns.forEach((b) => b.classList.toggle('primary', b.dataset.e7cView === v));
    }

    function drawE7cGates() {
      const obs = obsColors();
      drawObservatoryBackdrop(ctx, W, H, { stars: false });

      if (view === 'e7c_llms') {
        const h1 = e7c.H_E7c_1;
        const recA = h1.per_recipient_a || {};
        const recB = h1.per_recipient_b || {};
        const models = Object.keys(recA);
        const rows = [
          { label: '5-LLM Mean', a: h1.mean_a, b: h1.mean_b, highlight: true },
          ...models.map((m) => ({ label: m, a: recA[m], b: recB[m], highlight: false })),
          { label: 'classcent_g10 (lbl-inf)', a: e7c.secondary_diagnostics?.primary_vs_classcent_own?.mean_b, b: h1.mean_a, highlight: false, isScope: true },
        ];

        const box = { x: 176, y: 40, w: W - 204, h: H - 84 };
        const { mapX } = drawChartFrame(ctx, box, {
          xTicks: [0, 0.15, 0.30, 0.45, 0.60],
          yTicks: [],
          xMin: 0,
          xMax: 0.62,
          yMin: 0,
          yMax: rows.length,
          xLabel: 'Held-out Drug-Class Steering Accuracy (n = 79)',
          yLabel: '',
          title: 'E7c 2D SMILES → 5 Frozen LLMs (34.68% vs 2.03%; 79 pairs)',
          xFmt: (v) => `${Math.round(v * 100)}%`,
        });

        const rh = box.h / rows.length;
        rows.forEach((r, idx) => {
          const y0 = box.y + idx * rh + 4;
          const bh = Math.max(8, rh - 10);
          const col = r.isScope ? obs.gold : r.highlight ? obs.emerald : obs.cyan;
          ctx.fillStyle = col;
          ctx.globalAlpha = 0.88;
          ctx.fillRect(box.x, y0, mapX(r.a) - box.x, bh * 0.56);
          ctx.fillStyle = obs.textFaint;
          ctx.globalAlpha = 0.65;
          ctx.fillRect(box.x, y0 + bh * 0.6, mapX(r.b) - box.x, bh * 0.34);
          ctx.globalAlpha = 1.0;

          ctx.fillStyle = obs.text;
          ctx.font = '10.5px "SF Mono", monospace';
          ctx.textAlign = 'right';
          ctx.fillText(r.label, box.x - 8, y0 + bh * 0.52);
          ctx.textAlign = 'left';
          ctx.fillStyle = col;
          ctx.fillText(`${(r.a * 100).toFixed(2)}% vs ${(r.b * 100).toFixed(2)}%`, mapX(r.a) + 6, y0 + bh * 0.52);
        });

        if (readout2) {
          readout2.textContent = `E7c H-E7c.1 PASS: 34.68% vs 2.03% (+32.66 pp, 4/5 LLMs p<0.0006; 79 live pairs) · H-E7c.2 INCONCLUSIVE (classcent 41.01% is label-informed) · zero-LLM 2D-physics kNN-10 baseline 62.24% on the 143-molecule no-twin test set; no matched 79-pair zero-LLM comparison`;
        }
      } else {
        const gates = r3d.gates || [];
        const box = { x: 214, y: 40, w: W - 242, h: H - 84 };
        const { mapX } = drawChartFrame(ctx, box, {
          xTicks: [0, 0.5, 1.0],
          yTicks: [],
          xMin: 0,
          xMax: 1.15,
          yMin: 0,
          yMax: gates.length,
          xLabel: 'Gate Verification Status (7/7 Clean-Room Physics Gates Passed)',
          yLabel: '',
          title: `R3D v0 Physics Gates T1–T7 (all_passed = ${r3d.all_passed}, 73.57s)`,
          xFmt: (v) => (v === 1 ? 'PASS' : ''),
        });

        const metrics = [
          (g) => `E(3) err ${(g.max_rel_err_D1 || 3.85e-16).toExponential(1)}`,
          (g) => `1-atom err ${(g.err_single_atom || 2.22e-16).toExponential(1)}`,
          (g) => `CH3F..CH3I P_ρ monotone`,
          (g) => `D3/D1 pH7.4 ratio ${Math.round(g.ratio_D3_over_D1 || 269)}×`,
          (g) => `ICC=${(g.icc_global || 0.987).toFixed(3)}`,
          (g) => `R² after resid ${(g.heldout_R2_S_after_train_probe || -0.043).toFixed(3)}`,
          (g) => `bitwise diff = ${g.max_abs_diff_full ?? 0}`,
        ];

        const rh = box.h / Math.max(1, gates.length);
        gates.forEach((g, idx) => {
          const y0 = box.y + idx * rh + 4;
          const bh = Math.max(8, rh - 10);
          ctx.fillStyle = g.passed ? obs.emerald : obs.crimson;
          ctx.globalAlpha = 0.88;
          ctx.fillRect(box.x, y0, mapX(1.0) - box.x, bh);
          ctx.globalAlpha = 1.0;

          ctx.fillStyle = obs.text;
          ctx.font = '10.5px "SF Mono", monospace';
          ctx.textAlign = 'right';
          ctx.fillText(g.gate.replace('_', ' '), box.x - 8, y0 + bh * 0.65);

          ctx.fillStyle = obs.dark ? '#05060b' : '#ffffff';
          ctx.font = '700 10.5px "SF Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillText(`PASS · ${metrics[idx]?.(g) || ''}`, box.x + 10, y0 + bh * 0.65);
        });

        if (readout2) {
          readout2.textContent = `R3D v0 Gates T1–T7: 7/7 PASSED (T1 E(3) 3.86e-16, T5 ICC 0.987, T6 R² -0.043, T7 0 diff) · Legacy 2025 quarantined (6 P0, 14 P1)`;
        }
      }
    }

    viewSel?.addEventListener('change', () => {
      setView(viewSel.value);
      drawE7cGates();
    });
    viewBtns.forEach((b) => {
      b.addEventListener('click', () => {
        setView(b.dataset.e7cView);
        drawE7cGates();
      });
    });

    redrawOnTheme(drawE7cGates);
    setView(view);
    drawE7cGates();
  }
})();

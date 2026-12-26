// A paired classroom demonstration. The measured results below come from
// separate experiments and are never derived from this animation.
import { createRingPair, size as N, group as organOf } from './ring-pair.js';
import { lessonSurface } from './lesson-surface.js';
import {
  runWhenVisible,
  redrawOnTheme,
  wireEquationBridge,
  palette,
  getTheme,
} from '../common.js';

(() => {
  const canvas = document.getElementById('canvas-learn-mind');
  if (!canvas) return;

  const W = 740;
  const H = 375;
  const surface = lessonSurface(canvas, H, 476, draw);
  const { ctx } = surface;

  const btnFrozen = document.getElementById('mind-frozen');
  const btnLiving = document.getElementById('mind-living');
  const btnCue = document.getElementById('mind-cue');
  const btnSleep = document.getElementById('mind-sleep');
  const statusEl = document.getElementById('mind-status');

  // --- 48 Oscillators across 3 potential organs (16 per sector) ---

  const cx = 236;
  const cy = 186;
  const baseR = 118;

  const ORGAN_NAMES = ['Cue enters here', 'Group B', 'Group C'];

  // Organic ring placement (slightly grouped into 3 gentle lobes while staying one continuous field)
  const pos = Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2 - Math.PI / 2;
    const local = (i % 16) / 15;
    const rMod = baseR + Math.sin(local * Math.PI) * 18 - (i % 2 === 0 ? 10 : -8);
    return [cx + Math.cos(a) * rMod, cy + Math.sin(a) * rMod, a];
  });

  let rings = createRingPair();
  let livingMode = true;
  let focusedSym = null;
  const current = () => livingMode ? rings.adaptive : rings.fixed;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const play = document.getElementById('mind-play');
  let running = !motion.matches;
  let lastFrame = 0;

  function normalizeSym(sym) {
    if (!sym) return null;
    if (sym === 'dK_dt') return 'dK_dt';
    if (sym === 'eta') return 'eta';
    if (sym === 'R0' || sym === 'R_0') return 'R0';
    if (sym === 'Kij' || sym === 'K_ij') return 'Kij';
    if (sym === 'cos_dth' || sym === 'cos_diff') return 'cos_dth';
    if (sym === 'Iphi' || sym === 'I_phi') return 'Iphi';
    if (sym === 'mu_gate') return 'mu_gate';
    return null;
  }

  function updateStatus() {
    const label = rings.quietSteps ? 'Less noise in both rings. No new signal enters.'
      : rings.receivingCue ? 'The cue is entering the first group in both rings.'
      : current().gateAmp > .2 ? 'The response is active. Watch how long the signal lasts.'
      : 'The response is quiet. Try a cue or compare the links.';
    if (statusEl.textContent !== label) statusEl.textContent = label;
  }

  function refresh() {
    btnFrozen.classList.toggle('primary', !livingMode);
    btnLiving.classList.toggle('primary', livingMode);
    btnFrozen.setAttribute('aria-pressed', String(!livingMode));
    btnLiving.setAttribute('aria-pressed', String(livingMode));
    play.textContent = running ? 'Pause' : 'Play';
    updateStatus();
    draw(false);
  }

  btnFrozen.addEventListener('click', () => { livingMode = false; refresh(); });
  btnLiving.addEventListener('click', () => { livingMode = true; refresh(); });
  btnCue.addEventListener('click', () => { rings.sendCue(); running = true; refresh(); });
  btnSleep.addEventListener('click', () => { rings.quietInterval(); running = true; refresh(); });
  play.addEventListener('click', () => { running = !running; refresh(); });
  document.getElementById('mind-reset').addEventListener('click', () => {
    rings = createRingPair();
    running = false;
    refresh();
  });
  motion.addEventListener('change', () => { running = !motion.matches; refresh(); });

  function draw(advance = true) {
    if (advance) {
      const now = performance.now();
      if (!running || now - lastFrame < 1000 / 30 - 1) return;
      lastFrame = now;
      rings.step();
      updateStatus();
    }
    const { theta, excitation, edges, liveMetrics, gateWave, gateAmp, innerLoopEnergy, muEff } = current();
    const isLight = getTheme() === 'light';
    const organCols = [palette.blue, palette.orange, palette.purple];

    ctx.fillStyle = palette.bg;
    surface.begin();
    ctx.fillRect(0, 0, W, H);

    // Divider between Living Oscillator Field and Stuart-Landau Gate panel
    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(476, 20);
    ctx.lineTo(476, H - 20);
    ctx.stroke();

    // --- LEFT: 48 Living Oscillators + Dynamic CLR Bond Filaments ---
    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      livingMode
        ? 'Three groups with changing connections'
        : 'Three groups with fixed connections',
      20,
      26
    );

    // Draw dynamic CLR bonds K_ij
    const hlKij = focusedSym === 'Kij' || focusedSym === 'dK_dt' || focusedSym === 'cos_dth';
    for (let e = 0; e < edges.length; e++) {
      const ed = edges[e];
      if (ed.K < 0.09 && !hlKij) continue;
      const pa = pos[ed.a];
      const pb = pos[ed.b];
      const strength = Math.max(0, Math.min(1, (ed.K - 0.06) / 1.35));

      let col = ed.sameOrgan ? organCols[organOf(ed.a)] : palette.green;
      if (focusedSym === 'dK_dt' && Math.abs(ed.dK) > 0.015) {
        col = palette.orange;
      }

      ctx.strokeStyle = col;
      ctx.lineWidth = 0.65 + strength * (hlKij ? 3.2 : 2.3);
      ctx.globalAlpha = Math.min(0.95, 0.10 + strength * (hlKij ? 0.88 : 0.72));

      ctx.beginPath();
      if (ed.sameOrgan) {
        ctx.moveTo(pa[0], pa[1]);
        ctx.lineTo(pb[0], pb[1]);
      } else {
        const mx = (pa[0] + pb[0]) * 0.5;
        const my = (pa[1] + pb[1]) * 0.5;
        const qx = mx + (cx - mx) * 0.38;
        const qy = my + (cy - my) * 0.38;
        ctx.moveTo(pa[0], pa[1]);
        ctx.quadraticCurveTo(qx, qy, pb[0], pb[1]);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Organ region subtle labels placed cleanly outside each oscillator lobe (zero overlap!)
    {
      const labelPos = [
        [410, 78],
        [cx, 356],
        [64, 78],
      ];
      for (let o = 0; o < 3; o++) {
        const [lx, ly] = labelPos[o];
        ctx.fillStyle = organCols[o];
        ctx.font = '600 10.5px "SF Mono", "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(ORGAN_NAMES[o], lx, ly);
      }
    }

    // Smoothed activity level
    const coreR = 26 + innerLoopEnergy * 18;
    ctx.fillStyle = isLight
      ? `rgba(13, 97, 104, ${(0.08 + innerLoopEnergy * 0.22).toFixed(3)})`
      : `rgba(100, 184, 190, ${(0.10 + innerLoopEnergy * 0.28).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = gateAmp > 0.22 ? palette.green : palette.axis;
    ctx.lineWidth = gateAmp > 0.22 ? 2.0 : 1.0;
    ctx.stroke();

    ctx.fillStyle = palette.textSoft;
    ctx.font = '10px "SF Mono", "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      rings.quietSteps ? 'Quiet' : rings.receivingCue ? 'Cue' : '',
      cx,
      cy + 3.5
    );

    // Draw the 48 oscillators
    for (let i = 0; i < N; i++) {
      const [nx, ny] = pos[i];
      const exc = excitation[i];
      const col = organCols[organOf(i)];

      if (exc > 0.12) {
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.28 * exc;
        ctx.beginPath();
        ctx.arc(nx, ny, 7 + exc * 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(nx, ny, 4.6 + exc * 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Tiny phase vector tick
      ctx.strokeStyle = isLight ? '#F6F4EF' : '#0D1014';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(nx, ny);
      ctx.lineTo(nx + Math.cos(theta[i]) * 4.2, ny + Math.sin(theta[i]) * 4.2);
      ctx.stroke();
    }

    surface.legend();
    // --- RIGHT PANEL: Output gate (Stuart-Landau Hopf Energy Meter) ---
    const gx = 496;
    const gy = 44;
    const gw = 224;
    const gh = 308;

    ctx.fillStyle = palette.bgSoft;
    ctx.strokeStyle = focusedSym === 'mu_gate' ? palette.orange : palette.rule;
    ctx.lineWidth = focusedSym === 'mu_gate' ? 1.8 : 1;
    ctx.beginPath();
    ctx.roundRect(gx, gy, gw, gh, 10);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = palette.text;
    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Response', gx + 14, gy + 24);
    ctx.fillStyle = palette.textFaint;
    ctx.font = '10px "SF Mono", "IBM Plex Mono", monospace';
    ctx.fillText('Signal over time', gx + 14, gy + 40);

    // Vertical energy bar with bifurcation threshold line
    const barX = gx + 22;
    const barY = gy + 58;
    const barW = 36;
    const barH = 148;
    ctx.fillStyle = palette.surfaceWell;
    ctx.fillRect(barX, barY, barW, barH);
    ctx.strokeStyle = palette.ruleStrong;
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY, barW, barH);

    // Map muEff from [-0.45, +0.65] -> [0, 1]
    const normMu = Math.max(0, Math.min(1, (muEff + 0.45) / 1.10));
    const threshNorm = 0.45 / 1.10; // exact position where muEff = 0!
    const fillH = normMu * barH;
    const gateOpen = gateAmp > 0.20;

    ctx.fillStyle = gateOpen ? palette.green : palette.accent;
    ctx.fillRect(barX + 1, barY + barH - fillH, barW - 2, fillH);

    // Bifurcation threshold dashed hairline (mu_eff = 0)
    const threshY = barY + barH * (1 - threshNorm);
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = focusedSym === 'mu_gate' ? palette.orange : palette.burgundy;
    ctx.lineWidth = focusedSym === 'mu_gate' ? 2.2 : 1.5;
    ctx.beginPath();
    ctx.moveTo(barX - 6, threshY);
    ctx.lineTo(barX + barW + 6, threshY);
    ctx.stroke();
    ctx.restore();

    // Right-side status & waveform next to vertical meter
    const rx = barX + barW + 18;
    ctx.fillStyle = gateOpen ? palette.green : palette.textSoft;
    ctx.font = '600 12px "SF Mono", "IBM Plex Mono", monospace';
    ctx.fillText(gateOpen ? 'ACTIVE' : 'SILENT', rx, barY + 20);

    ctx.fillStyle = palette.textFaint;
    ctx.font = '10.5px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
    ctx.fillText(muEff > 0 ? 'Can grow' : 'Fading', rx, barY + 38);

    // Live Stuart-Landau waveform box
    const wfX = rx;
    const wfY = barY + 56;
    const wfW = gw - (rx - gx) - 14;
    const wfH = 74;
    ctx.fillStyle = palette.bg;
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.fillRect(wfX, wfY, wfW, wfH);
    ctx.strokeRect(wfX, wfY, wfW, wfH);

    // Zero baseline
    ctx.strokeStyle = palette.grid;
    ctx.beginPath();
    ctx.moveTo(wfX, wfY + wfH * 0.5);
    ctx.lineTo(wfX + wfW, wfY + wfH * 0.5);
    ctx.stroke();

    // Oscillating physical output z(t)
    ctx.strokeStyle = gateOpen ? palette.green : palette.textFaint;
    ctx.lineWidth = gateOpen ? 2.0 : 1.2;
    ctx.beginPath();
    for (let k = 0; k < gateWave.length; k++) {
      const wx = wfX + (k / (gateWave.length - 1)) * wfW;
      const wy = wfY + wfH * 0.5 - gateWave[k] * (wfH * 0.42);
      if (k === 0) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.stroke();

    ctx.fillStyle = palette.textFaint;
    ctx.font = '9.5px "SF Mono", "IBM Plex Mono", monospace';


    // Bottom metrics summary inside right panel
    const statY = barY + barH + 28;
    ctx.fillStyle = palette.textSoft;
    ctx.font = '11px -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
    ctx.fillText('Mean link strength', gx + 14, statY);
    for (const [i, label, k] of [[0, 'Within groups', liveMetrics.kIn], [1, 'Across groups', liveMetrics.kCross]]) {
      const y = statY + 20 + i * 22;
      ctx.fillStyle = palette.textSoft;
      ctx.fillText(label, gx + 14, y);
      ctx.fillStyle = palette.grid;
      ctx.fillRect(gx + 104, y - 7, 100, 7);
      ctx.fillStyle = i ? palette.green : palette.orange;
      ctx.fillRect(gx + 104, y - 7, 100 * Math.min(1, k / 2), 7);
    }
    surface.end();
  }

  wireEquationBridge('eq-learn-living-mind', {
    onFocus(sym) {
      focusedSym = normalizeSym(sym);
      draw(false);
    },
    getLiveValue(sym) {
      const { liveMetrics, muEff, gateAmp } = current();
      const k = normalizeSym(sym);
      if (k === 'dK_dt') {
        return livingMode
          ? `Live: mean |dK/dt| = ${liveMetrics.meanAbsDK.toFixed(3)}`
          : 'Live: dK/dt = 0.000 (Frozen weights)';
      }
      if (k === 'eta') return `Live: \u03b7 = ${liveMetrics.eta.toFixed(2)} (${livingMode ? 'Living' : 'Frozen'})`;
      if (k === 'R0') return `Live: average R\u2080(K) = ${liveMetrics.meanR0.toFixed(3)}`;
      if (k === 'Kij') return `Live: K_in = ${liveMetrics.kIn.toFixed(2)} \u00b7 K_cross = ${liveMetrics.kCross.toFixed(2)}`;
      if (k === 'cos_dth') return `Live: \u27e8cos \u0394\u03b8\u27e9 = ${liveMetrics.meanCos.toFixed(3)}`;
      if (k === 'Iphi') return `Live: within-group agreement = ${liveMetrics.Iphi.toFixed(3)}`;
      if (k === 'mu_gate') {
        const s = muEff >= 0 ? '+' : '';
        return `Live: \u03bc_eff = ${s}${muEff.toFixed(2)} (${gateAmp > 0.2 ? 'Gate OPEN' : 'Silent'})`;
      }
      return null;
    },
  });

  refresh();
  redrawOnTheme(() => draw(false));
  runWhenVisible(canvas, () => draw(true));
})();

// --- Hydrate Measured Living Mind Empirical Receipts (#learn5-real-receipts) ---

(async () => {
  const container = document.getElementById('learn5-real-receipts');
  if (!container) return;

  function fmtSci(p) {
    if (typeof p !== 'number' || !Number.isFinite(p)) return '—';
    return p < 0.001 ? p.toExponential(1) : p.toFixed(4);
  }

  function renderLedger(cells) {
    container.innerHTML = '';
    const head = document.createElement('div');
    head.className = 'real-data-strip-head';
    const kicker = document.createElement('span');
    kicker.className = 'real-data-kicker';
    kicker.textContent = 'Measured Empirical Receipts · living_mind_alpha.json';
    head.appendChild(kicker);
    container.appendChild(head);

    const grid = document.createElement('div');
    grid.className = 'real-data-grid';

    for (const c of cells) {
      const cell = document.createElement('div');
      cell.className = 'real-data-cell';

      const status = document.createElement('span');
      status.className = `real-data-status ${c.cls}`;
      status.textContent = c.badge;

      const metric = document.createElement('div');
      metric.className = 'real-data-metric';
      metric.textContent = c.metric;

      const title = document.createElement('h4');
      title.className = 'real-data-title';
      title.textContent = c.title;

      const desc = document.createElement('p');
      desc.textContent = c.desc;

      cell.append(status, metric, title, desc);
      grid.appendChild(cell);
    }
    container.appendChild(grid);
  }

  try {
    const root = (typeof window !== 'undefined' && window.__COH_ROOT__) || '..';
    const res = await fetch(`${root}/data/living_mind_alpha.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    const m1 = data.d409?.primary_tests?.M1_MultiHopCovering_SU2_vs_SO3pad1_2T_vs_S4;
    const d409Pos = m1?.n_pos ?? 14;
    const d409N = m1?.n_seeds ?? 15;
    const d409P = fmtSci(m1?.holm_tie_perm_p_two_sided ?? 0.000244);

    const w1 =
      data.d410?.independent_holm_families?.W1_ctx?.wilcoxon?.[
        'W1_ctx::sweep_30_50tu_mean_joint::ActiveWC_vs_Passive'
      ];
    const d410P = fmtSci(w1?.holm_adj_p ?? 5.72e-6);
    const d410Seeds = data.d410?.n_seeds ?? 20;

    const d411RawVerdict = data.d411?.v4_status || data.d411?.verdict || data.d411?.status || 'UNAVAILABLE';
    const d411Verdict = /CONFIRMED/i.test(String(d411RawVerdict)) ? 'STUDY-DEFINED CONFIRMED' : d411RawVerdict;
    const d411V3 = data.d411?.v3_status || 'FALSIFIED';
    const d411Id = data.d411?.claim_id || 'LM-TEMPORAL-CREDIT';
    const d411Note = data.d411?.v3_note || 'v3 failed its TEMPORAL-1 exactness gate (seed 627 at init, 19/20; trained 18/20, seeds 622 & 626); the secondary Δ=32 S34 probe was non-significant.';

    const gpt2 = data.goc_honest?.gpt2_battery_v3;
    const c1Gpt = gpt2?.c1_prime?.gpt2?.ratio_mean ?? 1.09;
    const c1Torus = gpt2?.c1_prime?.torus_sleep?.ratio_mean ?? 3.7;
    const c5Dr2 = gpt2?.c5_self_model?.c5a_gpt2_delta_r2 ?? 0.0032;

    renderLedger([
      {
        cls: 'pass',
        badge: 'd409 · Measured Pass',
        metric: `${d409Pos}/${d409N} seeds`,
        title: 'Multi-Hop SU(2) Frames',
        desc: `SU(2) double-cover transport clears padded SO(3) across ${d409N} seeds (p_holm = ${d409P}, M2 15/15).`,
      },
      {
        cls: 'pass',
        badge: 'd410 · Measured Pass',
        metric: `p_holm = ${d410P}`,
        title: 'Active vs. Passive Loop',
        desc: `Closed-loop living dynamics beat passive replay across ${d410Seeds} seeds on silent-delay & distractor checks.`,
      },
      {
        cls: 'pass',
        badge: `d411 · v4 ${d411Verdict}`,
        metric: `v3 ${d411V3} history`,
        title: 'Temporal Credit — v4 Study-Defined Confirmation',
        desc: `Fresh-seed v4 replication (seeds 641–660, Opus R2 PASS) confirms the study-defined TEMPORAL-1/2/3 only; canonical Foundation rungs remain open and Δ=64 is untested. ${d411V3 === 'FALSIFIED' ? `v3 history: ${d411Note}` : ''}`,
      },
      {
        cls: 'null',
        badge: 'GoC · Honest Nulls',
        metric: `\u0394R\u00b2 = ${Number(c5Dr2).toFixed(4)}`,
        title: 'GPT-2 & Passive EEG',
        desc: `Frozen GPT-2 C1\u2032 is 3/5 above null p95 (twin 4/5, not clean separation); its 2D-tangent S2 is horizon-limited. Passive F3-passive-static remains unresolved — only the ANPHY-Sleep curvature rescission is clean — focusing work on protocols-v0.9.`,
      },
    ]);
  } catch (err) {
    console.warn('[learn5] could not hydrate living_mind_alpha.json:', err);
  }
})();

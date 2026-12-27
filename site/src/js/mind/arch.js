/**
 * Track 4 §04: Witness Fixed Point, Interactive 4-Tier Living Mind Organ Flow & Wave 4–6 Ledger
 * Hydrates organs/claims/boundaries from lean_foundation.json
 * and d404–d411 (incl. d411 v3 FALSIFIED history and v4 CONFIRMED) from living_mind_alpha.json.
 */
import {
  setupHiDPICanvas,
  runWhenVisible,
  palette,
} from '../common.js';
import {
  obsColors,
  drawObservatoryBackdrop,
  drawGlassPanel,
  drawGlowOrb,
} from '../manifold/orbit3d.js';

// =========================================================================
// Plain-English Metadata, Tiering & Clock Mapping for all 18 Living Mind Organs
// =========================================================================
const ORGAN_META = {
  WORLD: {
    tier: 0,
    clock: 'C5 · World Loop',
    title: 'World Action Loop',
    summary: 'External environment loop providing grounded observations and consequences back to the organism.',
  },
  BODY: {
    tier: 0,
    clock: 'C0 · Fast Settle',
    title: 'Reciprocal Oscillator Body',
    summary: 'Symmetric Kuramoto/CLR oscillator substrate whose energy gradient drives local equilibrium settling.',
  },
  EAR: {
    tier: 0,
    clock: 'C1 · Input Transduction',
    title: 'Semantic Input',
    summary: 'Zeeman-style phase/magnitude sensory clamp converting external tokens or signals into oscillator forces.',
  },
  MOUTH: {
    tier: 0,
    clock: 'C1 · Output Readout',
    title: 'Action Readout',
    summary: 'Extracts informative motor or symbolic decisions from settled body states without backprop.',
  },
  LEARNING: {
    tier: 1,
    clock: 'C1 · Local Plasticity',
    title: 'Equilibrium Plasticity',
    summary: 'Local Gibbs / Equilibrium Propagation updates adjusting bond couplings using positive vs. negative phases.',
  },
  BINDING: {
    tier: 1,
    clock: 'C0–C1 · Joint Settle',
    title: 'Joint Concept Binding',
    summary: 'Tests whether features that appear together can settle into a shared pattern.',
  },
  RETENTION: {
    tier: 1,
    clock: 'C1–C2 · Critical Carry',
    title: 'Critical-Band Retention',
    summary: 'Keeps a cue available while other signals arrive. Compare active and passive carry in d410.',
  },
  SEPARATION: {
    tier: 1,
    clock: 'C1 · Contrastive Split',
    title: 'Semantic Separation',
    summary: 'Tests whether different concepts remain distinguishable after settling.',
  },
  WIRE: {
    tier: 2,
    clock: 'C2 · Directed Flow',
    title: 'Directional Routing',
    summary: 'Non-reciprocal coupling pathways routing signals from upstream semantic basins toward downstream steering.',
  },
  N2: {
    tier: 2,
    clock: 'C2 · Non-Abelian Hop',
    title: 'Non-Abelian Steering',
    summary: 'Combines transformations in sequence, so changing the order of two steps can change the result.',
  },
  TEMPORAL: {
    tier: 2,
    clock: 'C2–C3 · Delayed Credit',
    title: 'Delayed Temporal Credit',
    summary: 'Links a later outcome to earlier events. d411 v3 was FALSIFIED at its TEMPORAL-1 exactness gate (seed 627 at init, 19/20; trained 18/20, seeds 622 & 626); v4 fresh seeds confirmed study-defined TEMPORAL-1/2/3 (hybrid digital trace + oscillator body), while canonical rungs remain open and Δ=64 is untested.',
  },
  ARCHIVE: {
    tier: 2,
    clock: 'C3 · Episodic Replay',
    title: 'Episodic Archive Replay',
    summary: 'Replays stored boundary events to bridge long temporal gaps where local exponential traces fail.',
  },
  HOMEOSTAT: {
    tier: 2,
    clock: 'C4 · Multiphase Control',
    title: 'Multiphase Homeostat',
    summary: 'Adjusts the response to changing load. Its target range is a design choice.',
  },
  THOUGHT: {
    tier: 3,
    clock: 'C2–C4 · Internal Loop',
    title: 'Continuous Thought',
    summary: 'Proposed internal dynamics linking cues, steering, replay and regulation between inputs.',
  },
  LANGUAGE: {
    tier: 3,
    clock: 'C2–C5 · Continual Speech',
    title: 'Continual Language',
    summary: 'Maps internal state to a language response when the available evidence supports one.',
  },
  AGENCY: {
    tier: 3,
    clock: 'C5 · Viability Loop',
    title: 'Grounded Agency',
    summary: 'Tests whether actions and their consequences can change a later choice.',
  },
  PI: {
    tier: 3,
    clock: 'C5 · Edge Hardware',
    title: 'Edge Deployment (Pi)',
    summary: 'Lightweight edge runtime executing settled oscillator updates within strict embedded memory/power budgets.',
  },
  ANALOG: {
    tier: 3,
    clock: 'C0–C1 · Physical Hardware',
    title: 'Analog Oscillator Hardware',
    summary: 'Explores whether physical oscillators can implement the settling dynamics.',
  },
};

const TIER_DEFS = [
  { tier: 0, label: 'Tier 1 · Grounding & Body', sub: 'Sensory input, physical settle & readout' },
  { tier: 1, label: 'Tier 2 · Local Plasticity & Binding', sub: 'Equilibrium learning, binding & retention' },
  { tier: 2, label: 'Tier 3 · Routing, Credit & Homeostasis', sub: 'Directional routing, Sp(2) hops & replay' },
  { tier: 3, label: 'Tier 4 · Thought, Language & Deployment', sub: 'Continuous cognition & physical targets' },
];

const FROZEN_STALLED_ORGANS = new Set(['RETENTION', 'TEMPORAL', 'N2']);

// =========================================================================
// FIGURE 1: Flicker vs Flame (Transient dK/dt=0 vs Persistent dK/dt!=0)
// =========================================================================
(() => {
  const canvas = document.getElementById('canvas-flicker');
  if (!canvas) return;
  const W = 680;
  const H = 220;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const labels = ['1', '2', '3', '4'];
  let t = 0;

  function lampRow(y, title, litFn, livingRow) {
    const obs = obsColors();
    ctx.fillStyle = obs.textSoft;
    ctx.font = 'italic 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, 30, y - 22);
    const x0 = 30;
    const gap = 86;
    const r = 16;
    for (let i = 0; i < 4; i++) {
      const cx = x0 + 40 + i * gap;
      const lit = litFn(i);
      const col = livingRow ? obs.goldBright : obs.cyan;
      if (lit) {
        drawGlowOrb(ctx, cx, y, r, col, { glowScale: 2.0 });
      } else {
        ctx.beginPath();
        ctx.arc(cx, y, r, 0, Math.PI * 2);
        ctx.fillStyle = obs.dark ? 'rgba(128,152,206,0.12)' : 'rgba(125,125,140,0.18)';
        ctx.fill();
      }
      ctx.fillStyle = lit ? (obs.dark ? '#05060b' : '#ffffff') : obs.textFaint;
      ctx.font = '700 11px "SF Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labels[i], cx, y);
      ctx.textBaseline = 'alphabetic';
    }
  }

  function draw() {
    t += 1;
    const obs = obsColors();
    drawObservatoryBackdrop(ctx, W, H, { stars: false });
    const passLen = 150;
    const phase = (t % passLen) / passLen;
    const dark = phase > 0.86;
    lampRow(70, 'One pass · resets after four stages', (i) => !dark && phase > (i + 1) * 0.16, false);
    ctx.fillStyle = obs.cyan;
    ctx.fillRect(30, 92, dark ? 0 : Math.min(phase / 0.86, 1) * (4 * 86), 3);

    lampRow(170, 'Continuous schedule · four active stages', () => true, true);
  }

  runWhenVisible(canvas, draw);
})();

// =========================================================================
// FIGURE 2: Witness Fixed Point Cobweb
// =========================================================================
(() => {
  const canvas = document.getElementById('canvas-witness');
  if (!canvas) return;
  const W = 680;
  const H = 310;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const retain = document.getElementById('trace-retain');
  const delay = document.getElementById('trace-delay');
  function showTrace() {
    const ratio = Number(retain.value), gap = Number(delay.value);
    const fraction = ratio ** gap;
    document.getElementById('trace-retain-val').textContent = ratio.toFixed(2);
    document.getElementById('trace-delay-val').textContent = String(gap);
    document.getElementById('trace-meter').value = fraction;
    const percent = fraction > 0 && fraction < 0.0001 ? '<0.01' : (100 * fraction).toFixed(2);
    document.getElementById('trace-out').textContent = `${percent}% of the initial trace remains.`;
  }
  retain.addEventListener('input', showTrace);
  delay.addEventListener('input', showTrace);
  showTrace();

  const PSW = 0.62;
  const f = (x) => PSW + 0.45 * (x - PSW) + 0.08 * Math.sin(3 * (x - PSW));
  let psi = 0.08;
  let steps = [psi];
  let t = 0;

  let paused = false;
  const pause = document.getElementById('witness-pause');
  const readout = document.getElementById('witness-value');
  const px0 = 210;
  const py0 = 24;
  const S = 246;
  const X = (v) => px0 + v * S;
  const Y = (v) => py0 + S - v * S;

  function draw() {
    if (!paused) t += 1;
    if (!paused && t % 20 === 0 && steps.length < 36) {
      steps.push(f(steps[steps.length - 1]));
    }
    const obs = obsColors();
    drawObservatoryBackdrop(ctx, W, H, { cx: px0 + S / 2, cy: py0 + S / 2, stars: false });

    drawGlassPanel(ctx, px0, py0, S, S, { radius: 8 });
    ctx.strokeStyle = obs.grid;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(X(0), Y(0));
    ctx.lineTo(X(1), Y(1));
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = obs.cyan;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const x = i / 100;
      if (i === 0) ctx.moveTo(X(x), Y(f(x))); else ctx.lineTo(X(x), Y(f(x)));
    }
    ctx.stroke();

    drawGlowOrb(ctx, X(PSW), Y(PSW), 6.0, obs.violet, { glowScale: 2.5 });
    ctx.fillStyle = obs.violet;
    ctx.font = 'italic 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('Ψ_W', X(PSW) + 10, Y(PSW) - 6);

    ctx.strokeStyle = obs.gold;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(X(steps[0]), Y(0));
    for (let i = 0; i < steps.length - 1; i++) {
      const x = steps[i];
      const y = steps[i + 1];
      ctx.lineTo(X(x), Y(y));
      ctx.lineTo(X(y), Y(y));
    }
    ctx.stroke();

    const cur = steps[steps.length - 1];
    drawGlowOrb(ctx, X(cur), Y(cur), 5.0, obs.goldBright, { glowScale: 2.4 });

    ctx.fillStyle = obs.textFaint;
    ctx.font = 'italic 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('self-model state Ψ', px0 + S / 2, py0 + S + 22);
    ctx.save();
    ctx.translate(px0 - 16, py0 + S / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Settle(Project(Ψ))', 0, 0);
    ctx.restore();

    const settled = Math.abs(cur - PSW) < 0.01;
    const value = `Step ${steps.length - 1} · state ${cur.toFixed(4)} · distance ${Math.abs(cur - PSW).toFixed(4)}`;
    if (readout.textContent !== value) readout.textContent = value;
    ctx.textAlign = 'left';
    ctx.fillStyle = obs.textSoft;
    ctx.font = 'italic 12px Georgia, serif';
    ctx.fillText(settled ? 'Settled into fixed point Ψ_W' : 'Contractive settling…', 20, 145);
  }

  function restart(x0) {
    psi = x0;
    steps = [psi];
    t = 0;
    draw();
  }

  pause.addEventListener('click', () => {
    paused = !paused;
    pause.textContent = paused ? 'Resume' : 'Pause';
  });
  document.getElementById('witness-step').addEventListener('click', () => {
    paused = true;
    pause.textContent = 'Resume';
    if (steps.length < 36) steps.push(f(steps[steps.length - 1]));
    draw();
  });
  document.getElementById('witness-perturb')?.addEventListener('click', () => {
    restart(psi > 0.5 ? 0.06 : 0.92);
  });
  document.getElementById('witness-reset')?.addEventListener('click', () => restart(0.08));

  draw();
  runWhenVisible(canvas, draw);
})();

// =========================================================================
// Hydrate Interactive 4-Tier Organ Flow (lean_foundation.json) + Wave 4-6 Ledger
// =========================================================================
(async () => {
  const root = (typeof window !== 'undefined' && window.__COH_ROOT__) || '.';
  const [leanRes, lmaRes] = await Promise.all([
    fetch(`${root}/data/lean_foundation.json`).catch(() => null),
    fetch(`${root}/data/living_mind_alpha.json`).catch(() => null),
  ]);

  const lean = leanRes?.ok ? await leanRes.json().catch(() => null) : null;
  const lma = lmaRes?.ok ? await lmaRes.json().catch(() => null) : null;
  const lmaD411 = lma?.d411 || {};
  const d411V3Note = lmaD411.v3_note || 'v3 (seeds 621–640) is retained as FALSIFIED history: its monolithic TEMPORAL-1 gate failed on a single seed (initial 19/20; trained 18/20; seed 627 at init, seeds 622 & 626 trained). The secondary Δ=32 S34 probe was non-significant and is not the falsification basis.';
  const escHtml = (s) => String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

  if (lean) {
    const organs = lean.organs || [];
    const claims = lean.claims || [];
    const capPaths = lean.capability_paths || [];
    const boundaries = lean.thesis_boundaries || [];

    const svgEl = document.getElementById('organ-flow-svg');
    const tiersEl = document.getElementById('lm-organs-tiers');
    const detailEl = document.getElementById('lm-organ-detail');
    const pathSel = document.getElementById('lm-path-filter');
    const btnLiving = document.getElementById('organ-mode-living');
    const btnFrozen = document.getElementById('organ-mode-frozen');
    const readoutEl = document.getElementById('organ-flow-readout');

    if (pathSel && capPaths.length) {
      for (const p of capPaths) {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = `${p.name} (${p.nodes.length} organs)`;
        pathSel.appendChild(opt);
      }
    }

    let flowMode = 'living'; // 'living' | 'frozen'
    let selectedOrganId = organs.find((o) => o.id === 'BODY')?.id || organs[0]?.id || null;

    // Build reverse dependency map (downstream consumers)
    const downstreamMap = new Map();
    for (const o of organs) downstreamMap.set(o.id, []);
    for (const o of organs) {
      for (const dep of (o.depends_on || [])) {
        if (downstreamMap.has(dep)) downstreamMap.get(dep).push(o.id);
      }
    }

    function organStatusDot(org) {
      const cl = claims.find((c) => c.id === org.claim_id);
      if (cl?.status === 'proven' || /one-clean-positive|formal-core-closed/i.test(org.state)) {
        return 'positive';
      }
      return 'open';
    }

    function esc(s) {
      return String(s ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
    }

    // Group organs into the 4 tiers cleanly
    function groupByTiers() {
      const buckets = TIER_DEFS.map((t) => ({ ...t, items: [] }));
      for (const org of organs) {
        const meta = ORGAN_META[org.id] || { tier: 3, title: org.id, summary: '', clock: '' };
        const tIdx = Math.max(0, Math.min(3, meta.tier));
        buckets[tIdx].items.push(org);
      }
      return buckets;
    }

    function renderSvgFlow(buckets, allowedSet) {
      if (!svgEl) return;
      const obs = obsColors();
      const W = 880;
      const H = 252;
      svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const tierY = [38, 96, 156, 216];
      const posMap = new Map();

      buckets.forEach((b, ti) => {
        const n = Math.max(1, b.items.length);
        const padX = 96;
        const spanW = W - padX * 2;
        b.items.forEach((org, idx) => {
          const x = n === 1 ? W / 2 : padX + (idx / (n - 1)) * spanW;
          posMap.set(org.id, { x: Math.round(x), y: tierY[ti] });
        });
      });

      const isFrozen = flowMode === 'frozen';
      const parts = [];

      parts.push(`
        <defs>
          <radialGradient id="organ-obs-bg" cx="50%" cy="45%" r="72%">
            <stop offset="0%" stop-color="${obs.dark ? '#0f1730' : '#ffffff'}" />
            <stop offset="100%" stop-color="${obs.dark ? '#05060b' : '#f3ede0'}" />
          </radialGradient>
          <linearGradient id="organ-live-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="${obs.cyan}" />
            <stop offset="100%" stop-color="${obs.gold}" />
          </linearGradient>
          <filter id="organ-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect x="0" y="0" width="${W}" height="${H}" rx="12" fill="url(#organ-obs-bg)" />
      `);

      // Subtle tier lane bands & labels
      TIER_DEFS.forEach((td, ti) => {
        const y = tierY[ti];
        parts.push(
          `<line x1="22" y1="${y}" x2="858" y2="${y}" stroke="${obs.grid}" stroke-width="1" stroke-dasharray="3 4" />`,
          `<text x="14" y="${y - 14}" fill="${obs.textFaint}" font-size="9.5" font-weight="600" font-family="var(--font-mono)">T${ti + 1}</text>`
        );
      });

      // Dependency curves
      for (const org of organs) {
        const dst = posMap.get(org.id);
        if (!dst) continue;
        for (const depId of (org.depends_on || [])) {
          const src = posMap.get(depId);
          if (!src) continue;
          const pathActive = !allowedSet || (allowedSet.has(org.id) && allowedSet.has(depId));
          const touchesSelected =
            selectedOrganId && (org.id === selectedOrganId || depId === selectedOrganId);
          const isStalledEdge =
            isFrozen && (FROZEN_STALLED_ORGANS.has(org.id) || FROZEN_STALLED_ORGANS.has(depId));

          let stroke = isFrozen ? obs.textFaint : 'url(#organ-live-grad)';
          let dash = '';
          let opacity = isFrozen ? (pathActive ? 0.28 : 0.08) : (pathActive ? 0.56 : 0.10);
          let width = isFrozen ? 1.2 : 1.75;
          let filt = '';

          if (isStalledEdge) {
            stroke = obs.crimson;
            dash = 'stroke-dasharray="5 4"';
            opacity = pathActive ? 0.78 : 0.16;
            width = 1.6;
          } else if (touchesSelected) {
            stroke = isFrozen ? obs.gold : obs.goldBright;
            opacity = 0.96;
            width = 2.6;
            if (obs.dark) filt = 'filter="url(#organ-glow)"';
          } else if (!isFrozen && pathActive && allowedSet) {
            opacity = 0.82;
            width = 2.1;
            if (obs.dark) filt = 'filter="url(#organ-glow)"';
          } else if (!isFrozen && obs.dark && pathActive) {
            filt = 'filter="url(#organ-glow)"';
          }

          const dy = (dst.y - src.y) * 0.5;
          const dStr = `M ${src.x} ${src.y} C ${src.x} ${(src.y + dy).toFixed(1)} ${dst.x} ${(dst.y - dy).toFixed(1)} ${dst.x} ${dst.y}`;
          parts.push(
            `<path d="${dStr}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-opacity="${opacity}" ${dash} ${filt} />`
          );
        }
      }

      // Organ nodes in SVG
      for (const org of organs) {
        const pt = posMap.get(org.id);
        if (!pt) continue;
        const meta = ORGAN_META[org.id] || { title: org.id };
        const dotCls = organStatusDot(org);
        const isSel = org.id === selectedOrganId;
        const isStalled = isFrozen && FROZEN_STALLED_ORGANS.has(org.id);
        const inPath = !allowedSet || allowedSet.has(org.id);

        const fillCol = isStalled
          ? (obs.dark ? 'rgba(38, 14, 22, 0.88)' : '#fdf2f3')
          : isSel
            ? (obs.dark ? 'rgba(24, 34, 62, 0.96)' : obs.cyan)
            : (obs.dark ? 'rgba(12, 18, 36, 0.88)' : '#ffffff');
        const strokeCol = isStalled
          ? obs.crimson
          : isSel
            ? obs.goldBright
            : dotCls === 'positive'
              ? obs.emerald
              : dotCls === 'falsified'
                ? obs.crimson
                : obs.cyan;
        const textCol = isSel
          ? (obs.dark ? obs.goldBright : '#ffffff')
          : isStalled
            ? obs.crimson
            : obs.text;
        const nodeOp = inPath ? 1 : 0.30;
        const boxW = 94;
        const boxH = 26;
        const nodeFilter = (isSel || (!isFrozen && dotCls === 'positive')) && obs.dark ? 'filter="url(#organ-glow)"' : '';

        parts.push(
          `<g class="organ-svg-node" data-organ="${esc(org.id)}" style="cursor:pointer" opacity="${nodeOp}" ${nodeFilter}>` +
            `<rect x="${pt.x - boxW / 2}" y="${pt.y - boxH / 2}" width="${boxW}" height="${boxH}" rx="7" fill="${fillCol}" stroke="${strokeCol}" stroke-width="${isSel ? 2.2 : 1.35}" ${isStalled ? 'stroke-dasharray="4 2"' : ''} />` +
            `<text x="${pt.x}" y="${pt.y + 3.5}" text-anchor="middle" fill="${textCol}" font-size="10.5" font-weight="600" font-family="var(--font-mono)">${esc(org.id)}</text>` +
            (isStalled
              ? `<text x="${pt.x}" y="${pt.y - boxH / 2 - 4}" text-anchor="middle" fill="${obs.crimson}" font-size="8.5" font-weight="700" font-family="var(--font-mono)">TEST</text>`
              : '') +
            `<title>${esc(meta.title)} (${esc(org.id)})</title>` +
          `</g>`
        );
      }

      svgEl.innerHTML = parts.join('');
      svgEl.querySelectorAll('.organ-svg-node').forEach((g) => {
        g.addEventListener('click', () => {
          selectOrgan(g.getAttribute('data-organ'));
        });
      });
    }

    function renderDetail(organId) {
      if (!detailEl) return;
      const org = organs.find((o) => o.id === organId);
      if (!org) return;
      const meta = ORGAN_META[org.id] || {
        tier: 3,
        clock: 'Architecture',
        title: org.id,
        summary: 'Living Mind architectural organ.',
      };
      const cl = claims.find((c) => c.id === org.claim_id);
      const bnd = boundaries.find((b) => b.claim_id === org.claim_id);
      const downstream = downstreamMap.get(org.id) || [];
      const leanDecls = cl?.lean_decls || [];
      const isStalled = flowMode === 'frozen' && FROZEN_STALLED_ORGANS.has(org.id);

      const dotCls = organStatusDot(org);
      const statusLabel =
        org.id === 'TEMPORAL'
          ? 'V4 CONFIRMED (study-defined) · CANONICAL RUNG OPEN'
          : dotCls === 'falsified'
            ? 'FALSIFIED BOUNDARY'
            : dotCls === 'positive'
              ? 'POSITIVE RESULT'
              : 'FRONTIER / OPEN';
      const pillCls =
        org.id === 'TEMPORAL' ? 'preliminary' : dotCls === 'falsified' ? 'falsified' : dotCls === 'positive' ? 'proven' : 'measured';

      const leanLinksHtml = leanDecls.length
        ? `<div class="organ-detail-links">
             <span style="font-family:var(--font-mono);font-size:0.78em;color:var(--text-faint);">Lean 4 theorems:</span>
             ${leanDecls
               .map((d) => {
                 const short = d.split('.').pop();
                 return `<a class="organ-dep-btn" href="${root}/lean/02-explorer.html?node=${encodeURIComponent(d)}"><code>${esc(short)}</code> &rarr;</a>`;
               })
               .join('')}
           </div>`
        : `<div style="margin-top:8px;font-size:0.84em;color:var(--text-faint);">Lean 4 status: unformalized architectural frontier (<code>${esc(org.claim_id)}</code>).</div>`;

      const upstreamHtml = org.depends_on?.length
        ? org.depends_on
            .map((d) => `<button type="button" class="organ-dep-btn" data-jump-organ="${esc(d)}">${esc(d)} (${esc(ORGAN_META[d]?.title || d)})</button>`)
            .join('')
        : '<span style="color:var(--text-faint);">External / root input</span>';

      const downstreamHtml = downstream.length
        ? downstream
            .map((d) => `<button type="button" class="organ-dep-btn" data-jump-organ="${esc(d)}">${esc(d)}</button>`)
            .join('')
        : '<span style="color:var(--text-faint);">Terminal deployment / loop</span>';

      detailEl.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">
          <div>
            <strong style="font-size:1.06em;">${esc(meta.title)}</strong>
            <code style="margin-left:6px;">${esc(org.id)}</code>
            <span style="margin-left:8px;font-family:var(--font-mono);font-size:0.78em;color:var(--text-faint);">${esc(meta.clock)}</span>
          </div>
          <span class="status-pill ${pillCls}">${statusLabel}</span>
        </div>
        <p style="margin:8px 0 10px;color:var(--text-soft);">${esc(meta.summary)}</p>
        ${
          isStalled
            ? `<div class="flag-callout" style="margin:8px 0;padding:8px 12px;"><span class="flag-label">Frozen Mode (dK/dt = 0)</span>What happens if this role must rely on changing state alone? The map flags the comparison. Testing it requires a fixed-link control.</div>`
            : ''
        }
        <div style="font-size:0.86em;color:var(--text-soft);display:flex;flex-direction:column;gap:6px;">
          <div><strong>Claim:</strong> <code>${esc(org.claim_id)}</code> &middot; State: <code>${esc(org.state)}</code>${cl ? ` &middot; Lane: <strong>${esc(cl.lane)}</strong> (${esc(cl.priority)})` : ''}</div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;"><strong>Upstream:</strong> ${upstreamHtml}</div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;"><strong>Downstream:</strong> ${downstreamHtml}</div>
        </div>
        ${leanLinksHtml}
        ${bnd ? `<div class="flag-callout" style="margin:10px 0 0;padding:8px 12px;"><span class="flag-label">Thesis Boundary</span>${esc(bnd.boundary)}</div>` : ''}
        ${org.id === 'TEMPORAL' ? `<div class="flag-callout" style="margin:10px 0 0;padding:8px 12px;"><span class="flag-label">d411 v4 study-defined confirmation (v3 history preserved; canonical rungs open)</span>Fresh seeds 641–660 confirmed study-defined TEMPORAL-1/2/3 with Opus R2 PASS. Canonical Foundation rungs remain open and Δ=64 is untested (v4 tested through 32). ${escHtml(d411V3Note)}</div>` : ''}
      `;

      detailEl.querySelectorAll('[data-jump-organ]').forEach((btn) => {
        btn.addEventListener('click', () => selectOrgan(btn.getAttribute('data-jump-organ')));
      });
    }

    function updateReadout(allowedSet) {
      if (!readoutEl) return;
      const org = organs.find((o) => o.id === selectedOrganId);
      const meta = org ? (ORGAN_META[org.id] || { title: org.id }) : null;
      const cl = org ? claims.find((c) => c.id === org.claim_id) : null;
      const nLean = cl?.lean_decls?.length || 0;
      const modeDesc =
        flowMode === 'frozen'
          ? 'Fixed wiring · RETENTION, TEMPORAL and N2 marked for comparison'
          : 'Living Plasticity (dK/dt ≠ 0) — active equilibrium flow across 4 tiers';
      const pathCount = allowedSet ? `${allowedSet.size}/18 path organs` : '18/18 organs';
      readoutEl.textContent = `${modeDesc} · ${pathCount}` + (org ? ` · Selected: ${meta.title} (${org.id}, ${nLean} Lean theorem${nLean === 1 ? '' : 's'})` : '');
    }

    function renderAll() {
      const pId = pathSel?.value || 'all';
      const activePath = capPaths.find((p) => p.id === pId);
      const allowedSet = activePath ? new Set(activePath.nodes) : null;
      const buckets = groupByTiers();

      if (tiersEl) {
        tiersEl.innerHTML = buckets
          .map((b) => {
            const cardsHtml = b.items
              .map((org) => {
                const meta = ORGAN_META[org.id] || { title: org.id, summary: org.state, clock: '' };
                const dim = allowedSet && !allowedSet.has(org.id);
                const sel = org.id === selectedOrganId;
                const stalled = flowMode === 'frozen' && FROZEN_STALLED_ORGANS.has(org.id);
                const dotCls = organStatusDot(org);
                const clsList = [
                  'organ-node-card',
                  sel ? 'selected' : '',
                  stalled ? 'stalled' : '',
                  dim ? 'dimmed' : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                return `
                  <button type="button" class="${clsList}" data-organ="${esc(org.id)}" title="${esc(meta.title)} (${esc(org.id)}): ${esc(meta.summary)}" aria-label="${esc(meta.title)} (${esc(org.id)})">
                    <span class="organ-card-top">
                      <span class="organ-card-code">${esc(org.id)}</span>
                      <span class="organ-dot ${dotCls}" aria-hidden="true"></span>
                    </span>
                    <span class="organ-card-title">${esc(meta.title)}</span>
                    <span class="organ-card-code">${stalled ? 'FIXED-LINK TEST' : esc(meta.clock)}</span>
                  </button>
                `;
              })
              .join('');

            return `
              <div class="organ-tier-block">
                <div class="organ-tier-header">
                  <span>${esc(b.label)}</span>
                  <span>${esc(b.sub)}</span>
                </div>
                <div class="organ-tier-row">${cardsHtml}</div>
              </div>
            `;
          })
          .join('');

        tiersEl.querySelectorAll('.organ-node-card').forEach((btn) => {
          btn.addEventListener('click', () => selectOrgan(btn.getAttribute('data-organ')));
        });
      }

      renderSvgFlow(buckets, allowedSet);
      renderDetail(selectedOrganId);
      updateReadout(allowedSet);
    }

    function selectOrgan(id) {
      if (!id) return;
      selectedOrganId = id;
      renderAll();
    }

    function setFlowMode(mode) {
      flowMode = mode;
      btnLiving?.classList.toggle('primary', mode === 'living');
      btnFrozen?.classList.toggle('primary', mode === 'frozen');
      btnLiving?.setAttribute('aria-pressed', String(mode === 'living'));
      btnFrozen?.setAttribute('aria-pressed', String(mode === 'frozen'));
      renderAll();
    }

    btnLiving?.addEventListener('click', () => setFlowMode('living'));
    btnFrozen?.addEventListener('click', () => setFlowMode('frozen'));
    pathSel?.addEventListener('change', renderAll);
    if (typeof document !== 'undefined') {
      document.addEventListener('themechange', renderAll);
    }
    renderAll();
  }

  if (lma) {
    const tbody = document.getElementById('wave-ledger-tbody');
    if (tbody) {
      const es1 = lma.d404?.primary_seed_diffs?.ES1_LieAlgMatched_Sp2_vs_SO5_wit_ho_crossover;
      const d405c5 = lma.d405?.a2_iti_arms?.C5_sa_fhn_260tu_invariance;
      const d409em = lma.d409?.cell_summaries?.['E_minus/Sp2_ch2'];
      const d409q = lma.d409?.cell_summaries?.['quasigroup_24/SU2_ch4'];
      const d410w1 = lma.d410?.w1_w2_arms;
      const d410w3 = lma.d410?.w3_arms?.W3_M6_flux_fhn;
      const d411 = lma.d411 || {};
      const d411Status = String(d411.v4_status || d411.status || d411.verdict || 'CONFIRMED').toUpperCase();
      const d411v3 = String(d411.v3_status || d411.history?.v3_status || 'FALSIFIED').toUpperCase();
      const d411d4 = d411.arm_summaries?.task_a_d4?.EP_Elig?.mean;
      const d411v3Elig = d411.v3_metrics?.horizon_boundary_32_ep_elig;

      const rows = [
        [
          'd404 · Dyson Commutant',
          'PASS',
          'measured',
          `Sp(2) (ℍ) vs SO(5)/SO(4) (ℝ): 4/4 Holm PASS, mean diff = +${es1?.mean_diff?.toFixed(3) ?? '0.529'} (p = ${es1?.holm_tie_perm_p_two_sided?.toExponential(2) ?? '2.44e-4'})`,
        ],
        [
          'd405 · Autonomous Clock (WSeq)',
          'PASS',
          'measured',
          `20/20 seeds; C5_sa_fhn_260tu cross-ep D→A norm = ${d405c5?.cross_ep_D_to_A_norm?.mean ?? 0}, joint 7.5tu = ${((d405c5?.joint_exact_7_5tu?.mean ?? 0.925) * 100).toFixed(1)}%`,
        ],
        [
          'd409 · Multi-Hop Composition (L=1..8)',
          'PASS',
          'measured',
          `14/15 perfect Sp(2) seeds; E_-/Sp(2) mh_mean = ${((d409em?.mh_mean ?? 0.9781) * 100).toFixed(2)}% vs quasigroup_24 ${((d409q?.mh_mean ?? 0.044) * 100).toFixed(2)}%`,
        ],
        [
          'd410 · Working-Context Latch & Free-Roll',
          'PASS',
          'measured',
          `Active WC ${((d410w1?.W1_active_wc?.distractor_delay?.joint_acc?.mean ?? 0.8708) * 100).toFixed(2)}% vs Passive ${((d410w1?.W1_passive_carry?.distractor_delay?.joint_acc?.mean ?? 0.4833) * 100).toFixed(2)}%; M6 free-roll ≥60tu = ${((d410w3?.t4_80tu_ge_60tu_rate?.mean ?? 0.99) * 100).toFixed(0)}%`,
        ],
        [
          'd411 · Delayed Temporal Credit (LM-TEMPORAL-CREDIT)',
          `v4 ${d411Status} (study-defined)`,
          'preliminary',
          `v4 fresh seeds 641–660: study-defined TEMPORAL-1/2/3 CONFIRMED (Opus R2 PASS); same-body Δ=4 EP_Elig = ${((d411d4 ?? 0.8478) * 100).toFixed(1)}%. Canonical Foundation rungs remain open; Δ=64 untested. v3 history: ${d411v3} (secondary Δ=32 S34 EP_Elig ${((d411v3Elig ?? 0.2445) * 100).toFixed(1)}% vs NoElig 22.6% was non-significant and not the falsification basis). ${escHtml(d411V3Note)}`,
        ],
      ];

      tbody.innerHTML = rows.map(([exp, status, cls, detail]) => `
        <tr>
          <td><strong>${exp}</strong></td>
          <td><span class="status-pill ${cls}">${status}</span></td>
          <td>${detail}</td>
        </tr>
      `).join('');
    }
  }
})();

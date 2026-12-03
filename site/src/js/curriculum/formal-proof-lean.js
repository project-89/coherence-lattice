import { setupHiDPICanvas, palette, wireEquation, renderMath, getTheme } from '../common.js';

wireEquation('eq-lean-cert', {
  cert: {
    name: 'Certified(n) — Gate 2 Verification Verdict',
    pronounce: '"certified of n"',
    description: 'Every unified node in <code>project-89/Foundation</code> passes this conjunction automatically.',
  },
  tc: {
    name: 'typecheck(n) — Lean 4 Kernel Check',
    pronounce: '"type-check of n"',
    description: 'Independent small-kernel type-checker verifies every inference step from axioms to theorem signature.',
  },
  allow: {
    name: 'axiom_basis(n) ⊆ AXIOM_ALLOWLIST',
    pronounce: '"axiom basis of n is a subset of the axiom allowlist"',
    description: 'Only <code>[propext, Classical.choice, Quot.sound]</code> are permitted. Imported physics constants like $K_{\\text{BKT}} = 2/\\pi$ are explicitly flagged <code>kind: "assumed"</code>.',
  },
  nosorry: {
    name: 'sorry(n) = 0 — Zero Gaps',
    pronounce: '"sorry of n equals zero"',
    description: '<code>sorryAx</code> is strictly forbidden; even one <code>sorry</code> in a low-level lemma taints every downstream theorem.',
    link: '/lean/',
    linkLabel: 'Open full Foundation Lean 4 Explorer →',
  },
});

(async () => {
  const canvas = document.getElementById('canvas-lean-dag');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 390);
  const inspector = document.getElementById('lean-node-inspector');
  const readout = document.getElementById('lean-dag-readout');
  const taintBtn = document.getElementById('lean-taint-btn');
  const assumedBtn = document.getElementById('lean-assumed-btn');
  const resetBtn = document.getElementById('lean-reset-btn');
  const btnWrap = document.getElementById('lean-node-buttons');

  const ROOT = (typeof window !== 'undefined' && window.__COH_ROOT__) || '../..';

  let leanData = null;
  try {
    const res = await fetch(`${ROOT}/data/lean_foundation.json`);
    if (res.ok) leanData = await res.json();
  } catch (err) {
    console.warn('Could not load lean_foundation.json:', err);
  }

  if (leanData?.meta) {
    const m = leanData.meta;
    const hNodes = document.getElementById('lean-hero-nodes');
    const hMods = document.getElementById('lean-hero-modules');
    const summary = document.getElementById('lean-ledger-summary');
    if (hNodes) hNodes.textContent = m.node_count.toLocaleString();
    if (hMods) hMods.textContent = String(m.file_count);
    if (summary) {
      summary.innerHTML = `${m.node_count.toLocaleString()} canonical nodes (${m.proven.toLocaleString()} proven, ${m.assumed} assumed = <code>Foundation.Rung1.K_BKT</code>, ${m.sorry} <code>sorry</code>) across ${m.file_count} modules and ${m.edge_count} directed edges, plus +${m.frontier_overlay_count} <code>${m.frontier_branch}</code> overlay nodes.`;
    }
  }

  // Curated 11-node multi-rung subgraph hydrated directly from lean_foundation.json
  const TARGET_SPECS = [
    { decl: 'Foundation.Bessel.I1_pos', label: 'I1_pos', x: 95, y: 330, deps: [] },
    { decl: 'Foundation.Bessel.R0_deriv_pos', label: 'R0_deriv_pos', x: 255, y: 330, deps: ['Foundation.Bessel.I1_pos'] },
    { decl: 'Foundation.Rung0.PlatonicProcrustes.orthogonal_procrustes_optimal', label: 'Procrustes', x: 435, y: 330, deps: [] },
    { decl: 'Foundation.Rung0.ZeroNNFrontier.infonce_second_order_eq_mean_plus_nematic', label: 'Nematic≡InfoNCE', x: 585, y: 330, deps: ['Foundation.Rung0.PlatonicProcrustes.orthogonal_procrustes_optimal'] },

    { decl: 'Foundation.Bessel.band_edge_is_KBKT', label: 'band_edge_is_KBKT', x: 155, y: 215, deps: ['Foundation.Bessel.R0_deriv_pos'] },
    { decl: 'Foundation.Rung0.CoherenceLandscape.clrDrift_fixedPoint_iff_supercritical', label: 'CLR_supercritical', x: 345, y: 215, deps: ['Foundation.Bessel.R0_deriv_pos'] },
    { decl: 'Foundation.Rung0.kuramoto_converges_to_PLMs', label: 'Kuramoto→PLMs', x: 535, y: 215, deps: ['Foundation.Bessel.I1_pos'] },

    { decl: 'Foundation.Rung1.K_BKT', label: 'K_BKT (assumed)', x: 155, y: 115, deps: ['Foundation.Bessel.band_edge_is_KBKT'] },
    { decl: 'Foundation.Bessel.inv_R0_pow4_skeleton', label: '1/R₀⁴ skeleton', x: 360, y: 115, deps: ['Foundation.Rung1.K_BKT', 'Foundation.Rung0.CoherenceLandscape.clrDrift_fixedPoint_iff_supercritical'] },

    { decl: 'Foundation.Rung2.diamond_z_ge_four', label: 'diamond_z≥4', x: 545, y: 115, deps: ['Foundation.Rung0.kuramoto_converges_to_PLMs'] },
    { decl: 'Foundation.Rung2.CoherenceSelection.coherent_spanning_corridor_forces_z4', label: 'forces_z=4', x: 360, y: 42, deps: ['Foundation.Bessel.inv_R0_pow4_skeleton', 'Foundation.Rung2.diamond_z_ge_four'] },
  ];

  const byDecl = new Map((leanData?.nodes || []).map((n) => [n.decl, n]));
  const dagNodes = TARGET_SPECS.map((s) => {
    const live = byDecl.get(s.decl) || {};
    return {
      ...s,
      rung: live.rung ?? 0,
      kind: live.kind ?? 'proven',
      module: live.module ?? 'Foundation',
      axiom_basis: live.axiom_basis ?? ['propext', 'Classical.choice', 'Quot.sound'],
      sorry: live.sorry ?? false,
      title: live.title ?? s.decl,
    };
  });
  const dagMap = new Map(dagNodes.map((n) => [n.decl, n]));

  // Also capture live module edges from lean_foundation.json among these modules
  const modSet = new Set(dagNodes.map((n) => n.module));
  const liveModEdges = (leanData?.edges || []).filter((e) => modSet.has(e.from) && modSet.has(e.to));

  let selectedDecl = dagNodes[5].decl; // CLR_supercritical default
  let taintInjected = false;
  let assumedFilter = false;

  function getUpstream(startDecl) {
    const seen = new Set();
    const stack = [...(dagMap.get(startDecl)?.deps || [])];
    while (stack.length) {
      const d = stack.pop();
      if (seen.has(d)) continue;
      seen.add(d);
      const n = dagMap.get(d);
      if (n) stack.push(...n.deps);
    }
    return seen;
  }

  function getDownstream(startDecl) {
    const seen = new Set();
    const queue = [startDecl];
    while (queue.length) {
      const cur = queue.shift();
      for (const n of dagNodes) {
        if (n.deps.includes(cur) && !seen.has(n.decl)) {
          seen.add(n.decl);
          queue.push(n.decl);
        }
      }
    }
    return seen;
  }

  function taintedSet() {
    if (!taintInjected) return new Set();
    const root = 'Foundation.Bessel.I1_pos';
    const set = getDownstream(root);
    set.add(root);
    return set;
  }

  function updateInspector() {
    const n = dagMap.get(selectedDecl);
    if (!n) return;
    const tainted = taintedSet();
    const isTainted = tainted.has(n.decl);
    const badgeClass = isTainted ? 'falsified' : (n.kind === 'assumed' ? 'preliminary' : 'proven');
    const badgeText = isTainted ? 'TAINTED (hypothetical sorry)' : (n.kind === 'assumed' ? 'ASSUMED' : 'PROVEN');
    const up = getUpstream(n.decl);
    const down = getDownstream(n.decl);

    inspector.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
        <strong><code>${n.decl}</code></strong>
        <span class="status-pill ${badgeClass}">${badgeText}</span>
      </div>
      <p class="no-indent" style="margin:0 0 6px;">${n.title}</p>
      <div style="font-family:var(--font-mono);font-size:0.8em;color:var(--text-soft);">
        Rung: ${n.rung} &middot; Module: <code>${n.module}</code> &middot; sorry: <code>${isTainted ? 'true (simulated)' : String(n.sorry)}</code><br>
        axiom_basis: <code>[${n.axiom_basis.join(', ')}]</code><br>
        Upstream deps (${up.size}): ${up.size ? [...up].map((d) => dagMap.get(d)?.label || d).join(', ') : 'none (base lemma)'} &middot;
        Downstream unlocked (${down.size}): ${down.size ? [...down].map((d) => dagMap.get(d)?.label || d).join(', ') : 'top theorem'}
      </div>
    `;
    renderMath(inspector);

    readout.textContent = taintInjected
      ? `Simulated sorry on Bessel.I1_pos taints ${tainted.size} / ${dagNodes.length} subgraph nodes`
      : assumedFilter
      ? 'Assumed filter ON: Foundation.Rung1.K_BKT (1 explicitly assumed premise in Foundation)'
      : `Selected: ${n.label} (Rung ${n.rung}, ${n.kind}, sorry: ${n.sorry}, ${liveModEdges.length} live module edges)`;
  }

  function draw() {
    ctx.clearRect(0, 0, 680, 390);

    // Rung background bands
    const bands = [
      { y: 12, h: 138, label: 'Rung 1–2 · Criticality & 3D Selection' },
      { y: 162, h: 105, label: 'Rung 0 · Core Law & Band Edge' },
      { y: 278, h: 98, label: 'Rung 0 · Substrate Lemmas (Bessel, Procrustes)' },
    ];
    bands.forEach((b) => {
      ctx.fillStyle = palette.bgSoft;
      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 1;
      ctx.fillRect(14, b.y, 652, b.h);
      ctx.strokeRect(14, b.y, 652, b.h);
      ctx.fillStyle = palette.textFaint;
      ctx.font = '10.5px "SF Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(b.label, 22, b.y + 15);
    });

    const up = getUpstream(selectedDecl);
    const down = getDownstream(selectedDecl);
    const tainted = taintedSet();

    // Directed dependency edges (bottom -> top)
    dagNodes.forEach((n) => {
      n.deps.forEach((depDecl) => {
        const src = dagMap.get(depDecl);
        if (!src) return;
        const highlighted = (n.decl === selectedDecl && up.has(src.decl)) || (src.decl === selectedDecl && down.has(n.decl));
        const edgeTainted = tainted.has(src.decl) && tainted.has(n.decl);
        ctx.strokeStyle = edgeTainted ? palette.burgundy : highlighted ? palette.orange : palette.axis;
        ctx.lineWidth = edgeTainted || highlighted ? 2.4 : 1.2;
        ctx.beginPath();
        ctx.moveTo(src.x, src.y - 14);
        ctx.lineTo(n.x, n.y + 14);
        ctx.stroke();

        // Arrowhead pointing up to dependent
        const ang = Math.atan2((n.y + 14) - (src.y - 14), n.x - src.x);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.beginPath();
        ctx.moveTo(n.x, n.y + 14);
        ctx.lineTo(n.x - 7 * Math.cos(ang - 0.4), (n.y + 14) - 7 * Math.sin(ang - 0.4));
        ctx.lineTo(n.x - 7 * Math.cos(ang + 0.4), (n.y + 14) - 7 * Math.sin(ang + 0.4));
        ctx.closePath();
        ctx.fill();
      });
    });

    // Nodes
    dagNodes.forEach((n) => {
      const isSel = n.decl === selectedDecl;
      const isUp = up.has(n.decl);
      const isDown = down.has(n.decl);
      const isTainted = tainted.has(n.decl);
      const dim = assumedFilter && n.kind !== 'assumed';

      ctx.save();
      ctx.globalAlpha = dim ? 0.25 : 1;
      const boxW = Math.max(96, n.label.length * 7.2 + 16), boxH = 28;
      ctx.fillStyle = isTainted
        ? palette.burgundy
        : n.kind === 'assumed'
        ? palette.purple
        : isSel
        ? palette.orange
        : isUp
        ? palette.blue
        : isDown
        ? palette.green
        : palette.bg;
      ctx.strokeStyle = isSel ? palette.text : palette.axisBold;
      ctx.lineWidth = isSel ? 2.4 : 1.2;
      ctx.beginPath();
      ctx.roundRect(n.x - boxW / 2, n.y - boxH / 2, boxW, boxH, 5);
      ctx.fill();
      ctx.stroke();

      const darkFill = isTainted || n.kind === 'assumed' || isSel || isUp || isDown;
      ctx.fillStyle = darkFill ? (getTheme() === 'light' ? '#fdfaf3' : '#18160f') : palette.text;
      ctx.font = '600 11px "SF Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(n.label, n.x, n.y + 4);
      ctx.restore();
    });

    updateInspector();
  }

  // Click hit-test on canvas
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) * 680) / rect.width;
    const y = ((e.clientY - rect.top) * 390) / rect.height;
    for (const n of dagNodes) {
      const boxW = Math.max(96, n.label.length * 7.2 + 16);
      if (Math.abs(x - n.x) <= boxW / 2 && Math.abs(y - n.y) <= 16) {
        selectedDecl = n.decl;
        draw();
        break;
      }
    }
  });

  // Quick-select chip buttons for accessibility & mobile convenience
  if (btnWrap) {
    btnWrap.innerHTML = dagNodes
      .map((n) => `<button type="button" class="filter-chip" data-decl="${n.decl}">${n.label}</button>`)
      .join('');
    btnWrap.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-decl]');
      if (!b) return;
      selectedDecl = b.dataset.decl;
      btnWrap.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
      draw();
    });
  }

  taintBtn?.addEventListener('click', () => {
    taintInjected = !taintInjected;
    if (taintInjected && assumedFilter) {
      assumedFilter = false;
      assumedBtn?.classList.remove('primary');
    }
    taintBtn.classList.toggle('primary', taintInjected);
    taintBtn.textContent = taintInjected ? 'Clear simulated sorry' : 'Inject hypothetical sorry on Bessel.I1_pos';
    draw();
  });

  assumedBtn?.addEventListener('click', () => {
    assumedFilter = !assumedFilter;
    if (assumedFilter) {
      taintInjected = false;
      taintBtn?.classList.remove('primary');
      if (taintBtn) taintBtn.textContent = 'Inject hypothetical sorry on Bessel.I1_pos';
      selectedDecl = 'Foundation.Rung1.K_BKT';
    }
    assumedBtn.classList.toggle('primary', assumedFilter);
    draw();
  });

  resetBtn?.addEventListener('click', () => {
    taintInjected = false;
    assumedFilter = false;
    taintBtn?.classList.remove('primary');
    if (taintBtn) taintBtn.textContent = 'Inject hypothetical sorry on Bessel.I1_pos';
    assumedBtn?.classList.remove('primary');
    selectedDecl = dagNodes[5].decl;
    draw();
  });

  document.addEventListener('themechange', draw);
  draw();
})();

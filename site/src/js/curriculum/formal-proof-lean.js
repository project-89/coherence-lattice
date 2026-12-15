import { setupHiDPICanvas, palette, wireEquation } from '../common.js';
import { escapeHtml } from '../lean/theorems_meta.js';

wireEquation('eq-lean-cert', {
  cert: {
    name: 'Certified(n) — theorem checklist',
    pronounce: '"certified of n"',
    description: 'Here n is a theorem. These checks concern its proof. They cannot establish whether the model fits an experiment.',
  },
  tc: {
    name: 'typecheck(n) — Lean 4 kernel check',
    pronounce: '"type-check of n"',
    description: 'The kernel checks that the proof has the precise type required by the stated proposition.',
  },
  allow: {
    name: 'axiom_basis(n) ⊆ AXIOM_ALLOWLIST',
    pronounce: '"axiom basis of n is a subset of the axiom allowlist"',
    description: 'Foundation allows <code>propext</code>, <code>Classical.choice</code> and <code>Quot.sound</code>. Physical assumptions can still appear in the statement or in the interpretation of a definition.',
  },
  nosorry: {
    name: 'sorry(n) = 0 — no gaps',
    pronounce: '"sorry of n equals zero"',
    description: 'A <code>sorry</code> skips a proof obligation. Foundation rejects this shortcut, including when the proof relies on another proof that used it.',
    link: '/lean/explorer.html',
    linkLabel: 'Open the proof explorer →',
  },
});

(async () => {
  const get = id => document.getElementById(id);
  const canvas = get('canvas-lean-dag');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 390);
  const inspector = get('lean-node-inspector');
  const readout = get('lean-dag-readout');
  const edit = get('lean-taint-btn');
  const assumed = get('lean-assumed-btn');
  const reset = get('lean-reset-btn');
  const buttons = get('lean-node-buttons');
  const root = window.__COH_ROOT__ || '../..';

  // Curate examples and positions only. Every link comes from the file graph.
  const examples = [
    ['Foundation.Rung0.SpineGauge.gauge_invariance', 174, 57],
    ['Foundation.Rung0.Spine.clr_eq_clrDrift', 174, 148],
    ['Foundation.Rung0.clrDrift_eq_neg_grad_vonMisesPotential', 174, 239],
    ['Foundation.Bessel.hasDerivAt_log_I0', 174, 330],
    ['Foundation.Rung2.AlphaSkeletonAndHexagonLoop.alpha_bkt_contraction_fixed_point_and_enclosure', 508, 148],
    ['Foundation.Rung1.K_BKT', 508, 330],
  ];
  let data;
  try {
    const response = await fetch(`${root}/data/lean_foundation.json`);
    if (!response.ok) throw new Error('Registry unavailable');
    data = await response.json();
    if (!data.meta || !Array.isArray(data.nodes) || !Array.isArray(data.edges)) throw new Error('Missing registry data');
  } catch {
    canvas.hidden = true;
    inspector.textContent = 'The registry could not be loaded. The file map is unavailable.';
    return;
  }

  const m = data.meta;
  get('lean-hero-nodes').textContent = m.proven.toLocaleString();
  get('lean-hero-modules').textContent = m.file_count.toLocaleString();
  get('lean-ledger-summary').textContent = `The Foundation snapshot records ${m.proven.toLocaleString()} proven declarations, ${m.assumed} assumed declarations and ${m.sorry} proof gaps across ${m.file_count} files with ${m.edge_count.toLocaleString()} import links.`;

  const byDecl = new Map(data.nodes.map(n => [n.decl, n]));
  const files = examples.flatMap(([decl, x, y]) => {
    const sample = byDecl.get(decl);
    if (!sample?.module) return [];
    const name = sample.module.split('.').pop();
    return [{ id: sample.module, name, sample, x, y }];
  });
  if (!files.length) {
    canvas.hidden = true;
    inspector.textContent = 'These examples are missing from this registry snapshot.';
    return;
  }
  const byId = new Map(files.map(f => [f.id, f]));
  const links = data.edges.filter(e => byId.has(e.from) && byId.has(e.to));
  const assumedFile = files.find(f => f.sample.kind === 'assumed');
  const bessel = files.find(f => f.name === 'Bessel');
  const affected = new Set();
  function visit(id) {
    if (affected.has(id)) return;
    affected.add(id);
    for (const e of links) if (e.to === id) visit(e.from);
  }
  if (bessel) visit(bessel.id);

  let focus = files[0];
  let editing = false;
  const halfWidth = 139;
  const halfHeight = 27;
  function inspect() {
    const n = focus.sample;
    const imports = links.filter(e => e.from === focus.id).map(e => byId.get(e.to).name);
    const users = links.filter(e => e.to === focus.id).map(e => byId.get(e.from).name);
    const list = names => names.length ? escapeHtml(names.join(', ')) : 'none shown';
    const state = n.kind === 'proven' ? 'PROVEN (Lean 4)' : n.kind === 'assumed' ? 'ASSUMED' : 'Status unavailable';
    inspector.innerHTML = `
      <strong>${escapeHtml(focus.name)}.lean</strong>
      <p>Imports on this map &middot; ${list(imports)}<br>Imported here by &middot; ${list(users)}</p>
      <p>One declaration in this file &middot; <strong>${state}</strong><br>
      <a href="${root}/lean/explorer.html?node=${encodeURIComponent(n.decl)}"><code>${escapeHtml(n.decl)}</code> →</a></p>
      <details><summary>Registry details for this declaration</summary>
      <p>Module &middot; <code>${escapeHtml(n.module)}</code><br>Rung &middot; ${escapeHtml(n.rung)}<br>
      Axioms &middot; <code>${escapeHtml(n.axiom_basis?.join(', ') ?? 'unavailable')}</code><br>
      Proof gap (<code>sorry</code>) &middot; ${escapeHtml(n.sorry ?? 'unavailable')}</p></details>`;
    readout.textContent = editing
      ? `An edit to Bessel puts ${affected.size} files in view for a recheck, including Bessel itself. `
      : `Showing ${files.length} files and ${links.length} direct imports. `;
    edit.setAttribute('aria-pressed', String(editing));
    assumed.setAttribute('aria-pressed', String(focus === assumedFile));
    for (const button of buttons.children) {
      const active = button.dataset.decl === focus.sample.decl;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    }
  }

  function draw() {
    ctx.clearRect(0, 0, 680, 390);
    for (const {from, to} of links) {
      const a = byId.get(from), b = byId.get(to);
      const y0 = a.y + halfHeight, y1 = b.y - halfHeight;
      const highlight = editing ? affected.has(to) : focus === a || focus === b;
      ctx.strokeStyle = highlight ? palette.brass : palette.axis;
      ctx.lineWidth = highlight ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(a.x, y0);
      const mid = (y0 + y1) / 2;
      ctx.bezierCurveTo(a.x, mid, b.x, mid, b.x, y1);
      ctx.stroke();
      ctx.fillStyle = ctx.strokeStyle;
      ctx.beginPath();
      ctx.moveTo(b.x, y1);
      ctx.lineTo(b.x - 7, y1 - 12);
      ctx.lineTo(b.x + 7, y1 - 12);
      ctx.fill();
    }
    for (const f of files) {
      const changed = editing && affected.has(f.id);
      const selected = f === focus;
      ctx.fillStyle = changed ? palette.brass : selected ? palette.accent : palette.bgSoft;
      ctx.strokeStyle = selected ? palette.text : palette.axis;
      ctx.lineWidth = selected ? 3 : 1.5;
      ctx.beginPath();
      ctx.roundRect(f.x - halfWidth, f.y - halfHeight, halfWidth * 2, halfHeight * 2, halfHeight);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = changed || selected ? palette.bg : palette.text;
      ctx.font = '550 23px "Inter Variable", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f.name.length > 18 ? f.name.slice(0, 13) + '…' : f.name, f.x, f.y);
    }
    inspect();
  }
  function select(file) {
    focus = file;
    draw();
  }

  canvas.addEventListener('click', e => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) * 680) / rect.width;
    const y = ((e.clientY - rect.top) * 390) / rect.height;
    const f = files.find(f => Math.abs(x - f.x) <= halfWidth && Math.abs(y - f.y) <= halfHeight);
    if (f) select(f);
  });
  for (const f of files) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.decl = f.sample.decl;
    button.className = 'filter-chip';
    button.textContent = f.name;
    button.style.overflowWrap = 'anywhere';
    button.addEventListener('click', () => select(f));
    buttons.append(button);
  }
  edit.disabled = !bessel;
  assumed.disabled = !assumedFile;
  reset.disabled = false;
  edit.addEventListener('click', () => {
    editing = !editing;
    select(editing ? bessel : files[0]);
  });
  assumed.addEventListener('click', () => {
    editing = false;
    select(focus === assumedFile ? files[0] : assumedFile);
  });
  reset.addEventListener('click', () => {
    editing = false;
    select(files[0]);
  });
  document.addEventListener('themechange', draw);
  draw();
})();

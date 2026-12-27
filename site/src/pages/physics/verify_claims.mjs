// Consistency guard for parent Paper 07/07D physics claims against current receipts.
// Run: node site/src/pages/physics/verify_claims.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const read = (rel) => fs.readFileSync(path.join(siteRoot, rel), 'utf8');
const errors = [];
const ok = (cond, msg) => { if (!cond) errors.push(msg); };

const pages = [
  'src/pages/physics/index.html',
  'src/pages/physics/standard-model/index.html',
  'src/pages/physics/falsification/index.html',
  'src/pages/physics/cosmology/index.html',
  'src/pages/physics/gravity/index.html',
  'src/pages/physics/alpha/index.html',
];
const alphaSectionDir = path.join(siteRoot, 'src/pages/physics/alpha/sections');
const alphaSections = fs.readdirSync(alphaSectionDir).filter((f) => f.endsWith('.html')).sort()
  .map((f) => `src/pages/physics/alpha/sections/${f}`);

const paperJson = [
  'content/papers/07-coherence-lattice-physics-cosmology.json',
  'content/papers/07a-living-5d-gauge-flavor-slabs.json',
];
const editionJson = [
  'content/editions/coherence-lattice-physics-cosmology/edition.json',
  'content/editions/living-5d-gauge-flavor-slabs/edition.json',
  'content/editions/07b-living-4d-simplicial-gravity/edition.json',
  'content/editions/07c-living-vacuum-cosmology-axion-leptogenesis/edition.json',
  'content/editions/07d-living-gauge-unification-closure/edition.json',
];
const allTargets = [...pages, ...alphaSections, 'src/js/equations.js', 'src/pages/index.html', ...paperJson, ...editionJson];

// JSON files must parse.
for (const rel of [...paperJson, ...editionJson]) {
  try { JSON.parse(read(rel)); } catch (e) { errors.push(`${rel}: invalid JSON: ${e.message}`); }
}

// Current 07D closure (S3b baseline plus EXP-LP-087-091 S3c/S3d closure) must be present.
const closureTokens = ['1.112', '0.164', '0.151', '137.036', '136.47', '1.29', 'EXP-LP-087'];
for (const rel of allTargets) {
  const text = read(rel);
  for (const tok of closureTokens) ok(text.includes(tok), `${rel}: missing current 07D closure token ${tok}`);
  ok(/Pure4D[^.]{0,160}(?:hits a QCD Landau pole|hits a Landau pole)/i.test(text) && /drifts through/i.test(text),
    `${rel}: Pure4D Landau/drift qualification missing`);
}

// 10.83% must be scoped (UV-inclusive/TI vs 1L, local 10.54%, worst tested 12.38%).
for (const rel of allTargets) {
  const text = read(rel);
  if (!text.includes('10.83%')) continue;
  ok(text.includes('10.54'), `${rel}: 10.83% missing 10.54% local scope`);
  ok(text.includes('12.33') && text.includes('12.38'), `${rel}: 10.83% missing 12.33 TI/12.38 1L scope`);
  ok(text.includes('TI') || text.includes('provenance'), `${rel}: 10.83% missing TI/provenance qualifier`);
}

// Stale or misattributed claims must not reappear.
for (const rel of allTargets) {
  const text = read(rel);
  ok(!/Pure4D\s+(?:\([^)]*\)\s+)?peels/i.test(text), `${rel}: stale unqualified Pure4D peel wording`);
  ok(!/peels to a (?:QCD )?Landau/i.test(text), `${rel}: stale 'peels to Landau' wording`);
  ok(!/\b9\.53\b/.test(text), `${rel}: stale alt-S4 rounding (use 9.5277)`);
  ok(!/(?<!\d)2\.38\s*(?:\\times|×)\s*10\^\{?-11\}?|(?<!\d)2\.38e-11/i.test(text),
    `${rel}: stale FIMP lambda_HS value (use 7.51e-12)`);
  ok(!/scale-independent Pareto invariant[^.]*71\.198/i.test(text), `${rel}: still claims scale-independent 71.198 invariant`);
}

// Alt-S4 EWPO correction (not the C2 values).
for (const rel of ['src/pages/physics/standard-model/index.html', 'src/pages/physics/falsification/index.html',
  'src/pages/physics/index.html', 'content/papers/07-coherence-lattice-physics-cosmology.json',
  'content/editions/07d-living-gauge-unification-closure/edition.json']) {
  const text = read(rel);
  ok(text.includes('9.5277'), `${rel}: missing alt-S4 f_H=9.5277`);
  ok(text.includes('0.0518'), `${rel}: missing alt-S4 |dg_bL|=0.0518%`);
  ok(text.includes('0.0061'), `${rel}: missing alt-S4 T~0.0061`);
  ok(text.includes('0.062') && text.includes('0.0073'), `${rel}: missing C2 T=0.0073/dg=0.062% attribution`);
}

// Cosmology specifics.
{
  const text = read('src/pages/physics/cosmology/index.html');
  ok(text.includes('5.3\\times 10^{11}'), 'cosmology: missing current N_eff ~5.3e11');
  ok(text.includes('\\ln 10^5=11.513') && text.includes('1.106'), 'cosmology: missing factor-2 N_eff provenance');
  ok(text.includes('7.51\\times 10^{-12}'), 'cosmology: missing FIMP lambda_HS=7.51e-12');
  ok(text.includes('1.96') && text.includes('2.02') && text.includes('historic Witness-B'), 'cosmology: missing S_dS current/historic qualification');
  const eq = read('src/js/equations.js');
  ok(eq.includes('7.51') && eq.includes('10^{-12}'), 'equations: missing FIMP lambda_HS=7.51e-12');
  ok(eq.includes('kL=34.901') && eq.includes('36.33'), 'equations: missing kL-dependent T_RS*Delta_IR qualification');
  ok(eq.includes('1.96') && eq.includes('2.02'), 'equations: missing current S_dS range');
}

// Gravity specifics.
{
  const text = read('src/pages/physics/gravity/index.html');
  ok(/tripartite conservation[^.]*1\.78\\times 10\^\{-15\}[^.]*1\.34\\times 10\^\{-13\}/.test(text),
    'gravity: tripartite values missing/misattributed');
  ok(/Hayden&ndash;Preskill conservation[^.]*5\.55\\times 10\^\{-15\}/.test(text),
    'gravity: Hayden-Preskill 5.55e-15 attribution missing');
  ok(text.includes('3/16') && /2\/8[\s$]*living/.test(text) && text.includes('no long high-statistics quenched baseline'),
    'gravity: living-CDT geometry/no-baseline caveat missing');
  ok(text.includes('frac_exceed_obs=0.682') && text.includes('p_local=0.684') && text.includes('0.684'),
    'gravity: Kerr-Planck endpoint clarification missing');
}

// Falsification-specific Kerr-Planck clarification.
{
  const text = read('src/pages/physics/falsification/index.html');
  ok(text.includes('frac_exceed_obs=0.682') && text.includes('p_local=0.684') && text.includes('0.486') && text.includes('0.752'),
    'falsification: Kerr-Planck 1-log/2-log endpoint clarification missing');
}

// Standard-model proton lifetime initial/upgraded note.
{
  const text = read('src/pages/physics/standard-model/index.html');
  ok(text.includes('3.79') && text.includes('9.82') && text.includes('7.32') && text.includes('initial (074)'),
    'standard-model: proton lifetime initial/upgraded note missing');
  ok(text.includes('71.198') && text.includes('36.33') && text.includes('kL=34.901'),
    'standard-model: T_RS*Delta_IR archived/current qualification missing');
}

// Homepage: FoldCore measured pill removed/qualified; physics row carries closure.
{
  const text = read('src/pages/index.html');
  const row = text.match(/<tr>[\s\S]*?id="row-foldcore"[\s\S]*?<\/tr>/)?.[0] || '';
  ok(row && !row.includes('MEASURED (Audited)') && /PRELIMINARY/.test(row), 'homepage: FoldCore measured pill not removed/qualified');
  ok(text.includes('1.112') && text.includes('0.164') && text.includes('137.036'), 'homepage: physics row missing current closure');
}

// Living-CDT caveat in feeds/editions.
for (const rel of ['content/papers/07-coherence-lattice-physics-cosmology.json',
  'content/papers/07a-living-5d-gauge-flavor-slabs.json',
  'content/editions/coherence-lattice-physics-cosmology/edition.json',
  'content/editions/living-5d-gauge-flavor-slabs/edition.json',
  'content/editions/07b-living-4d-simplicial-gravity/edition.json']) {
  const text = read(rel);
  ok(text.includes('3/16') && /2\/8[\s$]*living/.test(text) && text.includes('no long high-statistics quenched baseline'),
    `${rel}: living-CDT 3/16 (2/8) / no-baseline caveat missing`);
}

// Archived Paper 07 PDF notice/version and Foundation cross-link.
{
  const ed = JSON.parse(read('content/editions/coherence-lattice-physics-cosmology/edition.json'));
  const notice = ed.editorial.notices.find((n) => /Archived 175-page PDF/.test(n.heading));
  ok(notice, '07 edition: archived PDF notice missing');
  if (notice) {
    const b = notice.body;
    for (const tok of ['v1.7 (R10-R2)', '5.99–9.25', '14-event', '9.5277', '0.0518', '0.0061', 'Foundation/issues/5']) {
      ok(b.includes(tok), `07 edition archived PDF notice missing ${tok}`);
    }
  }
}

if (errors.length) {
  console.error(`Physics claims guard failed (${errors.length}):`);
  for (const e of errors) console.error(` - ${e}`);
  process.exit(1);
}
console.log(`Physics claims guard OK (${allTargets.length} owned targets).`);

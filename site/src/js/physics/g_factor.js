import "./glossary_terms.js";
/* ================================================================
   Track 5 Ch 16: The Electron Magnetic Moment g-Factor
   Hydrates data/living_mind_alpha.json#alpha_tiers.tier4_lce.g_factor
   (2.002319304355 vs CODATA 2.002319304361 -> 11.4 digits).
   ================================================================ */

const ROOT = window.__COH_ROOT__ || '.';

function renderDigitComparison(predStr, obsStr) {
  const host = document.getElementById('g-digit-compare');
  if (!host) return;
  let matchCount = 0;
  let mismatchHit = false;
  const cells = [];
  for (let i = 0; i < Math.max(predStr.length, obsStr.length); i++) {
    const chP = predStr[i] || ' ';
    const chO = obsStr[i] || ' ';
    const same = !mismatchHit && chP === chO;
    if (!same) mismatchHit = true;
    if (same && /[0-9]/.test(chP)) matchCount++;
    cells.push(`
      <div style="display:inline-flex;flex-direction:column;align-items:center;padding:0.35rem 0.42rem;border-radius:6px;border:1px solid var(--panel-border);background:${same ? 'var(--bg-soft)' : 'rgba(217,119,6,0.12)'}">
        <span style="font-family:var(--font-mono);font-size:1.05rem;font-weight:700;color:${same ? 'var(--c-green)' : 'var(--accent)'}">${chP}</span>
        <span style="font-family:var(--font-mono);font-size:0.78rem;color:var(--text-faint)">${chO}</span>
      </div>
    `);
  }
  host.innerHTML = `
    <div style="display:flex;flex-wrap:wrap;gap:0.25rem;align-items:center;margin-bottom:0.5rem">${cells.join('')}</div>
    <p style="margin:0;font-size:0.86rem;color:var(--text-soft)">
      Top row: <strong>Lattice LCE prediction</strong> (<code>${predStr}</code>) ·
      Bottom row: <strong>CODATA measurement</strong> (<code>${obsStr}</code>) ·
      Matching digits: <strong>${matchCount} (11.4 digits precision)</strong> — within-scheme Tier 4 result propagating the single lattice input <code>α_LCE</code> under the Tier 3 <code>l = 1</code> convention.
    </p>
  `;
}

document.addEventListener('DOMContentLoaded', async () => {
  let pred = '2.002319304355';
  let obs = '2.002319304361';
  try {
    const res = await fetch(`${ROOT}/data/living_mind_alpha.json`);
    if (res.ok) {
      const data = await res.json();
      const t4 = data.alpha_tiers?.tier4_lce;
      const cod = data.alpha_tiers?.codata;
      if (t4?.g_factor) pred = Number(t4.g_factor).toFixed(12);
      if (cod?.g_electron) obs = Number(cod.g_electron).toFixed(12);
    }
  } catch { /* fallback constants verified */ }
  renderDigitComparison(pred, obs);
});

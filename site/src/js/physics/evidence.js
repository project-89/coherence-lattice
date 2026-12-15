// Read the archived chapter values on a common axis. These controls only compare,
// filter or add the reported values. They never fit a curve or re-run a search.
const panel = document.querySelector('[data-evidence]');
if (panel) {
  const control = panel.querySelector('input');
  const output = panel.querySelector('output');
  const chart = panel.querySelector('[data-chart]');
  const result = panel.querySelector('[role="status"]');
  const ns = 'http://www.w3.org/2000/svg';
  function mark(svg, tag, attrs) {
    const shape = document.createElementNS(ns, tag);
    for (const [name, value] of Object.entries(attrs)) shape.setAttribute(name, value);
    svg.append(shape);
  }
  // Numeric labels stay in the document at the reader's own font size.
  function row(label, value, [min, max], low, high, reference, accent = true) {
    const text = document.createElement('div');
    text.style.cssText = 'display:flex;gap:0.3rem 1rem;flex-wrap:wrap;justify-content:space-between;line-height:1.35';
    const number = document.createElement('strong');
    number.textContent = value;
    text.append(label, number);
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 100 18');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'display:block;width:100%;height:18px;margin:4px 0 1rem;fill:currentColor';
    const x = v => 1 + 98 * (v - min) / (max - min);
    mark(svg, 'rect', {x:1, y:6, width:98, height:6, opacity:0.13});
    const point = low === high;
    mark(svg, 'rect', {
      x:point ? x(low)-0.35 : x(low), y:5, width:point ? 0.7 : x(high)-x(low), height:8,
      opacity:accent ? 0.9 : 0.35, fill:accent ? 'var(--teal, #218979)' : 'currentColor',
    });
    mark(svg, 'rect', {x:x(reference)-0.28, y:0, width:0.56, height:18});
    chart.append(text, svg);
  }
  function update() {
    chart.replaceChildren();
    const n = Number(control.value);
    switch (panel.dataset.evidence) {
      case 'gravity': {
        const fits = [
          ['Original field', 2.012, 0.112], ['Shuffled vertices', 1.938, 0.059],
          ['White noise', 1.817, 0.020], ['No frame transport', -0.011, null],
        ];
        for (const [name, slope, error] of fits.slice(0, control.checked ? 4 : 1)) {
          const label = error === null ? String(slope) : slope.toFixed(3) + ' ± ' + error.toFixed(3);
          row(name, label, [-0.2, 2.3], slope - (error ?? 0), slope + (error ?? 0), 2);
        }
        result.textContent = control.checked
          ? 'Shuffling preserves a steep fall. Even noise produces a steep slope. The fits differ, but a steep fall alone cannot identify the signal.'
          : 'The first estimate sits close to two. What should happen when we destroy the original spatial arrangement?';
        break;
      }
      case 'standard-model': {
        output.value = String(n);
        const candidates = [[7,5,1], [7,4,9], [6,4,12]];
        let count = 0;
        for (const [triplets, octets, singlets] of candidates) {
          const keep = singlets <= n;
          if (keep) count++;
          row(triplets + ' triplets · ' + octets + ' octets', singlets + (singlets === 1 ? ' singlet' : ' singlets') + (keep ? ' · kept' : ' · above cap'), [0,12], 0, singlets, n, keep);
        }
        result.textContent = count === 1 ? 'Only the first candidate passes. How high could you move the cap before that changes?' : count + ' of the three candidates pass this cap. All three already have three families.';
        break;
      }
      case 'cosmology': {
        output.value = n.toFixed(2) + ' TeV';
        const floor = 30.22;
        const ceiling = 19.96;
        const old = n >= 3.45 && n <= ceiling;
        row('Earlier mass window', '3.45–19.96 TeV', [0,40], 3.45, ceiling, n, old);
        row('Revised lower bound', 'At least 30.22 TeV', [0,40], floor, 40, n, n >= floor);
        result.textContent = old ? 'Inside the earlier window. Raise the mass to reach the revised floor.'
          : n < 3.45 ? 'Below both intervals. Try a mass of 10 TeV.'
          : n < floor ? 'Between the old ceiling and the new floor. The gap is ' + (floor - ceiling).toFixed(2) + ' TeV.'
          : 'At or above the revised floor, but beyond the mass range where this calculation stays reliable.';
        break;
      }
      case 'falsification': {
        output.value = ['16 · C2 flat','17 · NH-1a flat','18 · NH-2 warped'][n - 16];
        const scale = [0,45];
        row('Flavor alone', n + ' vs 22', scale, 0, n, 22);
        row('Standalone · option A', (n+19) + '–' + (n+22) + ' vs 34', scale, n+19, n+22, 34);
        row('Combined list', (n+21) + '–' + (n+26) + ' vs 34', scale, n+21, n+26, 34);
        result.textContent = 'Flavor saves ' + (22 - n) + ' inputs. Even the smallest standalone total needs ' + (n + 19 - 34) + ' more than the wider reference model.';
      }
    }
  }
  control.addEventListener('input', update);
  update();
}

// Use only measured Coherence Capital runs. The spectral sweep covers
// additional widths, but it cannot fill gaps in this experiment.
(() => {
  'use strict';
  const section = document.getElementById('scaling');
  const figure = section.querySelector('figure');
  const plot = section.querySelector('#growth-plot');
  const svg = plot.querySelector('svg');
  const target = section.querySelector('#growth-target');
  const modes = [...section.querySelectorAll('[data-growth]')];
  const prev = section.querySelector('#growth-prev');
  const next = section.querySelector('#growth-next');
  const value = section.querySelector('#growth-value');
  const finding = section.querySelector('#growth-finding');
  const findings = {
    gpt2_wte: {
      text: finding.textContent,
      width: 'The first doubling, from 64 to 128 dimensions, added 360 correct matches. The last doubling added 55. Even as the gains slowed, extra room still helped.'
    },
    openai_3_large: {
      text: 'We combined word positions into a point for each sentence. With one million tokens of text, 365 of the 600 sentences found their OpenAI match first. With 300 million, 518 did.',
      width: 'The sentences stayed the same. In 64 dimensions, 183 of 600 found their OpenAI match first. In 512 dimensions, 554 did. Shared words also help in this test.'
    }
  };
  const total = { gpt2_wte: 2000, openai_3_large: 600 };
  const percent = rate => Number(rate.toFixed(2)) + '%';
  const fmt = n => n.toLocaleString('en-US');
  let runs, sample, index, mode = 'text', xs, ys;
  const textSweep = () => mode === 'text';
  const dimension = run => textSweep() ? run.millions : run.width;

  function pick(i) {
    index = Math.max(0, Math.min(i, sample.length-1));
    const point = sample[index];
    const count = total[target.value];
    const hits = Math.round(point[target.value] * count / 100);
    const rate = percent(point[target.value]);
    const x = xs[index], y = ys[index];
    const offset = Math.min(xs.at(-1)-17, Math.max(xs[0]+13,x))-x;
    const mark = svg.querySelector('.growth-mark');
    mark.setAttribute('transform', `translate(${x} ${y})`);
    mark.querySelector('g').setAttribute('transform', `translate(${offset} -30)`);
    mark.querySelector('text').textContent = rate;
    const condition = textSweep() ? point.millions+'M tokens' : point.width+' dimensions';
    value.innerHTML = `<strong>${fmt(hits)} of ${fmt(count)}</strong> matched first at ${condition}.`;
    plot.setAttribute('aria-valuenow',String(index+1));
    plot.setAttribute('aria-valuetext',condition+', '+rate+' correct first choices');
    prev.disabled = index === 0;
    next.disabled = index === sample.length-1;
  }

  function plotCurve() {
    figure.classList.toggle('growth-width', !textSweep());
    finding.textContent = findings[target.value][mode];
    const w = Math.max(250,plot.clientWidth);
    const mobile = w < 480;
    const h = mobile ? 244 : 302;
    const left = mobile ? 40 : 58, right = w-(mobile ? 21 : 32);
    const top = 37, base = h-51;
    const min = Math.log(dimension(sample[0]));
    const span = Math.log(dimension(sample.at(-1)))-min;
    xs = sample.map(r => left + (right-left)*(Math.log(dimension(r))-min)/span);
    ys = sample.map(r => base - (base-top)*r[target.value]/100);
    const points = xs.map((x,i)=>x+','+ys[i]).join(' ');
    const label = textSweep() ? 'Text (millions of tokens)' : 'Dimensions in the map';
    const grid = [0,25,50,75,100].map(rate=>{
      const y = base-(base-top)*rate/100;
      return `<line x1="${left}" y1="${y}" x2="${right}" y2="${y}" stroke="${rate?'var(--growth-grid, #dfe7e7)':'var(--growth-axis, #afbfbe)'}"/>
        <text x="${left-8}" y="${y+4}" text-anchor="end">${rate}%</text>`;
    }).join('');
    const marks = sample.map((r,i)=>`<circle cx="${xs[i]}" cy="${ys[i]}" r="5" stroke="var(--series)" stroke-width="2.5" fill="var(--bg)"/>
      <text x="${xs[i]}" y="${base+20}">${dimension(r)}</text>`).join('');
    svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
    svg.innerHTML = `<defs><linearGradient id="growth-wash" x2="0" y2="1">
        <stop stop-color="var(--series)" stop-opacity=".13"/>
        <stop offset="1" stop-color="var(--series)" stop-opacity=".012"/>
      </linearGradient></defs>
      <g fill="var(--growth-label, #506369)" text-anchor="middle">
        ${grid}
        <polygon fill="url(#growth-wash)" points="${left},${base} ${points} ${right},${base}"/>
        <polyline points="${points}" fill="none" stroke="var(--series)" stroke-width="3" stroke-linejoin="round"/>
        ${marks}
        <text x="${(left+right)/2}" y="${h-3}">${label}</text>
        <g class="growth-mark" fill="var(--series)">
          <circle r="13" opacity=".17"/><circle r="6.25" stroke="var(--bg)" stroke-width="2"/>
          <g><rect x="-32" y="-13" width="64" height="26" rx="6"/>
            <text y="4.5" font-size="13" font-weight="600" fill="var(--bg)"></text></g>
        </g>
      </g>`;
    pick(index);
  }

  function changeSweep() {
    sample = runs.filter(r=>textSweep() ? r.width === 256 : r.millions === 300);
    index = sample.length-1;
    modes.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.growth===mode)));
    plot.setAttribute('aria-valuemin','1');
    plot.setAttribute('aria-valuemax',String(sample.length));
    section.querySelector('#growth-fixed').textContent = 'Correct first choices · ' +
      (textSweep() ? '256 dimensions throughout' : '300 million tokens throughout');
    plotCurve();
  }

  function explore(event) {
    const x = event.clientX - plot.getBoundingClientRect().left;
    const nearest = xs.reduce((best, xi, i) => Math.abs(x-xi) < Math.abs(x-xs[best]) ? i : best, 0);
    if (nearest !== index) pick(nearest);
  }

  function table() {
    const rows = runs.map(r=>`<tr><td>${r.millions}M</td><td>${r.width}</td><td>${percent(r.gpt2_wte)}</td><td>${percent(r.openai_3_large)}</td></tr>`).join('');
    section.querySelector('#growth-data').innerHTML = `<table>
      <caption>Correct first choices in each run</caption>
      <thead><tr><th scope="col">Tokens</th><th scope="col">Width</th><th scope="col">GPT-2</th><th scope="col">OpenAI</th></tr></thead>
      <tbody>${rows}</tbody></table>`;
  }

  fetch('../../data/platonic-manifold-oscillators.json').then(r=>r.json()).then(raw=>{
    runs = raw.meta.scale_labels.flatMap(label=>{
      const record = raw.by_scale[label];
      return Object.entries(record.cc_dirjw_zero_svd).map(([width,r])=>({
        millions: record.tokens/1e6, width: Number(width),
        gpt2_wte: r.gpt2_wte.top1, openai_3_large: r.openai_3_large.top1
      }));
    });
    table();
    figure.hidden = false;
    changeSweep();
    modes.forEach(button=>button.addEventListener('click',()=>{
      mode = button.dataset.growth;
      changeSweep();
    }));
    target.addEventListener('change',()=>{
      plotCurve();
    });
    prev.addEventListener('click',()=>pick(index-1));
    next.addEventListener('click',()=>pick(index+1));
    plot.addEventListener('keydown',event=>{
      const keys = { ArrowLeft:index-1, ArrowDown:index-1, ArrowRight:index+1, ArrowUp:index+1, Home:0, End:sample.length-1 };
      if (!Object.hasOwn(keys,event.key)) return;
      event.preventDefault();
      pick(keys[event.key]);
    });
    plot.addEventListener('pointerdown',event=>{
      plot.setPointerCapture(event.pointerId);
      explore(event);
    });
    plot.addEventListener('pointermove',event=>{
      if (event.pointerType==='mouse' || plot.hasPointerCapture(event.pointerId)) explore(event);
    });
    new ResizeObserver(plotCurve).observe(plot);
  }).catch(()=>{
    figure.hidden = true;
    section.querySelector('#growth-data').textContent = 'The interactive graph could not load. The results are linked below.';
  });
})();

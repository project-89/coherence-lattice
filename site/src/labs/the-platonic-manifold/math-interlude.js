// Same links and initial phases as the clock experiment, with and without
// the participation term. All values are illustrative browser calculations.
(() => {
  'use strict';
  const root = document.getElementById('oscillator-math');
  const {words,colours,turn,hz,engage,simulate,face,trace,player} = window.WordMotion;
  const sound = window.WordSound;
  const runs = [simulate([true,true]), simulate([true,true], .5)];
  const n = words.length;

  // Match the keys and roles in site/src/js/equations.js. Keep these short
  // glosses local so the standalone essay works without a module server.
  const terms = {
    Cp_scale: ['state', 'C sub p', 'Coherence Capital', 'The score for the whole map. The little p tells us how much weight to give diversity.'],
    Iphi: ['state', 'I sub phi', 'Alignment', 'How closely linked hands point together. We give stronger links more say.'],
    PR_rank: ['struct', 'P R', 'Participation ratio', 'How many independent directions the map effectively uses. Here one shared axis gives 1 and an even spread across the plane gives 2.'],
    p_exp: ['param', 'p', 'Diversity exponent', 'The left map gives diversity no weight. The right uses p = ½, so alignment is multiplied by the square root of the participation ratio.']
  };
  function symbol(key, label) {
    const [role, sound, name] = terms[key];
    return '<button type="button" data-symbol="' + key + '" class="om-' + role +
      '" aria-pressed="false" aria-controls="om-gloss" aria-label="' + sound + ', ' + name + '">' + label + '</button>';
  }
  function dial(title) {
    return `<div class="om-dial">
      <div>${title}</div>
      <svg viewBox="0 0 240 225" aria-hidden="true">
        <g transform="translate(120 80)">
          ${face(71)}
          ${colours.map((colour,i)=>`<g class="om-needle" style="color:${colour}">
            <path d="M0 0V-53" stroke="currentColor" stroke-width="3.3" stroke-linecap="round"/>
            <circle cy="-53" r="${8-i*2.1}" fill="currentColor" stroke="var(--bg)" stroke-width=".9"/>
          </g>`).join('')}
          <circle r="4" fill="var(--bg)" stroke="var(--clock-ink, #38545b)" stroke-width="2.6"/>
        </g>
        <g transform="translate(11 190)">
          <path d="M0 0H218" stroke="var(--clock-axis)"/>
          ${colours.map(colour=>`<path class="om-trace" fill="none" stroke="${colour}" stroke-width="2.8" stroke-opacity=".87"/>`).join('')}
        </g>
      </svg>
      <button class="om-sound" type="button" aria-label="Sound for ${title.toLowerCase()}" aria-pressed="false">${document.getElementById('word-sound').innerHTML}</button>
    </div>`;
  }
  const pdf = document.querySelector('link[type="application/pdf"]')?.href || '../../papers/the-platonic-manifold.pdf';
  const proof = new URL(document.querySelector('.post-footer a[href$="lean/explorer.html"]').href);
  proof.searchParams.set('node','Foundation.Rung0.ZeroNNFrontier.infonce_second_order_eq_mean_plus_nematic');

  root.innerHTML = `
    <h2>Why doesn’t the map collapse?</h2>
    <p>Keep both sentences. Place the three hands on one clock face and make a copy. On the left, the same two links pull the hands together. On the right, we also reward the map for keeping different directions open.</p>
    <figure class="om-lab" aria-label="A comparison of the same three words with and without a reward for diversity">
      <div class="om-legend">${words.map((word,i)=>`<span style="color:${colours[i]}">${word}</span>`).join('')}</div>
      <div class="om-dials">${dial('Attraction alone')}${dial('With diversity')}</div>
      <div class="om-controls">
        <button type="button" class="motion-play" id="om-play">Play</button>
        <input id="om-time" type="range" min="0" value="0" aria-label="Step through both maps">
      </div>
      <figcaption id="om-outcome" aria-live="polite"></figcaption>
    </figure>
    <p>On the left, all three peaks merge. On the right, the hands settle into a shared rhythm with a gap between them. <em>Moon</em> stays close to both neighbours, yet you can still tell <em>star</em> from <em>tide</em>.</p>
    <p>We call the score on the right <strong>Coherence Capital</strong>. It rewards agreement between neighbours and room for differences across the whole map.</p>
    <div class="om-formula" role="group" aria-label="Coherence Capital equals alignment times the participation ratio raised to p. Select a term to explore.">
      ${symbol('Cp_scale','<i>C</i><sub>p</sub>')}
      <span class="om-op">=</span>
      ${symbol('Iphi','<i>I</i><sub>φ</sub>')}
      <span class="om-op">×</span>
      <span class="om-power">${symbol('PR_rank','PR')}${symbol('p_exp','<i>p</i>')}</span>
    </div>
    <div id="om-gloss" role="status">Choose a symbol for its pronunciation and meaning.</div>
    <p>We call this motion <strong>coherence ascent</strong>. In the paper, we use relationships among pieces of words to set the strength of the links. As directions crowd together, the reward for spreading out changes too. The same idea works on a circle or in hundreds of dimensions.</p>
    <details class="om-details">
      <summary>How the three clocks turn</summary>
      <table aria-label="Values computed from the current hand positions">
        <thead><tr><th></th><th scope="col">Attraction alone</th><th scope="col">With diversity</th></tr></thead>
        <tbody>
          <tr><th scope="row">Alignment</th><td></td><td></td></tr>
          <tr><th scope="row">Effective directions</th><td></td><td></td></tr>
        </tbody>
      </table>
      <p>Both copies start at the same angles. The star–moon and moon–tide links build up together. For each link, the pull on a hand equals the link strength <i>K</i> times the sine of the angle from that hand to its neighbour. Its partner feels the opposite pull. The arrows in the first experiment show the combined effect.</p>
      <p>Alignment is the average cosine of those two gaps. The participation ratio is the reciprocal of the average <em>squared</em> cosine over all nine ordered pairs, including self-pairs. One direction gives a ratio of one. On a circle the maximum is two.</p>
      <p>In a frame turning with the common rhythm, each angle θ changes at a rate of <i>2 K I<sub>φ</sub> × ∂ log C<sub>p</sub> / ∂θ</i>. The factor sets the speed and the derivative chooses the direction. Alignment stays positive here. At <i>p</i> = 0 we recover the original pull exactly. At <i>p</i> = ½, crowding also matters. <a href="${pdf}#page=14">See the settling law in higher dimensions</a>.</p>
    </details>
    <h3 id="infonce">The connection to InfoNCE</h3>
    <p>In contrastive learning, a model learns to recognise matching examples among alternatives. A common way to score its choices is called <strong>InfoNCE</strong>. Here’s the surprise. A measure of crowding in that calculation is exactly the one that governs diversity in our oscillators.</p>
    <p>The link is algebraic. It holds for the <strong>second-order expansion of the pairwise similarity kernel</strong>, before taking logarithms. The full InfoNCE loss contains other terms. The identity helps explain why two routes can favour similar geometry without requiring them to learn identical maps.</p>
    <details class="om-details">
      <summary>Check the identity with these three hands</summary>
      <p>Take the cosine <i>s</i> between two hands. The exponential kernel in InfoNCE gives a pair the weight exp(β<i>s</i>), where β sets how strongly similarities count. Keep the first three terms of that exponential, 1 + β<i>s</i> + β²<i>s</i>²/2, and average over every ordered pair.</p>
      <p><strong>Algebraic identity · Proven in Lean 4.</strong> The average cosine is the squared length of the mean arrow. The average squared cosine is exactly 1/PR, the crowding term in the nematic Lohe oscillator model. Coherence Capital uses its reciprocal to reward diversity.</p>
      <p>If <i>m</i> is the length of the mean arrow, the whole expression reduces to 1 + β<i>m</i>² + β²/(2 PR). The two calculations agree for any β. Try the three hands from the map on the right at β = 1.</p>
      <div class="om-controls">
        <button type="button" class="motion-play" id="om-check-play">Play</button>
        <input id="om-check-time" type="range" min="0" value="0" aria-label="Step through the identity as the clocks turn">
      </div>
      <dl class="om-values">
        <div><dt>Average over all nine pairs</dt><dd></dd></div>
        <div><dt>Use the mean and spread</dt><dd></dd></div>
        <div><dt>Full exponential average</dt><dd></dd></div>
      </dl>
      <p>The third number includes higher powers. The full InfoNCE loss also takes logarithms and compares the positive example with the alternatives. The exact equality concerns only the first two rows.</p>
      <p><a href="${pdf}#page=10">Read the derivation</a> · <a href="${proof}">Explore the Lean proof</a></p>
    </details>`;

  const gloss = root.querySelector('#om-gloss');
  const symbols = root.querySelectorAll('[data-symbol]');
  for (const button of symbols) button.addEventListener('click', () => {
    const [, sound, name, explanation] = terms[button.dataset.symbol];
    for (const term of symbols) term.setAttribute('aria-pressed', String(term === button));
    gloss.innerHTML = '<strong>' + name + '</strong> (“' + sound + '”). ' + explanation;
  });

  const outcome = root.querySelector('#om-outcome');
  const hands = root.querySelectorAll('.om-needle');
  const traces = root.querySelectorAll('.om-trace');
  const numbers = root.querySelectorAll('td');
  const checks = root.querySelectorAll('dd');
  const listen = [...root.querySelectorAll('.om-sound')];
  function draw(step) {
    runs.forEach((run,side)=>{
      const {angles,alignment,spread} = run[step];
      angles.forEach((angle,i)=>{
        hands[n*side+i].setAttribute('transform',`rotate(${angle*360/turn})`);
        traces[n*side+i].setAttribute('d',trace(run,step,i,218,26,1.65));
      });
      numbers[side].textContent = alignment.toFixed(2);
      numbers[side+2].textContent = spread.toFixed(2);
    });
    const {angles} = runs[1][step];
    let polynomial = 0, exponential = 0, x = 0, y = 0, xx = 0, xy = 0, yy = 0;
    for (const a of angles) {
      const ca = Math.cos(a), sa = Math.sin(a);
      x += ca; y += sa;
      xx += ca * ca; xy += ca * sa; yy += sa * sa;
      for (const b of angles) {
        const s = Math.cos(a - b);
        polynomial += 1 + s + s * s / 2;
        exponential += Math.exp(s);
      }
    }
    // Independently compute the squared norms of the mean and second moment.
    const shortcut = 1 + ((x*x + y*y) + (xx*xx + 2*xy*xy + yy*yy)/2) / (n*n);
    [polynomial/(n*n), shortcut, exponential/(n*n)].forEach((value,i) => {
      checks[i].textContent = value.toFixed(5);
    });
    const caption = step/hz < engage ? 'Same three words. Same starting angles. Will the peaks stay apart?'
      : step/hz < 4.7 ? 'Watch the gaps close. On the right, the hands start to resist crowding.'
      : 'The peaks coincide on the left. On the right they arrive one after another.';
    if (outcome.textContent !== caption) outcome.textContent = caption;
  }
  const comparison = player({
    figure:root.querySelector('.om-lab'), buttons:root.querySelectorAll('.motion-play'),
    sliders:root.querySelectorAll('input[type=range]'), render:draw
  });
  listen.forEach((button,side)=>sound.attach(button,()=>runs[side],()=>{
    comparison.reset();
    comparison.start();
  }));
})();

(() => {
  'use strict';
  const lab = document.querySelector('.word-lab');
  const svg = lab.querySelector('#word-clocks');
  const lines = [...lab.querySelectorAll('#word-lines button')];
  const note = lab.querySelector('#word-observation');
  const sound = window.WordSound;
  const audio = lab.querySelector('#word-sound');
  const {words,colours,turn,hz,engage,simulate,face,trace,player} = window.WordMotion;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const chosen = [false,false];
  let run = simulate(chosen);
  let width, radius, length, spacing, rows, links, time = 0, interacted = false;

  function layout() {
    width = Math.max(414, lab.clientWidth);
    const small = width < 540;
    radius = small ? 33 : 41;
    spacing = radius*2 + 29;
    const cx = small ? 108 : 137;
    const plot = cx + radius + (small ? 26 : 42);
    length = width - plot - 5;
    svg.setAttribute('viewBox',`0 0 ${width} ${spacing*3}`);
    svg.innerHTML = `<defs>
      <linearGradient id="clock-fade">
        <stop stop-color="white"/><stop offset=".73" stop-color="white" stop-opacity=".94"/>
        <stop offset="1" stop-color="white" stop-opacity=".18"/>
      </linearGradient>
      <mask id="clock-past"><rect width="${length+4}" height="${spacing}" y="${-spacing/2}" x="-2" fill="url(#clock-fade)"/></mask>
    </defs>
    ${chosen.map((_,i) => `<g class="clock-link" transform="translate(${cx} ${spacing*(i+.5)+radius})">
      <path d="M0 0V29" stroke="var(--clock-link, #bbc9cd)" stroke-width="2" stroke-dasharray="2 4"/>
      <path class="live-link" d="M0 0V29" stroke="${colours[2*i]}" stroke-width="3"/>
    </g>`).join('')}
    ${words.map((word,i) => `<g class="clock-row" transform="translate(0 ${spacing*(i+.5)})" style="color:${colours[i]}">
      <text x="${cx-radius-16}" y="6.5" text-anchor="end" fill="currentColor">${word}</text>
      <g transform="translate(${cx} 0)">
        ${face(radius)}
        <path class="projection" stroke="currentColor" stroke-opacity=".57" stroke-dasharray="3 3" stroke-width="1.5"/>
        <g class="word-hand">
          <path d="M0 4V${-radius*.72}" stroke="currentColor" stroke-linecap="round" stroke-width="3"/>
          <circle cy="${-radius*.72}" r="5.8" fill="currentColor"/>
          <circle r="3.1" fill="var(--bg)" stroke="currentColor" stroke-width="2"/>
          <path class="torque" fill="none" stroke="currentColor" stroke-width="3.1" stroke-linecap="round"/>
          <path class="arrow" fill="currentColor" d="M0 0l-9 -5v10Z"/>
        </g>
        <circle class="chime" r="${radius-1}" stroke="currentColor" stroke-width="3" fill="none"/>
      </g>
      <g transform="translate(${plot} 0)">
        <path d="M0 0H${length}M0 ${-radius*.9}V${radius*.9}" fill="none" stroke="var(--clock-axis)" stroke-width="1"/>
        <g mask="url(#clock-past)">
          <path class="wave-wash" fill="currentColor" opacity=".075"/>
          <path class="word-wave" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="3"/>
        </g>
        <circle class="wave-point" r="5.8" stroke="var(--bg)" stroke-width="1.5" fill="currentColor"/>
      </g>
    </g>`).join('')}`;
    rows = [...svg.querySelectorAll('.clock-row')].map(row=>({
      hand:row.querySelector('.word-hand'), torque:row.querySelector('.torque'),
      arrow:row.querySelector('.arrow'), projection:row.querySelector('.projection'),
      wave:row.querySelector('.word-wave'), wash:row.querySelector('.wave-wash'),
      point:row.querySelector('.wave-point'), chime:row.querySelector('.chime'),
      span:plot-cx
    }));
    links = svg.querySelectorAll('.live-link');
    draw(time);
  }

  // Relative speed is visible as a signed angular pull. A clock can
  // feel two opposing pulls, so show the net change in its rotation rate.
  function drawPull(row,speed) {
    const amount = Math.abs(speed);
    const opacity = Math.min(1, Math.max(0, (amount-.03)*5));
    row.torque.setAttribute('opacity',opacity);
    row.arrow.setAttribute('opacity',opacity);
    if (!opacity) return;
    const r = radius+5, angle = Math.sign(speed) * (.32 + amount*.86);
    const x = r*Math.sin(angle), y = -r*Math.cos(angle);
    row.torque.setAttribute('d',`M0 ${-r} A${r} ${r} 0 0 ${speed>0?1:0} ${x} ${y}`);
    row.arrow.setAttribute('transform',`rotate(${angle*360/turn}) translate(0 ${-r}) scale(${Math.sign(speed)} 1)`);
  }

  function draw(frame) {
    const state = run[frame];
    rows.forEach((row,i)=>{
      const angle = state.angles[i], r = radius*.72;
      const x = r*Math.sin(angle), y = -r*Math.cos(angle);
      row.hand.setAttribute('transform',`rotate(${angle*360/turn})`);
      row.projection.setAttribute('d',`M${x} ${y}H${row.span}`);
      row.point.setAttribute('cy', y);
      drawPull(row, state.velocity[i]);
      const wave = trace(run,frame,i,length,r,width<540?1.85:2.5);
      row.wave.setAttribute('d',wave);
      row.wash.setAttribute('d',wave+` L${length} 0H0Z`);
      const sinceTop = ((angle%turn)+turn)%turn;
      row.chime.setAttribute('opacity',Math.max(0,1-sinceTop/.6)**2*.84);
    });
    links.forEach((link,i)=>link.setAttribute('opacity',chosen[i] ? (frame/hz < engage ? .28 : 1) : 0));
    const wait = frame/hz < engage;
    const locked = state.offsets.every((x,i,a)=>!chosen[i] || Math.abs(x-a[i+1])<.045);
    const caption = !chosen.some(Boolean) ? 'The hands move at the same speed, but their waves peak at different times.'
      : wait ? 'Watch the curved arrows as the link takes hold. The hand behind speeds up. The one ahead slows down.'
      : !locked ? 'The arrows show the pull on each hand. As the peaks line up, the pull fades.'
      : chosen.every(Boolean) ? 'Three peaks arrive together. Star and tide synchronise through moon.'
      : chosen[0] ? 'Star and moon peak together. Tide keeps its own timing.'
      : 'Moon and tide peak together. Star keeps its own timing.';
    if (note.textContent!==caption) note.textContent = caption;
    time = frame;
  }

  lab.hidden = false;
  layout();
  const playerControl = player({
    figure:lab, render:draw, buttons:[lab.querySelector('#word-play')],
    sliders:[lab.querySelector('#word-time')]
  });
  // Let one silent, unlinked cycle of the demonstration introduce the motion.
  const intro = new IntersectionObserver(([entry],observer)=>{
    if (!entry.isIntersecting) return;
    observer.disconnect();
    if (!interacted && !reduced.matches && !document.hidden) playerControl.start();
  },{threshold:.5});
  intro.observe(svg);
  new ResizeObserver(()=>{ if (width!==Math.max(414,lab.clientWidth)) layout(); }).observe(lab);
  lab.addEventListener('pointerdown',()=>{interacted=true;});
  lab.addEventListener('keydown',()=>{interacted=true;});
  function restart() {
    lines.forEach((line,i)=>line.setAttribute('aria-pressed',String(chosen[i])));
    run = simulate(chosen);
    const still = reduced.matches && !sound.active(audio);
    playerControl.reset(still && chosen.some(Boolean));
    if (!still) playerControl.start();
  }
  lines.forEach((line,i)=>line.addEventListener('click',()=>{
    chosen[i] = !chosen[i];
    restart();
  }));
  lab.querySelector('#word-reset').addEventListener('click',()=>{
    chosen.fill(false);
    sound.leave(lab);
    restart();
  });
  sound.attach(audio,()=>run,()=>{
    playerControl.reset();
    playerControl.start();
  });
})();

// Both illustrations use this one three-word graph. Angles are clockwise
// from noon. Integrate offsets from the common rotation at a fixed rate so
// that a scrub, a replay and slow devices all show the same experiment.
(() => {
  'use strict';
  const words = ['star', 'moon', 'tide'];
  const colours = ['var(--clock-star)', 'var(--clock-moon)', 'var(--clock-tide)'];
  const turn = 2 * Math.PI;
  const hz = 120, period = 2.8, end = 9.6, engage = 1.4;
  const frames = Math.round(end * hz);
  const start = [-1.47, .17, 1.30];
  const rotation = time => turn * (time / period - .25);

  function measure(angles) {
    const [star, moon, tide] = angles;
    const alignment = (Math.cos(star-moon) + Math.cos(moon-tide)) / 2;
    let sum = 0;
    for (const x of angles) for (const y of angles) sum += Math.cos(x-y)**2;
    return { alignment, spread: 9 / sum };
  }

  function simulate(links, p = 0) {
    // The diversity term is only used in the two-edge comparison. In
    // this case I is positive and the relative velocity is 2 K I ∇log C_p.
    if (p && !links.every(Boolean)) throw Error('Diversity comparison requires both links');
    let offsets = [...start], k = 0;
    const states = [];
    for (let frame = 0; frame <= frames; frame++) {
      const time = frame / hz;
      const {alignment, spread} = measure(offsets);
      const velocity = [0, 0, 0];
      links.forEach((active,i) => {
        if (!active) return;
        const pull = k * Math.sin(offsets[i+1] - offsets[i]);
        velocity[i] += pull;
        velocity[i+1] -= pull;
      });
      if (p) {
        const factor = 8*k*p*alignment*spread/9;
        offsets.forEach((x,i) => {
          for (const y of offsets) velocity[i] -= factor * Math.cos(y-x) * Math.sin(y-x);
        });
      }
      states.push({offsets, alignment, spread, velocity,
        angles: offsets.map(x => x+rotation(time))});
      if (time >= engage) k += (1.35-k) * 2.1/hz;
      offsets = offsets.map((x,i) => x+velocity[i]/hz);
    }
    return states;
  }

  // A horizontal projection of the hand tip, with earlier samples to
  // the right. Before t=0 the uncoupled hands have their initial offsets.
  function trace(run, frame, i, length, radius, cycles) {
    const scale = cycles * period * hz / 160;
    let d = '';
    for (let j=0; j<=160; j++) {
      const s = frame - j*scale, index = Math.floor(s);
      let angle;
      if (s < 0) angle = start[i] + rotation(s/hz);
      else {
        const a = run[index].angles[i];
        angle = a + (s-index)*((run[index+1]?.angles[i] ?? a)-a);
      }
      d += (j ? 'L' : 'M') + (length*j/160).toFixed(2) + ' ' + (-radius*Math.cos(angle)).toFixed(2);
    }
    return d;
  }

  function face(radius) {
    return `<g transform="scale(${radius/50})">
      <circle r="50" fill="var(--bg)" stroke="currentColor" stroke-width="1.4" stroke-opacity=".32"/>
      ${Array.from({length:36},(_,i)=>`<path d="M0 -47v${i%3 ? 2.6 : 5}" transform="rotate(${10*i})" stroke="currentColor" opacity="${i%3 ? .22 : .54}" stroke-width="1.5"/>`).join('')}
    </g>`;
  }

  // Shared transport for both experiments and the InfoNCE readout.
  // Reduced motion disables automatic playback, never explicit Play.
  function player({figure, buttons, sliders, render}) {
    const sound = window.WordSound;
    let frame = 0, raf = 0, startTime = 0;
    function seek(next) {
      frame = Math.max(0,Math.min(frames,next));
      for (const input of sliders) {
        input.value = frame;
        input.setAttribute('aria-valuetext',(frame/hz).toFixed(1)+' of '+end+' seconds');
      }
      render(frame);
    }
    function controls() {
      for (const button of buttons) {
        button.dataset.state = raf ? 'playing' : frame===frames ? 'ended' : 'ready';
        button.textContent = raf ? 'Pause' : frame===frames ? 'Replay' : 'Play';
      }
    }
    function pause() {
      cancelAnimationFrame(raf);
      raf = 0;
      controls();
      sound.pause(figure);
    }
    function advance(now) {
      const next = Math.round((now-startTime)*hz/1000);
      if (next !== frame) seek(next);
      if (frame===frames) pause();
      else raf = requestAnimationFrame(advance);
    }
    function start() {
      if (raf) return;
      if (frame===frames) seek(0);
      sound.play(figure,frame);
      startTime = performance.now() - frame*1000/hz;
      raf = requestAnimationFrame(advance);
      controls();
    }
    for (const button of buttons) button.addEventListener('click',()=>raf ? pause() : start());
    for (const input of sliders) {
      input.max = frames;
      input.addEventListener('input',()=>{
        pause();
        seek(Number(input.value));
        controls();
      });
    }
    function leave() {
      if (raf) pause();
      sound.leave(figure);
    }
    new IntersectionObserver(([entry])=>{ if (!entry.isIntersecting) leave(); }).observe(figure);
    document.addEventListener('visibilitychange',()=>{ if (document.hidden) leave(); });
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', leave);
    function reset(toEnd = false) {
      cancelAnimationFrame(raf);
      sound.pause(figure);
      raf = 0;
      seek(toEnd?frames:0);
      controls();
    }
    reset();
    return {reset,start};
  }
  window.WordMotion = {words, colours, turn, hz, frames, engage, simulate, trace, face, player};
})();

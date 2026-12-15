// A 2.8-second revolution is below hearing. In phase mode add the same
// angular velocity to all three hands, preserving every phase difference.
// Pitch mode is a separate listening aid for comparing small gaps.
(() => {
  'use strict';
  const Audio = window.AudioContext || window.webkitAudioContext;
  let context, current, voice, available = Boolean(Audio), mode = 'phase';
  const choices = [], panels = new Map();

  function render() {
    for (const choice of choices) {
      choice.button.disabled = !available;
      choice.button.setAttribute('aria-pressed',String(choice===current));
      choice.button.querySelector('span').textContent =
        !available ? 'No audio' : choice===current ? 'Sound on' : 'Sound off';
    }
    for (const [figure,panel] of panels) {
      panel.hidden = figure!==current?.figure;
      for (const button of panel.querySelectorAll('button')) {
        button.setAttribute('aria-pressed',String(button.dataset.listen===mode));
      }
      panel.querySelector('p').textContent = mode==='phase'
        ? 'We raise the common rotation to 220 Hz and keep the gaps between the hands. As the waves line up, their tones reinforce each other.'
        : 'Here we turn the gaps into differences in pitch. Hands that line up sing the same note. A gap leaves a harmony.';
    }
  }

  function attach(button, getRun, replay) {
    const figure = button.closest('figure');
    const choice = {button,figure,getRun,replay};
    choices.push(choice);
    if (!panels.has(figure)) {
      const panel = document.createElement('div');
      panel.className = 'listen-modes';
      panel.innerHTML = `<div role="group" aria-label="How to hear the clocks">
        <button type="button" data-listen="phase">Hear the waves</button>
        <button type="button" data-listen="pitch">Hear gaps as pitch</button>
      </div><p></p>`;
      panel.hidden = true;
      figure.insertBefore(panel,figure.querySelector('figcaption'));
      panels.set(figure,panel);
      panel.addEventListener('click',event=>{
        if (!current || !event.target.dataset.listen) return;
        mode = event.target.dataset.listen;
        render();
        current.replay();
      });
    }
    button.addEventListener('click',()=>{
      if (document.hidden || choice===current) return mute();
      try {
        if (!context) context = new Audio();
        const active = context;
        if (active.state!=='running') active.resume().catch(()=>{if (active===context) unavailable();});
        silence();
        current = choice;
        render();
        replay();
      } catch { unavailable(); }
    });
    render();
  }

  function synthesise(run) {
    const {turn,hz,frames} = window.WordMotion;
    const rate = context.sampleRate;
    const buffer = context.createBuffer(2,Math.round(frames*rate/hz),rate);
    const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
    // A single pure sine per hand. Integrate the optional pitch mapping
    // backward from a common phase so notes that converge never cancel.
    for (let i=0; i<3; i++) {
      let phase = 0;
      const pan = [.2,.5,.8][i];
      for (let j=left.length-1; j>=0; j--) {
        const position = j*hz/rate, index = Math.floor(position);
        const a = run[index].offsets[i], b = run[index+1].offsets[i];
        const gap = a + (b-a)*(position-index);
        if (mode==='phase') phase = turn*220*j/rate + gap;
        else phase -= turn*(275+115*gap)/rate;
        const wave = .08*Math.sin(phase);
        left[j] += wave*(1-pan);
        right[j] += wave*pan;
      }
    }
    return buffer;
  }

  function play(figure,frame) {
    if (current?.figure!==figure || document.hidden) return;
    try {
      silence();
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = synthesise(current.getRun());
      source.connect(gain);
      gain.connect(context.destination);
      const offset = frame / window.WordMotion.hz;
      const start = context.currentTime, duration = source.buffer.duration-offset;
      const fade = Math.min(.06,duration/3);
      gain.gain.setValueAtTime(0,start);
      gain.gain.linearRampToValueAtTime(1,start+fade);
      gain.gain.setValueAtTime(1,start+duration-fade);
      gain.gain.linearRampToValueAtTime(0,start+duration);
      source.start(start,offset);
      voice = {source,gain};
    } catch { unavailable(); }
  }

  function silence() {
    if (!voice) return;
    const {source,gain} = voice;
    voice = null;
    const now = context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0,now,.005);
    source.stop(now+.03);
  }
  function mute() {
    silence();
    const old = context;
    current = context = null;
    if (old && old.state!=='closed') {
      const close = ()=>old.close().catch(()=>{});
      if (document.hidden) close();
      else setTimeout(close,40);
    }
    render();
  }
  function unavailable() {
    available = false;
    mute();
  }
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) mute(); });
  window.addEventListener('pagehide',mute);
  window.WordSound = {
    attach, play, active:button=>current?.button===button,
    pause(figure){ if (current?.figure===figure) silence(); },
    leave(figure){ if (current?.figure===figure) mute(); }
  };
})();

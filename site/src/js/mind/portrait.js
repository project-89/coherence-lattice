import {TAU, N} from '../genesis/mind/garden.js';
import {touchRun, finalTick} from './touch.js';

// The essay, paper and launch cards all draw the same trial. Radial distance
// is a time axis. Each clock winds its own thread within its sector as its
// hand turns. Colour comes only from the distance to the matched twin.
const step = TAU / N;
const reach = 168;
const alpha = d => Math.min(1, Math.log1p(140 * Math.abs(d)) / 4.6);
const ray = (angle, radius) => [radius * Math.sin(angle), -radius * Math.cos(angle)];

export function ringPalette(dark) {
  return dark
    ? {ink:'#d4e6ea', still:'#77919c', quiet:'#2d424e', tint:'#76f4df', fire:'#ffb078', core:'#fff8d7', dark}
    : {ink:'#233d46', still:'#668891', quiet:'#bfcfcf', tint:'#007e76', fire:'#c34e1f', core:'#fff9e5', dark};
}

function line(ctx, a, b, w, color) {
  ctx.lineWidth = w;
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(...a);
  ctx.lineTo(...b);
  ctx.stroke();
}

function dot(ctx, p, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(...p, r, 0, TAU);
  ctx.fill();
}

function halo(ctx, p, r, color, opacity) {
  const wash = ctx.createRadialGradient(...p, 0, ...p, r);
  wash.addColorStop(0, color);
  wash.addColorStop(1, color + '00');
  ctx.globalAlpha = opacity;
  dot(ctx, p, r, wash);
  ctx.globalAlpha = 1;
}

function thread(i, u, angle, offset = 0) {
  const bend = Math.sin(angle + offset);
  return ray(step * (i + .43 * bend), 17 + u * 137);
}

function history(ctx, run, tick, side, c, accent, compact) {
  // A fine weave for the motion of each oscillator, with no lines between
  // sectors. A broken link must never be drawn back in as an interpolation.
  const layers = compact ? 3 : 7;
  const samples = compact ? 42 : 100;
  const trace = [];
  for (let j = 0; j <= samples; j++) {
    const u = j / samples;
    const frame = tick < 0 ? run.before : run.frames[Math.round(tick * u)];
    trace.push(frame[side]);
  }
  for (let i = 0; i < N; i++) {
    const a = step * i;
    ctx.lineWidth = .65;
    ctx.strokeStyle = c.quiet;
    ctx.globalAlpha = .55;
    ctx.beginPath();
    ctx.moveTo(...ray(a, 15));
    ctx.lineTo(...ray(a, reach));
    ctx.stroke();

    // Repeated contours are parallel strokes of one pen. The centre stroke
    // traces sin(phase) and the outline never leaves the clock's own sector.
    for (let k = 0; k < layers; k++) {
      const offset = (k / (layers - 1) - .5) * 1.24;
      ctx.beginPath();
      for (let j = 0; j <= samples; j++) {
        const p = thread(i, j/samples, trace[j].phase[i], offset);
        if (j === 0) ctx.moveTo(...p);
        else ctx.lineTo(...p);
      }
      ctx.globalAlpha = compact ? .45 : .28;
      ctx.strokeStyle = c.still;
      ctx.lineWidth = compact ? 1.55 : .95;
      ctx.stroke();
    }

    // Dots outline the history of the response. A clock can keep turning
    // even when it never deviates from the untouched member of its pair.
    for (let j = 0; j <= samples; j++) {
      const strength = alpha(trace[j].effect[i]);
      if (strength < .005) continue;
      const p = thread(i, j/samples, trace[j].phase[i]);
      ctx.globalAlpha = .26 + .7 * strength;
      dot(ctx, p, .65 + strength * (compact ? 2.6 : 1.85), accent);
    }
  }
  ctx.globalAlpha = 1;
}

export function paintRing(ctx, run, tick, cut, c, paper, compact = false) {
  const side = cut ? 'broken' : 'intact';
  const frame = tick < 0 ? run.before : run.frames[tick];
  const {phase, effect} = frame[side];
  const accent = cut ? c.fire : c.tint;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  history(ctx, run, tick, side, c, accent, compact);
  for (let i = 0; i < N; i++) {
    const a = step * i;
    const start = ray(a, reach), stop = ray(a + step, reach);
    const strength = Math.min(alpha(effect[i]), alpha(effect[(i+1)%N]));
    if (cut && run.breaks.includes(i)) {
      ctx.save();
      ctx.translate(...ray(a + step/2, reach));
      ctx.rotate(a + step/2 + .3);
      for (const x of [-2.7, 2.7]) line(ctx,[x,-10],[x,10],compact ? 3.7 : 2.9,c.ink);
      ctx.restore();
    } else {
      line(ctx,start,stop,2.7,c.quiet);
      if (strength > .01) {
        ctx.globalAlpha = (.45 + .55 * strength);
        line(ctx,start,stop,2.1 + strength * 2,accent);
        ctx.globalAlpha = 1;
      }
    }
  }

  for (let i = 0; i < N; i++) {
    const a = i * step;
    const focus = i === run.site - 1;
    const amount = alpha(effect[i]);
    const ink = amount > .01 ? accent : c.still;
    const p = ray(a,reach);
    if (amount > .005) halo(ctx,p,21 + 11 * amount,accent,(c.dark ? .5 : .37) * amount);
    const radius = 6.2 + amount * 4 + (compact ? 1 : 0);
    if (focus) {
      dot(ctx,p,14.5,amount > .01 ? accent : c.ink);
      dot(ctx,p,12.1,paper);
      if (tick >= 0 && tick < 22 && run.amplitude) {
        ctx.beginPath();
        ctx.arc(...p,14 + tick,0,TAU);
        ctx.globalAlpha = 1 - tick/22;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    dot(ctx,p,radius + 1.1,paper);
    dot(ctx,p,radius,ink);
    if (amount < .01) dot(ctx,p,radius - 1.7,paper);
    const [x,y] = ray(phase[i],radius * .72);
    line(ctx,p,[p[0]+x,p[1]+y],compact ? 2.1 : 1.8,amount < .01 ? ink : c.dark ? paper : c.core);
    if (focus) {
      ctx.beginPath();
      ctx.moveTo(...ray(a,185));
      ctx.lineTo(...ray(a-.028,194));
      ctx.lineTo(...ray(a+.028,194));
      ctx.fillStyle = amount > .01 ? ink : c.ink;
      ctx.fill();
    }
  }
  ctx.restore();
}

// Magnify one measurement in the essay. Both angles use the very same
// screen convention and length. The chord, not its arc, is the reported gap.
export function paintTips(ctx, pair, i, cut, c, paper) {
  const accent = cut ? c.fire : c.tint;
  const tip = ray(pair.phase[i],75);
  const twin = ray(pair.twin[i],75);
  ctx.save();
  ctx.translate(100,100);
  dot(ctx,[0,0],87,c.quiet);
  dot(ctx,[0,0],85,paper);
  for (let j=0;j<36;j++) {
    const a = j*TAU/36;
    line(ctx,ray(a,j%3?80:77),ray(a,84),j%3?1:2,j%3?c.quiet:c.still);
  }
  ctx.globalAlpha = .22;
  line(ctx,tip,twin,6,accent);
  ctx.globalAlpha = 1;
  line(ctx,[0,0],tip,6,accent);
  dot(ctx,tip,7,accent);
  ctx.setLineDash([4,6]);
  line(ctx,[0,0],twin,2.2,c.ink);
  ctx.setLineDash([]);
  dot(ctx,twin,4.4,c.ink);
  dot(ctx,twin,2.6,paper);
  dot(ctx,[0,0],6,c.ink);
  dot(ctx,[0,0],3,paper);
  ctx.restore();
}

// Unattended, deliberately short replays in the archive. A static view
// uses the last measured sample so the result is visible at reduced motion.
export function touchPreview(theme, hero = false) {
  let run, clock = 0, previous = 0, painted = '';
  return (ctx, w, h, advance) => {
    const {dark, paper} = theme();
    const now = performance.now();
    if (previous && advance) clock += Math.min(80, now - previous);
    previous = advance ? now : 0;
    const tick = clock || advance
      ? Math.min(finalTick, Math.floor(clock % 7400 / 23))
      : finalTick;
    const key = [tick,w,h,dark,ctx.canvas.width,ctx.canvas.height].join('-');
    if (key === painted) return;
    painted = key;
    run ??= touchRun();
    const c = ringPalette(dark);
    ctx.fillStyle = paper;
    ctx.fillRect(0,0,w,h);
    const labels = hero && w >= 300;
    const diameter = Math.min(h - (labels ? 34 : 8),w * .46);
    const offset = Math.min(w * .255,diameter * .64);
    for (const right of [false,true]) {
      const x = w/2 + (right ? offset : -offset);
      ctx.save();
      ctx.translate(x,(h - (labels ? 24 : 0))/2);
      ctx.scale(diameter/400,diameter/400);
      paintRing(ctx,run,tick,right,c,paper,true);
      ctx.restore();
      if (labels) {
        ctx.textAlign = 'center';
        ctx.fillStyle = right ? c.fire : c.tint;
        ctx.font = '500 13px Inter, sans-serif';
        ctx.fillText(right ? 'Two links cut' : 'Connected',x,h - 13);
      }
    }
  };
}

import {instrument, playback, reduced, report} from './player.js';
import {touchAngle, touchRun, tickAt, siteAt, genesisURL} from '../../js/mind/touch.js';
import {paintRing, paintTips, ringPalette} from '../../js/mind/portrait.js';
import {N} from '../../js/genesis/mind/garden.js';
import {orders, lastStep} from './orders.js';

const $ = sel => document.querySelector(sel);
const rings = ['#whole-ring','#cut-ring'].map(id=>instrument($(id),[400,400]));
const closeups = ['#whole-hands','#cut-hands'].map(id=>instrument($(id),[200,200]));
const zoom = $('#how-to-touch');
const zoomTime = $('#probe-time');
const chosen = $('#touch-site');
const cut = $('#cut-links');
const sham = $('#no-touch');
const radial = $('#radius');
let sample;

function prepare() {
  sample = touchRun({
    site:Number(chosen.value), radius:Number(radial.value),
    amplitude:sham.checked ? 0 : touchAngle,
  });
}
prepare();

function describeTouch(t, frame) {
  if (t < 0) return 'Choose a light on either ring. Both copies start from the same pattern.';
  if (!sample.amplitude) return 'All the hands turn. Without a touch, nothing differs from the untouched copies.';
  if (!cut.checked) return 'With both rings connected, the same touch travels the same way in each.';
  if (t === 0) return 'The marked light has just turned. Its neighbours have yet to respond.';
  if (frame.reach < .0001) return 'Watch the paired slashes on the right. Each marks a missing link.';
  return 'The change spreads on the left. On the right it stays between the cuts.';
}

function displayNumber(value) {
  const magnitude = Math.abs(value);
  if (magnitude < 1e-12) return '0';
  const sign = value < 0 ? '−' : '';
  return sign + (magnitude < .0001 ? magnitude.toExponential(1) : magnitude.toFixed(4));
}

function drawTwins(tick, frame, colors, paper) {
  // In one-based clockwise order, the first clock OUTSIDE the right cut.
  const i = (sample.site + sample.radius) % N;
  report($('#probe-number'), String(i+1));
  report($('#probe-label'),cut.checked ? 'Two links cut' : 'Reconnected');
  zoomTime.value = String(Math.max(0,tick));
  zoomTime.setAttribute('aria-valuetext', tick<0 ? 'Before the touch' : 'Step '+tick);
  for (const [j,view] of closeups.entries()) {
    const severed = Boolean(j && cut.checked);
    const pair = severed ? frame.broken : frame.intact;
    report($(j?'#cut-tip':'#whole-tip'),displayNumber(Math.abs(pair.effect[i])));
    if (zoom.open) paintTips(view.begin(),pair,i,severed,colors,paper);
  }
}

const ringClock = playback($('#touch'), state=>{
  const tick = state.started ? tickAt(state.value) : -1;
  const frame = tick < 0 ? sample.before : sample.frames[tick];
  const colors = ringPalette(document.documentElement.dataset.theme==='dark');
  const paper = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
  for (const [j,view] of rings.entries()) {
    const ctx = view.begin();
    ctx.translate(200,200);
    paintRing(ctx,sample,tick,Boolean(j && cut.checked),colors,paper);
    view.canvas.setAttribute('aria-valuenow',String(sample.site));
    view.canvas.setAttribute('aria-valuetext','Light '+sample.site+' of '+N);
  }
  drawTwins(tick,frame,colors,paper);
  report($('#second-ring-label'),cut.checked ? 'Two links cut' : 'Reconnected');
  $('#touch').classList.toggle('joined',!cut.checked);
  report($('#touch-note'),describeTouch(tick,frame));
  report($('#site-value'),String(sample.site));
  report($('#radius-value'),String(sample.radius));
  report($('#whole-result'),displayNumber(frame.reach));
  report($('#cut-result'),displayNumber(cut.checked ? frame.severed : frame.reach));
  report($('#touch-tick'),tick<0?'before the touch':'step '+tick);
  $('#touch [data-time]').setAttribute('aria-valuetext',
    tick<0 ? 'Before the trial' : 'Step '+tick+' of '+(sample.frames.length-1));
  const {site, radius, amplitude} = sample;
  const lab = $('#touch-lab');
  lab.href = genesisURL('response',Math.max(0,tick),cut.checked?'cut':'signal',{site,radius,amplitude});
  report(lab,tick<0?'Start the trial in Genesis →':'Open the right ring in Genesis →');
},6.8,{start:'Touch both',replay:'Replay',manualPlay:true});
zoom.addEventListener('toggle',ringClock.render);
zoomTime.addEventListener('input',()=>ringClock.goto(Number(zoomTime.value)/Number(zoomTime.max)));

function setSite(site) {
  chosen.value = String(site);
  prepare();
  ringClock.restart();
}
for (const {canvas} of rings) {
  canvas.addEventListener('click',e=>{
    const box=canvas.getBoundingClientRect();
    const x=(e.clientX-box.left)/box.width-.5, y=(e.clientY-box.top)/box.height-.5;
    setSite(e.detail && Math.hypot(x,y)>.055 ? siteAt(x,y) : sample.site);
  });
  canvas.addEventListener('keydown', e=>{
    const next = {
      ArrowLeft: sample.site-1, ArrowDown: sample.site-1,
      ArrowRight: sample.site+1, ArrowUp: sample.site+1,
      Home:1, End:N, Enter:sample.site, ' ':sample.site,
    }[e.key];
    if (next===undefined) return;
    e.preventDefault();
    setSite(Math.min(N,Math.max(1,next)));
  });
}

// Move a control at a paused instant to compare conditions at exactly that
// instant, even when restoring the connections. No splicing of two trials.
function compare(recompute) {
  if (recompute) prepare();
  const {value,started} = ringClock.state;
  ringClock.goto(started ? value : 1);
}
cut.addEventListener('change',()=>compare(false));
sham.addEventListener('change',()=>compare(true));
for (const slider of [chosen,radial]) slider.addEventListener('input',()=>compare(true));

const orderFig = $('#order');
const graph = $('#two-pulses');
const lag = $('#interval');
const timing = $('#subtract');
const rule = () => orderFig.querySelector('[name="response-rule"]:checked').value;
let trial = orders(rule(), Number(lag.value));

function plot(tick) {
  const ratio = Math.min(3,devicePixelRatio || 1);
  const w = graph.clientWidth, h=graph.clientHeight;
  if (!w || !h) return;
  if (graph.width!==Math.round(w*ratio) || graph.height!==Math.round(h*ratio)) {
    graph.width=Math.round(w*ratio);
    graph.height=Math.round(h*ratio);
  }
  const ctx=graph.getContext('2d');
  const style=getComputedStyle(orderFig);
  const color=name=>style.getPropertyValue('--'+name).trim();
  const inks=[color('a'),color('b')];
  const values=timing.checked?'corrected':'raw';
  const delay=Number(lag.value);
  const left=10,right=w-10, top=34, bottom=h-36;
  const x=t=>left+(right-left)*t/lastStep;
  // Both orders always share a linear scale, including zero. Retain the
  // complete run's scale while scrubbing. An exact null stays flat.
  let high=.05,low=0;
  for (const row of trial) for (const v of row[values]) {
    high=Math.max(high,v);
    low=Math.min(low,v);
  }
  const y=v=>bottom-(v-low)*(bottom-top)/(high-low);
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.clearRect(0,0,w,h);
  ctx.lineCap=ctx.lineJoin='round';
  ctx.font='500 '+(w<400?11:12)+'px Inter, sans-serif';
  const line=(a,b,ink,width=1)=>{
    ctx.strokeStyle=ink;
    ctx.lineWidth=width;
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.stroke();
  };
  const text=(msg,u,v,align)=>{
    ctx.fillStyle=color('muted');
    ctx.textAlign=align;
    ctx.fillText(msg,u,v);
  };

  const middle=x(delay);
  const together=!delay;
  text(together?'Both touches':middle-left<83?'First · second':'First',left,top-14,'left');
  if (!together && middle-left>=83) text('Second',middle,top-14,'center');
  for (const point of [left,...(delay?[middle]:[])]) {
    ctx.setLineDash([2,4]);
    line([point,top-5],[point,bottom+4],color('muted'));
    ctx.setLineDash([]);
  }
  for (const n of [0,.5,1]) {
    const y0=y(low+(high-low)*n);
    line([left,y0],[right,y0],color('line'));
  }
  text('Time after the first touch →',right,h-9,'right');
  text(high.toFixed(2)+' rad',right,top-14,'right');
  if (low > -1e-10) text('0 rad',left,h-9,'left');
  if (low <= -1e-10) text(displayNumber(low)+' rad',left,h-9,'left');
  line([left,y(0)],[right,y(0)],color('muted'),1);
  if (tick < lastStep) line([x(tick),top-3],[x(tick),bottom+4],color('muted'),1.1);

  // The second kick at A changes its angle in place. Draw the jump
  // vertically in the outline and the fill, at the same simulated time.
  const paths=[[],[]];
  for (let i=0;i<=tick;i++) {
    const [ab,ba]=trial[i][values];
    paths[0].push([x(i),y(ab)]);
    if (values==='raw' && trial[i].jump) paths[1].push([x(i),y(ba-trial[i].jump)]);
    paths[1].push([x(i),y(ba)]);
  }
  ctx.fillStyle=color('a')+'19';
  ctx.beginPath();
  for (const p of paths[0]) ctx.lineTo(...p);
  for (let k=paths[1].length-1;k>=0;k--) ctx.lineTo(...paths[1][k]);
  ctx.fill();
  for (let j=0;j<2;j++) {
    ctx.beginPath();
    ctx.lineWidth=2.8;
    ctx.strokeStyle=inks[j];
    ctx.setLineDash(j ? [6,5] : []);
    for (const p of paths[j]) ctx.lineTo(...p);
    ctx.stroke();
    ctx.setLineDash([]);
    const px=x(tick),py=y(trial[tick][values][j]);
    ctx.fillStyle=inks[j];
    ctx.beginPath();
    if (j) ctx.rect(px-3.6,py-3.6,7.2,7.2);
    else ctx.arc(px,py,5.5,0,Math.PI*2);
    ctx.fill();
  }
}

function orderMessage(tick) {
  if (!Number(lag.value)) return 'Both touches arrive together. With no first or second, the two lines coincide.';
  if (tick < Number(lag.value)) return timing.checked
    ? 'Only the first touch has arrived. Subtract it and there’s nothing left yet.'
    : 'Only the first touch has arrived. The two copies began at different lights.';
  if (!timing.checked) return 'The lines separate. Could one touch simply have had longer to travel?';
  if (rule()==='linear') return 'The lines coincide at zero. Each response was the sum of two separate effects.';
  if (tick===Number(lag.value)) return 'The second touch has just landed. Now watch for an interaction.';
  return rule()==='sine'
    ? 'The lines can separate with fixed links too. This effect alone cannot show learning.'
    : 'The first touch changed how the ring responded to the second.';
}
const orderClock = playback(orderFig,state=>{
  const tick=Math.round(state.value*lastStep);
  const row=trial[tick];
  const values=timing.checked?'corrected':'raw';
  plot(tick);
  report($('#lag-value'),lag.value==='0'?'Together':lag.value+' steps');
  const reading=timing.checked?'Interaction left at A':'Total response at A';
  report($('#trace-title'),reading);
  report($('#order-reading'),reading);
  report($('#order-note'),orderMessage(tick));
  report($('#ab-turn'),displayNumber(row[values][0]));
  report($('#ba-turn'),displayNumber(row[values][1]));
  report($('#order-gap'),displayNumber(timing.checked?row.contrast:row.naive));
  report($('#order-tick'),String(tick));
  orderFig.querySelector('[data-time]').setAttribute('aria-valuetext','Step '+tick+' of '+lastStep);
  $('#order-lab').href=genesisURL('sequence',tick,timing.checked?'signal':'cut',{lag:Number(lag.value),rule:rule()});
},4.6,{start:'Play both',replay:'Play both',manualPlay:true});
orderClock.goto(1);
for (const input of orderFig.querySelectorAll('[name="response-rule"],#interval,#subtract')) {
  input.addEventListener('input',()=>{
    if (input!==timing) trial=orders(rule(),Number(lag.value));
    orderClock.goto(orderClock.state.value);
  });
}

function refresh() {
  ringClock.render();
  orderClock.render();
}
const observer=new ResizeObserver(refresh);
for (const target of [...rings.concat(closeups).map(r=>r.canvas),graph]) observer.observe(target);
new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
document.fonts.ready.then(refresh);
document.documentElement.classList.add('touch-ready');
refresh();

// One run on arrival. A reader opening a deep link or requesting reduced
// motion sees the answer as a still and can step through it at their pace.
if (reduced.matches || location.hash || document.hidden) ringClock.goto(1);
else ringClock.run();

// Rendering only. All measured quantities are supplied by the model or the
// published result subset. The light around the horizon is an annotation.
import { beacon, photonRadius } from './black-holes-model.js';

const ice = '#91e9ec', gold = '#ffdb9f', paper = '#eaf7fc', dim = '#abbfca';
const tau = Math.PI * 2;
const clamp = x => Math.max(0, Math.min(1, x));
function disc(c, x, y, radius, colour, width) {
  c.beginPath();
  c.arc(x, y, radius, 0, tau);
  if (width) {
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.stroke();
  } else {
    c.fillStyle = colour;
    c.fill();
  }
}
function line(c, x1, y1, x2, y2, colour, width = 1) {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
}
function label(c, x, y, text, colour = paper, size = 13, align = 'left') {
  c.fillStyle = colour;
  c.font = '500 ' + size + 'px Inter, system-ui, sans-serif';
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(text, x, y);
}
function halo(c, x, y, radius, colour) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, colour);
  g.addColorStop(1, colour.slice(0, 7) + '00');
  disc(c, x, y, radius, g);
}
function random(seed) {
  let n = seed;
  return () => ((n = Math.imul(n, 1664525) + 1013904223 >>> 0) / 4294967296);
}
export function geometry(w, h) {
  return {cx: w/2, cy: (h - 34)/2, scale: Math.min(w / 10.2, (h - 36) / 8.85)};
}
function sky(c, w, h) {
  const rand = random(92);
  c.fillStyle = '#071523';
  c.fillRect(0, 0, w, h);
  halo(c, w * .85, h * .2, w * .7, '#19516947');
  halo(c, w * .14, h * .78, w * .61, '#27466a55');
  for (let i = 0; i < w*h/300; i++) {
    const x = rand()*w, y = rand()*h, a = rand()**5;
    if (a > .97) halo(c, x, y, 5, '#a7dcfc48');
    c.globalAlpha = .12 + a*.5;
    disc(c, x, y, .32 + a*.67, i%3 ? ice : gold);
  }
  c.globalAlpha = 1;
}
function horizon(c, x, y, radius) {
  const rand = random(89);
  c.save();
  c.translate(x, y);
  const aura = c.createRadialGradient(0,0,radius,0,0,3.6*radius);
  for (const [offset, colour] of [[0,'#fff6d7'],[.013,'#ffd386'],[.04,'#fb913f90'],[.1,'#fb7b3656'],[.25,'#bb553133'],[.55,'#eb602112'],[1,'#ff7a1900']]) {
    aura.addColorStop(offset, colour);
  }
  disc(c, 0, 0, radius*3.6, aura);
  // Fine filaments spiral around a fixed coordinate circle. Cache once per
  // resize so no orbiting texture can be mistaken for the moving photon.
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 1450; i++) {
    const t = rand()*tau, q = rand()**3, r = radius * (1 + q*1.48);
    c.strokeStyle = i%4 ? '#f89041' : '#ffefd3';
    c.globalAlpha = (.06 + .08 * Math.cos(2*t-.4)**2) * (1-q)**2 * rand();
    c.lineWidth = .22 + rand() * .74;
    c.beginPath();
    for (let k = 0; k <= 9; k++) {
      const a = t + k*.03, s = r + (k-4)*q*radius*.022;
      c.lineTo(s*Math.cos(a), s*Math.sin(a));
    }
    c.stroke();
  }
  c.restore();
  disc(c,x,y,radius,'#010407');
  disc(c,x,y,radius,gold,1.2);
}
export function backdrop(c, w, h, mode) {
  sky(c,w,h);
  if (mode !== 'rays') return;
  const {cx,cy,scale} = geometry(w,h);
  for (let i = 2; i <= 10; ++i) disc(c, cx, cy, i*scale, '#b3daf712', .75);
  for (let i = 0; i < 48; ++i) {
    const a = tau*i/48, dx = Math.cos(a)*scale, dy = Math.sin(a)*scale;
    line(c, cx+1.62*dx, cy+1.62*dy, cx+12*dx, cy+12*dy, '#b3daf70b', .7);
  }
  horizon(c,cx,cy,scale);
  c.setLineDash([1.5,4]);
  disc(c,cx,cy,photonRadius*scale,'#fff6dcbb',1.25);
  c.setLineDash([]);
  const gradient = c.createLinearGradient(0, h-58, 0, h);
  gradient.addColorStop(0, '#07152300');
  gradient.addColorStop(1, '#071523');
  c.fillStyle = gradient;
  c.fillRect(0,h-58,w,58);
}

// Draw the continuous track once per change of aim. Pixel-length animation
// with linear interpolation makes a short ray just as easy to inspect.
export function track(c, w, h, b, ray, guide) {
  const {cx,cy,scale} = geometry(w,h);
  const y = cy - b*scale;
  if (guide) {
    c.setLineDash([5,6]);
    line(c,0,y,w,y,'#c7def29e');
    c.setLineDash([]);
  }
  const first = ray.points.findIndex(p => p.x*scale + cx >= 0);
  let last = ray.points.findIndex((p,i) => i > first && (Math.abs(p.x*scale) > cx || Math.abs(p.y*scale) > cy+5));
  if (last === -1) last = ray.points.length-1;
  const visible = ray.points.slice(Math.max(0,first-1),last+1);
  const path = new Path2D();
  for (const p of visible) path.lineTo(cx + p.x*scale, cy + p.y*scale);
  c.save();
  c.beginPath();
  c.rect(0,0,w,h-33);
  c.clip();
  c.globalCompositeOperation = 'lighter';
  for (const [width,colour] of [[20,'#45f3fa09'],[9,'#46edf71c'],[4,'#4be7f744'],[1.65,ice]]) {
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.stroke(path);
  }
  c.restore();
  // Direction of arrival on the left, tangent to the incoming arc.
  const point = visible.find(p => cx + p.x*scale >= 20);
  if (point) {
    const yy = cy + point.y*scale;
    disc(c,22,yy,9,'#071523');
    disc(c,22,yy,9,ice,1.25);
    line(c,19,yy-4,24,yy,ice,1.6);
    line(c,19,yy+4,24,yy,ice,1.6);
  }
  return {visible,cx,cy,scale};
}
export function pulse(c, path, progress) {
  const {visible, cx, cy, scale} = path;
  const start = visible[0].length, finish = visible.at(-1).length;
  const length = start + (finish - start)*progress;
  let i = 0;
  while (i < visible.length-2 && visible[i+1].length < length) i++;
  const a = visible[i], b = visible[i+1], f = (length-a.length)/(b.length-a.length);
  const x = cx + scale*(a.x+(b.x-a.x)*f), y = cy + scale*(a.y+(b.y-a.y)*f);
  c.save();
  c.globalCompositeOperation = 'lighter';
  halo(c,x,y,25,'#46faff8a');
  halo(c,x,y,9,'#a4fffef8');
  disc(c,x,y,3.3,'white');
  c.restore();
}

export function clocks(c, w, h, index) {
  const pad = w < 410 ? 20 : 36;
  const left = pad, span = w-2*pad;
  const radius = Math.min((w - 2*pad)/5.4, h*.117);
  const cy = h*.22, cx = w/2 - 1.62 * radius;
  const p = beacon(index/10), x = cx + p.radius*radius;
  horizon(c,cx,cy,radius);
  line(c,cx+radius,cy,cx+radius*4.35,cy,'#cadeeb66');
  for (let i = 1; i <= 4; i++) {
    const xx = cx+radius*i;
    line(c,xx,cy-4,xx,cy+4,dim);
    label(c,xx,cy+18,String(i),dim,12,'center');
  }
  for (let i = 0; i <= 10; i++) disc(c,cx+beacon(i/10).radius*radius,cy,2.3,ice);
  halo(c,x,cy,14,'#ffd08393');
  disc(c,x,cy,4.3,gold);
  label(c,x,cy-18,'Beacon',gold,12,'center');
  const top = h*.55, bottom = h*.81;
  const axis = time => left + span * time/12;
  for (const y of [top,bottom]) line(c,left,y,left+span,y,'#caddea6e');
  for (let i = 0; i < 10; ++i) {
    const q = beacon(i/10);
    const a = axis(q.proper), b = axis(q.arrival);
    c.beginPath();
    c.moveTo(a,top);
    c.bezierCurveTo(a,top+(bottom-top)*.48,b,bottom-(bottom-top)*.48,b,bottom);
    c.strokeStyle = i===index ? gold : '#99e8ea44';
    c.lineWidth = i===index ? 1.8 : 1;
    c.stroke();
    for (const [x1,y] of [[a,top],[b,bottom]]) disc(c,x1,y,i===index?4.6:2.8,i===index?gold:ice);
  }
  disc(c,axis(beacon(1).proper),top,4.2,index===10?gold:ice,1.6);
  label(c,left,top-21,'Sent on board',ice);
  label(c,left+span,top-21,'Time →',dim,12,'right');
  label(c,left,bottom+23,'Received far away',ice);
  if (index === 10) label(c,left+span,bottom+23,'No arrival',gold,12,'right');
  for (let i=0;i<=12;i+=3) label(c,axis(i),bottom+45,String(i),dim,12,'center');
}

export function message(c,w,h,view,a,b,decoded) {
  const size = Math.min((w-38)/13, h/13.5);
  function panel(data, cx, cy, name, ink, visible) {
    label(c,cx,cy-2.98*size,name,visible?ink:dim,13,'center');
    for (let i=0;i<data.length;i++) {
      const x=cx+size*(i%5-2),y=cy+size*(Math.floor(i/5)-2);
      if (visible && data[i]) {
        halo(c,x,y,size*.74,ink+'75');
        disc(c,x,y,size*.24,ink);
      } else disc(c,x,y,size*.204,visible?'#91e9ec55':'#91e9ec24',1.2);
    }
  }
  const both = view === 'both';
  panel(a,w*.265,h*.32,'Strip A',ice,view!=='b');
  panel(b,w*.735,h*.32,'Strip B',ice,view!=='a');
  panel(decoded,w*.5,h*.78,both?'Difference':'Hidden',gold,both);
}

export function plotBounds(w,h) {
  return {left:46,top:68,span:w-66,height:h-132};
}
export function echo(c,w,h,data,filter,index) {
  if (!data) return;
  const {left,top,span,height} = plotBounds(w,h);
  const right = left+span, bottom = top+height;
  const px = a => left + span*a/.3, py = f => top+height*(1-f);
  label(c,left,25,'Trials above the observation',paper,w<350?12:14);
  for (const i of [0,.25,.5,.75,.9,1]) {
    const hot = i===.9;
    c.setLineDash(hot ? [4,4] : []);
    line(c,left,py(i),right,py(i),hot?gold:'#acc6dc38');
    label(c,left-6,py(i),Math.round(i*100)+'%',hot?gold:dim,11,'right');
  }
  c.setLineDash([]);
  for (let i=0;i<=30;i+=5) label(c,px(i/100),bottom+17,i+'%',dim,11,'center');
  label(c,w/2,bottom+43,'Injected amplitude',paper,13,'center');
  const ref = px(data.comparison);
  line(c,ref,top,ref,bottom,gold);
  label(c,ref,top-17,'Core · 11.8%',gold,12,'center');
  const {curve,limit90} = data[filter];
  const [amp,fraction] = curve[index];
  c.save();
  c.beginPath();
  c.rect(left-4,top-6,span+5,height+6);
  c.clip();
  c.beginPath();
  for (const [a,f] of curve) c.lineTo(px(a),py(f));
  c.lineWidth=1.8;
  c.strokeStyle=ice;
  c.stroke();
  for (const [a,f] of curve) disc(c,px(a),py(f),2.8,ice);
  c.restore();
  const sx=px(amp),sy=py(fraction);
  line(c,sx,sy,sx,bottom,'#91e9ec8f');
  halo(c,sx,sy,15,'#6cfff994');
  disc(c,sx,sy,4.9,paper);
  const lx = px(limit90);
  disc(c,lx,py(.9),5,gold,1.7);
  const text = (limit90*100).toFixed(2)+'%';
  const offset = filter==='flat' ? -16 : 14;
  const tx = left+span*clamp((lx-left+offset)/span);
  label(c,tx,py(.9)+37,text,gold,12,'center');
  line(c,lx,py(.9)+6,tx,py(.9)+25,gold);
}

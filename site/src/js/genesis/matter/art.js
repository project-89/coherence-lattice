// Canvas drawing helpers scoped to the five Matter instruments. All sizes and
// picking coordinates use CSS pixels. Scalar fields are drawn from numerical
// samples once, then reused until the data, view or display size changes.
import {cap, nearest} from './physics.js';

export const TAU = Math.PI*2;
export const AQUA = '#7df3e1', GOLD = '#ffbc73', SKY = '#77baff';
export const ICE = '#e5fbff', PINK = '#ff8f89', MUTED = '#93b4c4';
export const alpha = (rgb, a) => rgb + Math.round(cap(a)*255).toString(16).padStart(2, '0');
export function surface(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
export function begin(g, {width:w, height:h, dpr = 1}) {
  const {canvas} = g, W = Math.max(1, Math.round(w*dpr)), H = Math.max(1, Math.round(h*dpr));
  if (W !== canvas.width || H !== canvas.height) {
    canvas.width = W;
    canvas.height = H;
  }
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#040b14';
  g.fillRect(0, 0, w, h);
}
export function glow(g, x, y, r, colour, a, ry = r) {
  if (r <= 0 || ry <= 0) return;
  g.save();
  g.translate(x, y);
  g.scale(r, ry);
  const grad = g.createRadialGradient(0,0,0,0,0,1);
  grad.addColorStop(0, alpha(colour, a));
  grad.addColorStop(.42, alpha(colour, a*.35));
  grad.addColorStop(1, alpha(colour, 0));
  g.fillStyle = grad;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}
export function dot(g, x, y, r, fill) {
  g.fillStyle = fill;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
}
export function ring(g, x, y, r, colour, weight = 1) {
  g.strokeStyle = colour;
  g.lineWidth = weight;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.stroke();
}
export function line(g, x, y, u, v, colour, weight = 1) {
  g.strokeStyle = colour;
  g.lineWidth = weight;
  g.beginPath();
  g.moveTo(x,y);
  g.lineTo(u,v);
  g.stroke();
}
export function mark(g, x, y, colour = ICE) {
  ring(g, x, y, 5, '#031424', 2.8);
  ring(g, x, y, 5, colour, 1.1);
  dot(g, x, y, 1.8, colour);
  for (const i of [-1,1]) {
    line(g, x+8*i, y, x+13*i, y, alpha(colour, .87));
    line(g, x, y+8*i, x, y+13*i, alpha(colour, .87));
  }
}
export function label(g, text, x, y, colour = MUTED, align = 'left', size = 11) {
  g.save();
  g.font = '500 ' + size + 'px "IBM Plex Mono", ui-monospace, monospace';
  g.textBaseline = 'middle';
  g.textAlign = align;
  g.fillStyle = colour;
  g.shadowColor = '#020612';
  g.shadowBlur = 5;
  g.fillText(text, x, y);
  g.restore();
}
export function turn(yaw, pitch, roll = 0) {
  const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch);
  const e = Math.cos(roll), f = Math.sin(roll);
  return (x, y, z) => {
    const u = a*x+b*z, v = a*z-b*x, w = c*y-d*v;
    return [e*u-f*w, e*w+f*u, c*v+d*y];
  };
}

// Plot each measured x at its actual coordinate. No fitted spline or
// equally-spaced approximation on the adaptive IRC mesh.
export function graphBox(w, h, top = .73, bottom = .09) {
  const margin = Math.max(45, Math.min(74, w*.076));
  return {x:margin, y:h*top, w:w-2*margin, h:h*(1-top-bottom)};
}
// In a split portrait view each panel may be shorter than 160 CSS pixels.
// Keep title space fixed and let both plots share the lower x axis.
export function pairedGraphs(w,h,heading=false) {
  const compact=h<215, header=heading&&h>=142;
  const y=header?Math.max(38,.20*h):Math.max(22,.12*h);
  const gap=compact?25:Math.max(42,.22*h);
  const span=(h-y-gap-Math.max(22,h*.085))/2;
  const base=graphBox(w,h);
  return {top:{...base,y,h:span},low:{...base,y:y+span+gap,h:span},header,compact};
}
export function graphIndex(box, xs, pixel) {
  return nearest(xs, xs[0]+cap((pixel-box.x)/box.w)*(xs.at(-1)-xs[0]));
}
function axisValue(n) {
  if (n===0) return '0';
  const y=String(Number(n.toPrecision(3)));
  if(y.length<=6) return y;
  const short=String(Number(n.toPrecision(2)));
  if(short.length<=6) return short;
  return n.toExponential(0).replace('+','');
}
export function graph(g, box, xs, series, index, opts = {}) {
  const {x, y, w, h} = box;
  const all = series.flatMap(s => s.values).filter(a => a != null);
  const min=Math.min(...all),max=Math.max(...all);
  const tight=opts.tight && max-min>1e-7;
  const lo = opts.lo ?? (tight?min:Math.min(0,min));
  const hi = opts.hi ?? (tight?max:Math.max(lo===0 && max===0?1:0,max));
  const px = n => x + w*(n-xs[0])/(xs.at(-1)-xs[0]);
  const py = n => y + h*(1-(n-lo)/(hi-lo || 1));
  const short = w < 450;
  const size = short ? 10 : 11;
  const base = y+h, cursor = px(xs[index]);
  g.save();
  g.lineJoin = 'round';
  for (let j = 0; j <= 4; j++) {
    const cy = y+h*j/4;
    line(g, x, cy, x+w, cy, alpha(SKY, j % 4 ? .085 : .21), .8);
  }
  if (h>=32 && x>=38) {
    const font=short?9:10;
    label(g,axisValue(hi),x-7,y,MUTED,'right',font);
    label(g,axisValue(lo),x-7,base,MUTED,'right',font);
  }
  for (let j = 0; j <= 20; j++) {
    const cx = x+w*j/20;
    line(g, cx, base, cx, base+(j%5 ? 2 : 5), alpha(MUTED, .48));
  }
  if (lo < 0 && hi > 0) line(g, x, py(0), x+w, py(0), alpha(ICE,.42), .9);
  if (opts.reference != null) {
    const m = px(opts.reference);
    g.setLineDash([2,4]);
    line(g, m, y-2, m, base+3, alpha(ICE,.6));
    g.setLineDash([]);
  }
  line(g, cursor, y-3, cursor, base+4, alpha(ICE,.57));
  for (const {values, colour, points=true, dashed=false, stems=false} of series) {
    const path = () => {
      g.beginPath();
      let pen = false;
      values.forEach((v,i) => {
        if (v == null) { pen = false; return; }
        const X = px(xs[i]), Y = py(v);
        if (stems) { g.moveTo(X,base); g.lineTo(X,Y); return; }
        if (pen) g.lineTo(X,Y); else g.moveTo(X,Y);
        pen = true;
      });
    };
    path();
    if (!dashed && !stems && values.every(v => v != null)) {
      g.lineTo(x+w,base);
      g.lineTo(x,base);
      g.closePath();
      const wash = g.createLinearGradient(0,y,0,base);
      wash.addColorStop(0, alpha(colour,.19));
      wash.addColorStop(1, alpha(colour,.01));
      g.fillStyle = wash;
      g.fill();
      path();
    }
    if (dashed) g.setLineDash([4,5]);
    g.lineWidth = dashed ? 1 : 1.65;
    g.strokeStyle = colour;
    g.shadowBlur = 8;
    g.shadowColor = alpha(colour, .5);
    g.stroke();
    g.setLineDash([]);
    g.shadowBlur = 0;
    if (points) values.forEach((v,i) => {
      if (v != null) dot(g, px(xs[i]), py(v), short ? 1.6 : 2.1, colour);
    });
    if (!dashed && values[index] != null) {
      const Y = py(values[index]);
      glow(g, cursor,Y,19, colour,.45);
      dot(g, cursor,Y,4.1, '#041421');
      ring(g, cursor,Y,4.1, colour,1.4);
      dot(g, cursor,Y,1.6, ICE);
    }
  }
  label(g, opts.title, x, y-13, series[0].colour, 'left', size);
  if (opts.value) label(g, opts.value, x+w, y-13, ICE, 'right', size);
  if (opts.axis!==false) {
    label(g, opts.left ?? String(xs[0]), x, base+14, MUTED, 'left', size);
    label(g, opts.axis, x+w*.5, base+14, MUTED, 'center', size);
    label(g, opts.right ?? String(xs.at(-1)), x+w, base+14, MUTED, 'right', size);
  }
  g.restore();
}

// A shared graduated false-colour scale. Contours are anti-aliased against
// the local screen-space derivative, so an isodensity line keeps its weight
// through the steep near-nuclear region and diffuse tail.
const palette = [[4,11,20],[6,21,40],[12,42,75],[8,79,115],[11,123,147],
  [41,181,190],[126,223,208],[250,196,125],[255,233,187],[255,254,245]];
export function field(w, h, sample, levels = 11, colours = palette) {
  const canvas = surface(w,h), g = canvas.getContext('2d');
  const img = g.createImageData(w,h), d = img.data;
  const z = new Float32Array(w*h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    z[y*w+x] = cap(sample(x/(w-1), y/(h-1)));
  }
  for (let i = 0; i < z.length; i++) {
    const v = z[i];
    const dx = i%w ? v-z[i-1] : 0, dy = i >= w ? v-z[i-w] : 0;
    const delta = Math.sqrt(dx*dx + dy*dy);
    const level = Math.round(v*levels);
    const edge = level && levels && delta>1e-7 ? cap(1-Math.abs(v-level/levels)/(delta*1.32)) : 0;
    const p = (colours.length-1)*v, j = Math.min(colours.length-2,Math.floor(p));
    const f = p-j;
    for (let c = 0; c < 3; c++) {
      const tone = colours[j][c]*(1-f)+colours[j+1][c]*f;
      d[4*i+c] = tone + (240-tone)*edge*.37;
    }
    d[4*i+3] = 255;
  }
  g.putImageData(img, 0, 0);
  return canvas;
}

export function linearGrid(samples, n, x, y) {
  const u = cap(x)*(n-1), v = cap(y)*(n-1);
  const i = Math.min(n-2, Math.floor(u)), j = Math.min(n-2, Math.floor(v));
  const a = u-i, b = v-j, k = j*n+i;
  return (1-b)*((1-a)*samples[k]+a*samples[k+1]) + b*((1-a)*samples[k+n]+a*samples[k+n+1]);
}

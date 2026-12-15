import {cap} from './physics.js';
import {alpha, dot, glow, label, line, ring, surface, turn, AQUA, GOLD, ICE, MUTED, TAU} from './art.js';
import {envelopePainter} from './scattering.js';

// Orthographic molecular models. Marker radii are conventional display sizes,
// independent of charge, mass or electronic density. Only centers encode xyz.
const markers = {
  H: ['#a2d5f4', .47], D: ['#ffb96f', .47], C: ['#427b9f', .71],
  N: ['#658af7', .70], O: ['#fd7664', .67], F: ['#6ce5d1', .69],
  Cl: ['#9be876', .91],
};

function sphere(hex) {
  // Half-vector highlights, transmitted light and a Fresnel edge. Make a
  // sprite per element, so all views and screen sizes share the same shader.
  const n = 320, canvas = surface(n,n), g = canvas.getContext('2d');
  const texture = g.createImageData(n,n);
  const pigment = hex.slice(1).match(/../g).map(t=>parseInt(t,16));
  const white = [238,247,255];
  for (let i = 0; i < n*n; i++) {
    const x = (i%n+.5)/n*2-1, y = (Math.floor(i/n)+.5)/n*2-1;
    const rr = x*x+y*y;
    if (rr >= 1) continue;
    const z = Math.sqrt(1-rr);
    const key = cap(-.48*x-.75*y+.46*z);
    const spec = cap(-.37*x-.57*y+.732*z);
    const softbox = Math.exp(-43*(x+.32)**2 - 128*(y+.48-.25*x)**2);
    const back = cap(.79*x+.55*y-.1*z);
    const edge = (1-z)**2;
    const rim = cap(.82*x-.36*y+.42*z);
    const light = .16 + .69*key + .17*z + .29*back + .29*rim**9 + .45*edge;
    const caustic = Math.exp(-180*(z-.38)**2)*back**3;
    const shine = .7*spec**66 + .36*softbox + .072*spec**8 + .38*edge + .31*caustic + .45*rim**95;
    for (let k = 0; k < 3; k++)
      texture.data[4*i+k] = pigment[k]*light + white[k]*shine;
    texture.data[4*i+3] = cap((1-rr)*n*.32)*255;
  }
  g.putImageData(texture,0,0);
  return canvas;
}

function connector(g, a, b, colour, strength, guide) {
  const dx = b.x-a.x, dy = b.y-a.y, d = Math.hypot(dx,dy);
  if (d < 1) return;
  const m = Math.min(a.r,b.r);
  g.save();
  g.translate(a.x,a.y);
  g.rotate(Math.atan2(dy,dx));
  if (colour) {
    // Dashes mark the identity of the monitored pair even when K=0.
    g.setLineDash([2.5,4.5]);
    line(g,0,0,d,0,alpha(colour,.58),1.1);
    g.setLineDash([]);
    if (strength > .0001) {
      const amp = cap(strength), width = m*(.08+.50*amp);
      glow(g,d/2,0,d*.7,colour,.24*amp,width*3.5);
      g.globalCompositeOperation = 'lighter';
      for (let i = -7; i <= 7; i++) {
        const q = i/7;
        const bend = q*width;
        g.beginPath();
        g.moveTo(0,0);
        g.bezierCurveTo(d*.29,bend,d*.71,bend,d,0);
        g.strokeStyle = alpha(colour, Math.sqrt(amp)*(.16+.42*(1-Math.abs(q))));
        g.lineWidth = Math.max(.6,width*.12);
        g.stroke();
      }
      line(g,0,0,d,0,alpha(ICE,.89*amp),Math.max(.75, width*.10));
    }
  } else if (guide) {
    g.setLineDash([1.5,5]);
    line(g,0,0,d,0,alpha(ICE,.64),1.1);
  } else {
    const r = Math.max(.9, m*.16);
    const metal = g.createLinearGradient(0,-r,0,r);
    metal.addColorStop(0,'#39596f');
    metal.addColorStop(.25,'#8abbd0');
    metal.addColorStop(.5,'#547d97');
    metal.addColorStop(.8,'#24415c');
    metal.addColorStop(1,'#102536');
    g.fillStyle = metal;
    g.fillRect(0,-r,d,2*r);
  }
  g.restore();
}

// One instance per canvas. A fixed fit over the current series keeps the
// molecule on the same scale throughout a replay.
export function molecularScene() {
  const textures = new Map();
  const paintEnvelope = envelopePainter();
  let hit = [];
  function draw(g, frame, spec, opts) {
    const {yaw=0, pitch=0, zoom=1} = frame;
    const {atoms, scaffold, camera = [0,0,0]} = spec;
    const {series, coords, box, links, selected, annotation = true, traces = false} = opts;
    const [u,v,w] = camera;
    const base = turn(u,v,w);
    const orbit = turn(yaw,pitch);
    const transform = point => orbit(...base(...point));
    const radii = atoms.map(a => markers[a][1] * (spec.size || 1));
    let left = Infinity, right = -Infinity, top = -Infinity, bottom = Infinity;
    for (const set of series) set.forEach((p,i) => {
      const [x,y] = transform(p);
      left = Math.min(left, x-radii[i]);
      right = Math.max(right,x+radii[i]);
      bottom = Math.min(bottom,y-radii[i]);
      top = Math.max(top,y+radii[i]);
    });
    const dx = (left+right)/2, dy = (top+bottom)/2;
    const cx = box.x+box.w*.5, cy = box.y+box.h*.5;
    const k = Math.min(box.w/(right-left), box.h/(top-bottom)) * zoom;
    const project = p => {
      const [x,y,z] = transform(p);
      return {x:cx+k*(x-dx), y:cy-k*(y-dy), z};
    };
    const nodes = coords.map((p,i)=>({...project(p), i, r:k*radii[i], symbol:atoms[i]}));
    hit = [...nodes].sort((a,b)=>b.z-a.z);
    g.save();
    g.beginPath();
    const sceneHeight = box.y+box.h+Math.min(.042*frame.height,22);
    g.rect(0,0,frame.width,sceneHeight);
    g.clip();
    glow(g,cx,cy,box.w*.68,'#125889',.28,box.h*.83);
    if (opts.envelope) paintEnvelope(g,nodes,k,frame.width,sceneHeight);
    const depth = [...hit].reverse();
    for (const p of depth) glow(g,p.x,p.y,p.r*2.85,markers[p.symbol][0],.20);
    if (traces) {
      for (let a=0; a < atoms.length; a++) {
        const path = series.map(set => project(set[a]));
        for (let i=1; i<path.length; i++) {
          line(g,path[i-1].x,path[i-1].y,path[i].x,path[i].y,alpha(AQUA,.34));
        }
        for (const p of path) dot(g,p.x,p.y,1.3,alpha(AQUA,.56));
      }
    }
    const strokes = [...scaffold.map(([a,b]) => ({pair:[a,b]})), ...links];
    if (spec.guide) strokes.unshift({pair:spec.guide,guide:true});
    for (const {pair:[a,b], colour, strength, guide} of strokes)
      connector(g, nodes[a],nodes[b],colour,strength,guide);
    for (const {x,y,r,symbol,i} of depth) {
      if (!textures.has(symbol)) textures.set(symbol, sphere(markers[symbol][0]));
      const focused = selected === i;
      if (focused) {
        glow(g,x,y,r*1.6,AQUA,.54);
        ring(g,x,y,r+5,AQUA,1.3);
      }
      g.drawImage(textures.get(symbol),x-r,y-r,r*2,r*2);
      if ((focused || annotation) && (r>10 || focused)) {
        const tagged=spec.pairs?.some(pair=>pair.includes(i)) && (r>13 || focused);
        const size = cap(r*(tagged ? .48 : .52),10,20);
        label(g,tagged?symbol+(i+1):symbol,x,y+.018*r,ICE,'center',size);
      }
    }
    if (traces && spec.pairs) {
      for (const [set,c] of [[series[0],GOLD],[series.at(-1),AQUA]]) {
        set.forEach((coord,i)=>{
          const {x,y}=project(coord);
          ring(g,x,y,nodes[i].r,alpha(c,.6),.96);
        });
      }
    }
    if (frame.width>505 && zoom<1.25 && 1.4*k < box.w*.29) {
      const x = .079*frame.width, y = box.y+box.h;
      const dist = k > frame.width*.14 ? .5 : 1;
      line(g,x,y,x+k*dist,y,alpha(MUTED,.65));
      for(const u of [x,x+k*dist]) line(g,u,y-3,u,y+3,alpha(MUTED,.8));
      label(g,dist+' a₀',x+k*dist*.5,y-12,MUTED,'center',10);
    }
    if (opts.envelope && zoom<=1.15 && !opts.inlineGuide)
      label(g,frame.width>505?'Free-atom density guide':'Free atoms',frame.width*.925,box.y+box.h,MUTED,'right',10);
    g.restore();
    return nodes;
  }
  return {
    draw,
    pick(x,y) {
      const p = hit.find(a => Math.hypot(a.x-x,a.y-y) < a.r+5);
      return p ? {x:(p.i+.5)/hit.length,y:.25} : null;
    },
  };
}

export function moleculeBox(w,h) {
  const y=Math.max(21,h*.087);
  return {x:w*.09,y,w:w*.82,h:Math.max(20,h*.597-y)};
}

// A projected angle on screen depends on the camera. This separate scale
// measures the seven true torsional settings, independent of the view.
export function arcLegend(g, x, y, r, degrees) {
  const a = -TAU/4;
  g.save();
  g.translate(x,y);
  g.lineWidth = 1;
  for (let i=0; i<=6; i++) {
    const t = a + TAU*i/24;
    const l = i%3 ? 4 : 7;
    line(g,(r-l)*Math.cos(t),(r-l)*Math.sin(t),r*Math.cos(t),r*Math.sin(t),alpha(MUTED,.75));
  }
  g.beginPath();
  g.strokeStyle = AQUA;
  g.arc(0,0,r+2,a,a+degrees*TAU/360);
  g.stroke();
  label(g,degrees+'°',0,0,ICE,'center',11);
  g.restore();
}

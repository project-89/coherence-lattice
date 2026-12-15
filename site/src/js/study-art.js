// Mathematical illustrations for the margins of the study guide. The same
// points move between parametric curves. They carry no experimental data.
const { cos, sin, PI, sqrt } = Math;
const tau = 2*PI;
function point(topic, u, v, w) {
  const a = tau*u, b = tau*v, r = .51 + .38*v;
  switch (topic) {
    case 'maths':
      return [r*cos(a),r*sin(a),.52*(2*u-1)];
    case 'coherence':
      return [.75*cos(a)+.18*cos(7*a+b),.75*sin(a)+.18*sin(7*a+b),.26*sin(b+4*a)];
    case 'memory': {
      const t = 2*a + .42*v;
      const c = .56 + .23*cos(3*a) + .19*v;
      return [c*cos(t), c*sin(t), .38*sin(3*a+.86*v) + .12*v];
    }
    case 'space': {
      const t = 5*sqrt(u) + (w%3)*tau/3 + v*.74;
      return [sqrt(u)*cos(t), sqrt(u)*sin(t), .22*v*cos(2*t)];
    }
    case 'sound':
      return [.50*cos(2*a)+r*.52*cos(3*a+b*.13), .50*sin(2*a)-r*.52*sin(3*a+b*.13),.29*cos(5*a)];
    case 'life': {
      const t = a*4 + (w%5)*tau/5;
      return [u*cos(t)+.11*v*sin(t), u*sin(t)-.11*v*cos(t),.21*sin(t*5+v)*u];
    }
    case 'geometry':
      return [r*cos(a), r*sin(a),.50*sin(b*.62 + 3*a)];
    case 'proof': {
      const i = w%3;
      return [[r*cos(a),.24*v,r*sin(a)][i],[r*sin(a),r*cos(a),.24*v][i],[.24*v,r*sin(a),r*cos(a)][i]];
    }
    default:
      return [.47*sin(3*a)+.38*cos(2*a+.42*v), .43*sin(2*a+.42*v)+.43*cos(3*a),.31*sin(b+a)];
  }
}
export function illustrate(canvas, toggle, topic) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let moving = !reduce.matches, active = false, time = 0, frame, last = 0, fraction = 1;
  let seed = 368;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const dots = Array.from({ length: 11300 }, (_, i) => {
    const u = random(), v = (i%32)/31, w = Math.floor(random()*15);
    const p = point(topic, u, v, w);
    const grain = random()**5 * .073 + .003;
    return { u,v,w, p, start:p, end:p, dx:(random()-.5)*grain, dy:(random()-.5)*grain,
      size:i%67 ? .65 + random()*.76 : 2, alpha: .21 + random()*.58,
      color:v>.82 ? '#a9f6ed' : v>.71 ? '#56c5ce' : v>.32 ? '#f7bc6d' : '#ffe8b9' };
  });
  const stars = dots.slice(0,680).map(d => [random(),random(),d.size,random()*.5]);
  // Pre-render one soft halo to avoid thousands of gradient allocations.
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 36;
  const g = sprite.getContext('2d'), color=g.createRadialGradient(18,18,0,18,18,18);
  color.addColorStop(0,'#fffad4'); color.addColorStop(.14,'#ffb54290'); color.addColorStop(1,'#e08a2b00');
  g.fillStyle=color; g.fillRect(0,0,36,36);

  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight, scale = Math.min(devicePixelRatio, 2);
    if (!w || !h) return;
    if (canvas.width !== Math.round(w*scale) || canvas.height !== Math.round(h*scale)) {
      canvas.width = Math.round(w*scale); canvas.height = Math.round(h*scale);
    }
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle='#efffff';
    for (const [x,y,size,alpha] of stars) { ctx.globalAlpha=alpha;ctx.fillRect(w*x,h*y,size*.85,size*.85); }
    const m = Math.min(w,h)*.448;
    const turn = -.55+time*.105, c=cos(turn), s=sin(turn), lean = .55+.45*sin(time*.23);
    const ct=cos(lean), st=sin(lean);
    const f=fraction*fraction*(3-2*fraction);
    ctx.globalCompositeOperation = 'lighter';
    for (const d of dots) {
      if (d.p !== d.end) {
        for (let i=0;i<3;i++) d.p[i] = d.start[i]+f*(d.end[i]-d.start[i]);
        if (fraction === 1) d.p = d.end;
      }
      const x=d.p[0]+d.dx, y=d.p[1]+d.dy, z=d.p[2];
      const depth = st*y + ct*z, scale=m/(1.13-depth*.19);
      const X=w*.5+scale*(x*c-(y*ct-z*st)*s), Y=h*.52+scale*(x*s+(y*ct-z*st)*c);
      ctx.globalAlpha = d.alpha*(.75+.24*depth);
      ctx.fillStyle=d.color;
      ctx.fillRect(X,Y,d.size,d.size);
      if(d.size>1.8) ctx.drawImage(sprite,X-8,Y-8,18,18);
    }
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  }
  function tick(t) {
    if (!active || document.hidden || !moving) { last=0;frame=0;return; }
    const dt = last ? Math.min((t-last)/1000,.06) : .04;
    if(dt>=.032) { time+=dt; fraction=Math.min(1,fraction+1.15*dt); draw(); last=t; }
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    toggle.textContent=moving?'Pause':'Play';
    toggle.setAttribute('aria-label', moving?'Pause illustration':'Play illustration');
    if (!frame && active && moving && !document.hidden) frame=requestAnimationFrame(tick);
    if (!moving) { fraction=1; draw(); }
  }
  new ResizeObserver(draw).observe(canvas);
  new IntersectionObserver(([entry])=>{active=entry.isIntersecting;sync();}).observe(canvas);
  document.addEventListener('visibilitychange',sync);
  toggle.onclick=()=>{moving=!moving;sync();};
  reduce.addEventListener('change',()=>{moving=!reduce.matches;sync();});
  canvas.addEventListener('topic',({detail})=>{
    if (detail===topic) return;
    topic=detail;
    for (const d of dots) {
      d.start=d.p; d.p=d.start.slice(); d.end=point(topic,d.u,d.v,d.w);
    }
    fraction=0;sync();
  });
  draw();sync();
}

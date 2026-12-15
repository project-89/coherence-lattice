// A bookend to the opening valley. A deterministic print, drawn at display size.
const canvas = document.querySelector('#forest-light');
const ctx = canvas.getContext('2d');
const night = () => document.documentElement.dataset.theme !== 'light';
function draw() {
  let seed = 89;
  const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  const w = Math.max(600, 300 * canvas.clientWidth / canvas.clientHeight), h = 300, shore = 214;
  if (!Number.isFinite(w)) return;
  canvas.width = Math.round(Math.min(devicePixelRatio, 2) * canvas.clientWidth);
  canvas.height = Math.round(Math.min(devicePixelRatio, 2) * canvas.clientHeight);
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  const sky = ctx.createRadialGradient(w/2, 180, 8, w/2, 146, w*.45);
  const tones = night() ? ['#f8c991','#49777d','#234457','#091522'] : ['#ffe6ae','#b5dad4','#79b4c1','#acc6d2'];
  tones.forEach((c,i) => sky.addColorStop([0,.19,.52,1][i],c));
  ctx.fillStyle = sky;
  ctx.fillRect(0,0,w,h);
  function halo(x,y,r) {
    const g = ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#fff1abbd'); g.addColorStop(1,'#ffb95800');
    ctx.fillStyle=g; ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  halo(w/2,126,80);
  ctx.fillStyle = '#fff6cd';
  ctx.beginPath(); ctx.arc(w/2,126,21,0,Math.PI*2); ctx.fill();
  for (let i=0; i<500; i++) ctx.fillRect(random()*w,random()*170,1,random()*1.5);
  const fir = (x,y,size) => {
    ctx.fillRect(x-size*.009,y-size,size*.018,size);
    ctx.beginPath();
    for (const sign of [1,-1]) {
      ctx.moveTo(x,y-size);
      for(let i=0; i<38; i++) {
        const k = i/38, breadth = sign * k * size * (.08 + .11 * random());
        ctx.lineTo(x+breadth,y-size+k*size*.92);
        ctx.lineTo(x+breadth*.53,y-size+k*size*.87);
      }
    }
    ctx.lineTo(x,y); ctx.fill();
  };
  const palette = night() ? ['#4c7076','#315462','#19384b','#0c2535','#081825'] : ['#79a39f','#568b92','#327482','#205462','#123c49'];
  palette.forEach((color,i) => {
    ctx.fillStyle=color;
    for(let x=0;x<w;x+=1) {
      const d=Math.abs(2*x/w-1);
      const incline=Math.max(0,d-.135*i);
      const y=179+i*8 - incline*(61+14*i+16*Math.sin(x*.023+i*4)+14*Math.cos(x*.014+i)) - 3*random();
      ctx.fillRect(x,y,1.2,shore-y);
      if(y < shore-1 && random()<.42) fir(x,y+2,3+random()*incline*(8+i*i*14));
    }
  });
  // Mirrored strips break into smaller glints in the distance.
  const scale=canvas.height/h;
  for(let i=0;i<(h-shore)*scale;i++) {
    const t=i/scale;
    ctx.globalAlpha=.67;
    ctx.drawImage(canvas,0, Math.floor((shore-t)*scale)-1,canvas.width,1,(random()-.5)*(5+.6*t),shore+t,w,1.15/scale);
  }
  for(let i=0;i<1100;i++){
    const y=random()*(h-shore), x=(random()+random()-1)*(40+y*1.6);
    ctx.globalAlpha=random()*.85;
    ctx.fillStyle='#fff1c5';ctx.fillRect(w/2+x,shore+y,1+random()*y*.14,.65);
  }
  ctx.globalAlpha=1;
  for(let i=0;i<85;i++){
    const x=random()*w, y=135+random()*110;
    if(Math.abs(x-w/2)<w*.16) continue;
    halo(x,y,3+random()*7);ctx.fillStyle='#fff2b2';ctx.fillRect(x-1,y-1,2,2);
  }
}
new ResizeObserver(draw).observe(canvas);
new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

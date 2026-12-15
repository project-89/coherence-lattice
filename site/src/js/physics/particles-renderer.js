import {WIDTH, HEIGHT, sample} from './particles-model.js';

const W=WIDTH-1, H=HEIGHT-1;
const TAU=Math.PI*2;
const ink='#071523', ice='#91e9ec', gold='#ffdb9f';

// The light is a false-colour image of the field. The fine lines are
// equal-phase contours. Cartesian interpolation keeps the branch cut invisible.
// The edge gradients reuse the same four sites as the interpolated value.
export function paintField(f, data, width, height) {
  let o=0;
  const {u,v,du,dv}=f;
  for(let j=0;j<height;j++){
    const y=H*(j+0.5)/height, row=Math.floor(y), dy=y-row;
    for(let i=0;i<width;i++){
      const x=W*(i+0.5)/width, col=Math.floor(x), dx=x-col;
      const p=row*WIDTH+col, q=p+WIDTH;
      const u0=u[p]+dx*(u[p+1]-u[p]), u1=u[q]+dx*(u[q+1]-u[q]);
      const v0=v[p]+dx*(v[p+1]-v[p]), v1=v[q]+dx*(v[q+1]-v[q]);
      const a=u0+dy*(u1-u0), b=v0+dy*(v1-v0);
      const ux=(1-dy)*(u[p+1]-u[p])+dy*(u[q+1]-u[q]), uy=u1-u0;
      const vx=(1-dy)*(v[p+1]-v[p])+dy*(v[q+1]-v[q]), vy=v1-v0;
      const g2=ux*ux+uy*uy+vx*vx+vy*vy;
      const dv0=dv[p]+dx*(dv[p+1]-dv[p]), dv1=dv[q]+dx*(dv[q+1]-dv[q]);
      const du0=du[p]+dx*(du[p+1]-du[p]), du1=du[q]+dx*(du[q+1]-du[q]);
      const aDot=du0+dy*(du1-du0), bDot=dv0+dy*(dv1-dv0);
      const r2=a*a+b*b;
      const speed2=aDot*aDot+bDot*bDot;
      const phase=Math.atan2(b,a);
      const gx=a*vx-b*ux, gy=a*vy-b*uy;
      const slope=Math.sqrt(gx*gx+gy*gy)/(0.045+r2);
      const spread=Math.min(1,0.38*(width/W)*slope);
      const lum=Math.sqrt(g2+speed2);
      const bend=lum/(lum+0.075);
      const motion=Math.min(1,Math.sqrt(speed2)*7);
      // Fixed phase intervals, with a local line width in mesh units.
      const stripe=(phase/TAU)*32+0.5;
      const dist=Math.abs(stripe-Math.round(stripe))/(0.11+4*slope);
      const filament=1/(1+100*dist*dist);
      const halo=1/(1+6*dist*dist);
      const core=Math.max(0,1-r2);
      const hollow=Math.max(0,1-r2*4);
      const ridge=0.5-0.5*Math.cos(8*phase);
      const light=1.17*bend*(0.24+ridge*0.26)+
        Math.min(1,0.5*bend+spread)*(0.43*filament+0.38*halo)+
        motion*0.41+core*0.35;
      const intensity=light*(1-hollow*0.9);
      data[o++]=7+intensity*(20+78*intensity)+motion*27;
      data[o++]=21+intensity*(121+45*intensity)+core*13;
      data[o++]=35+intensity*(171+13*intensity);
      data[o++]=255;
    }
  }
}

function disc(c,x,y,r,colour) {
  c.fillStyle=colour;
  c.beginPath(); c.arc(x,y,r,0,TAU); c.fill();
}

function ring(c,x,y,r,colour,width=1) {
  c.lineWidth=width; c.strokeStyle=colour;
  c.beginPath(); c.arc(x,y,r,0,TAU); c.stroke();
}

function hand(c, x, y, length, phase, colour, stroke) {
  const x1=x+length*Math.cos(phase), y1=y-length*Math.sin(phase);
  c.lineCap='round'; c.strokeStyle=colour; c.lineWidth=stroke;
  c.beginPath(); c.moveTo(x,y); c.lineTo(x1,y1); c.stroke();
  disc(c,x1,y1,stroke*1.45,colour);
}

// Equal angular intervals of the spatial contour. Interpolation is over
// unwrapped phase, avoiding the artificial reversal at the negative real axis.
export function loopReading(loop, fraction) {
  const a=loop.angles;
  if(!a || loop.charge===null) return null;
  const step=fraction*(a.length-1), i=Math.min(Math.floor(step),a.length-2);
  const angle=a[i]+(step-i)*(a[i+1]-a[i]);
  return {angle,turns:(angle-a[0])/TAU};
}

function drawMeter(c,loop,progress) {
  const w=184, m=w/2, r=67;
  c.clearRect(0,0,w,w);
  const value=loopReading(loop,progress);
  ring(c,m,m,r+9,'#7198b544');
  for(let i=0;i<60;i++) {
    const theta=TAU*i/60;
    const size=i%15===0?8:i%5===0?4:1.6;
    c.beginPath();
    c.moveTo(m+(r+9)*Math.cos(theta),m-(r+9)*Math.sin(theta));
    c.lineTo(m+(r+9-size)*Math.cos(theta),m-(r+9-size)*Math.sin(theta));
    c.lineWidth=i%15===0?1.5:1;
    c.strokeStyle=i%15===0?'#9cbacb':'#577793';
    c.stroke();
  }
  if(!value) {
    c.fillStyle=gold; c.textAlign='center'; c.font='14px system-ui';
    c.fillText('Move the loop',m,m+4);
    return;
  }
  const a=loop.angles, angle=value.angle;
  // Trace the whole sampled path up to the cursor, including backtracking.
  const stop=Math.floor(progress*(a.length-1));
  c.lineWidth=4;
  c.strokeStyle='#91e9ec9c';
  c.beginPath();
  for(let i=0;i<=stop;i++) c.lineTo(m+r*Math.cos(a[i]),m-r*Math.sin(a[i]));
  c.lineTo(m+r*Math.cos(angle),m-r*Math.sin(angle)); c.stroke();
  c.setLineDash([3,4]);
  hand(c,m,m,r,a[0],ice,1.6);
  c.setLineDash([]);
  c.shadowBlur=16; c.shadowColor='#fcbd62';
  hand(c,m,m,r,angle,gold,3.3);
  c.shadowBlur=0;
  disc(c,m,m,7,ink);
  ring(c,m,m,6,gold,1.5);
  disc(c,m,m,1.9,gold);
}

export function renderer(canvas, meter) {
  const raster=document.createElement('canvas');
  const bg=document.createElement('canvas');
  const c=canvas.getContext('2d'), dial=meter.getContext('2d');
  const rc=raster.getContext('2d'), bc=bg.getContext('2d');
  let d, image, small, unit;
  const point=[0,0];
  function resize() {
    const box=canvas.getBoundingClientRect();
    if(box.width<1) return;
    small=box.width<490;
    d=Math.min(2,window.devicePixelRatio||1);
    unit=box.width/W;
    canvas.width=bg.width=Math.round(box.width*d);
    canvas.height=bg.height=Math.round(box.width*d*H/W);
    meter.width=meter.height=Math.round(184*d);
    dial.setTransform(d,0,0,d,0,0);
    raster.width=small?429:572;
    raster.height=small?273:364;
    image=rc.createImageData(raster.width,raster.height);
  }

  function backdrop(f,cores) {
    if(!image) return;
    paintField(f,image.data,raster.width,raster.height);
    rc.putImageData(image,0,0);
    bc.setTransform(1,0,0,1,0,0);
    bc.drawImage(raster,0,0,bg.width,bg.height);
    bc.setTransform(d,0,0,d,0,0);
    const gap=small?7:5;
    for(let j=-Math.floor(0.44*H/gap);j<=0.44*H/gap;j++) {
      for(let i=-Math.floor(0.48*W/gap);i<=0.48*W/gap;i++) {
        const x=W/2+i*gap,y=H/2+j*gap;
        sample(f,x,y,point);
        const len=Math.hypot(point[0],point[1]);
        if (len<0.21) continue;
        const xv=x*unit, yv=y*unit;
        bc.globalAlpha=0.21+0.26*Math.min(1,Math.abs(1-point[0])+Math.abs(point[1])*0.8);
        const phi=Math.atan2(point[1],point[0]);
        const l=unit*gap*0.33*len;
        hand(bc,xv-l*0.5*Math.cos(phi),yv+l*0.5*Math.sin(phi),l,phi,'#d5faff',small?0.78:1.08);
      }
    }
    bc.globalAlpha=1;
    for(const core of cores) {
      const x=core.x*unit,y=core.y*unit;
      bc.shadowColor=ice; bc.shadowBlur=12;
      disc(bc,x,y,small?4:5,ink);
      bc.shadowBlur=0;
      ring(bc,x,y,small?3.5:5,ice,1.2);
    }
  }

  function draw(probe,loop,progress) {
    if(!image) return;
    const x=probe.x*unit, y=probe.y*unit, r=probe.r*unit;
    c.setTransform(1,0,0,1,0,0);
    c.drawImage(bg,0,0);
    c.setTransform(d,0,0,d,0,0);
    ring(c,x,y,r,'#020e1e8c',4);
    ring(c,x,y,r,'#ffdb9f94',1.3);
    c.strokeStyle=gold; c.lineWidth=2.2;
    c.beginPath(); c.arc(x,y,r,0,-TAU*progress,true); c.stroke();
    const reading=loopReading(loop,progress);
    const count=r>88?16:r>54?10:0;
    if(reading) for(let i=0;i<count;i++){
      const a=TAU*i/count;
      const px=x+r*Math.cos(a), py=y-r*Math.sin(a);
      disc(c,px,py,7,'#071523e8');
      hand(c,px,py,5,loopReading(loop,i/count).angle,ice,1.25);
    }
    const theta=progress*TAU;
    const px=x+r*Math.cos(theta), py=y-r*Math.sin(theta), radius=small?11:16;
    c.shadowColor='#ffbd52'; c.shadowBlur=14;
    disc(c,px,py,radius,ink); c.shadowBlur=0; ring(c,px,py,radius,gold,1.5);
    if(reading) hand(c,px,py,radius*0.76,reading.angle,gold,2);
    else disc(c,px,py,2,gold);
    drawMeter(dial,loop,progress);
  }
  resize();
  return {draw,backdrop,resize};
}

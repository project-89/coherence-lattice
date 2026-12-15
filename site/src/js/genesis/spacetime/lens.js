import {critical} from '../../physics/black-holes-model.js';
import {clamp,mix,tau,randomStream} from './shared.js';

// For a distant camera every impact belongs to a single orbital plane.
// Rotate the Schwarzschild solution onto that plane *after* integration.
// Values 0, 1, 2 store inverse radius at φ, φ+π and φ+2π. Value 3 stores
// the outgoing asymptote. This makes both views possible without integrating
// a million nearly identical orbits at every camera move.
// Keep the texture inside the WebGL2 minimum size and include rays from
// the peripheral sky even on a wide, zoomed-out display.
export const WIDTH=2048, SEGMENTS=128, CENTER=512;
const delta=Math.PI/SEGMENTS, h=delta/2;
const acc=u=>u*(1.5*u-1);
function fillOrbit(out,i,b) {
  let u=0,v=1/b,phi=0,escaped=-1,stopped=false;
  for(let j=0;j<=12*SEGMENTS;j++) {
    if (j<=3*SEGMENTS) {
      const k=j%SEGMENTS, turn=Math.floor(j/SEGMENTS);
      if(turn<3)out[4*(i+WIDTH*k)+turn]=u;
      if(!k&&turn>0)out[4*(i+WIDTH*SEGMENTS)+turn-1]=u;
    }
    // Two RK4 stages per angular sample. Continue to the true outgoing
    // asymptote even if it is beyond all three thin-disk intersections.
    if(stopped){
      if(j>=3*SEGMENTS)break;
      continue;
    }
    for(let k=0;k<2;k++){
      const a=acc(u), v2=v+h*a/2;
      const d=acc(u+h*v/2),v3=v+h*d/2;
      const e=acc(u+h*v2/2),v4=v+h*e;
      const f=acc(u+h*v3);
      const next=u+h/6*(v+2*v2+2*v3+v4);
      if(next>=1||next<=0) {
        if(next<=0)escaped=phi+h*u/(u-next);
        // Padding with the horizon value avoids a fictitious second
        // crossing of the outer disk under linear interpolation.
        u=next>=1?1:0;
        stopped=true;
        break;
      }
      u=next;v+=h/6*(a+2*d+2*e+f);
      phi+=h;
    }
  }
  for(let k=0;k<=SEGMENTS;k++)out[4*(i+WIDTH*k)+3]=escaped;
}

let orbits;
export function transferTable() {
  if(orbits)return orbits;
  const table=new Float32Array(WIDTH*(SEGMENTS+1)*4);
  for(let i=0;i<WIDTH;i++) {
    const d=(i-CENTER)/CENTER;
    // A cubic radial grid concentrates rays near the critical curve.
    const b=critical*(1+(i<CENTER?1:2.5)*d*d*d);
    fillOrbit(table,i,Math.max(.001,b));
  }
  return orbits=table;
}

export function orbitSample(table,b,phi,out) {
  const d=b/critical-1;
  const tx=clamp(CENTER*(1+Math.cbrt(d<0?d:.4*d)),0,WIDTH-1);
  const ty=clamp(phi/delta,0,SEGMENTS);
  const i=Math.min(WIDTH-2,Math.floor(tx)),j=Math.min(SEGMENTS-1,Math.floor(ty));
  const ix=4*(i+j*WIDTH),iy=ix+WIDTH*4;
  for(let k=0;k<4;k++){
    out[k]=mix(mix(table[ix+k],table[ix+4+k],tx-i),
      mix(table[iy+k],table[iy+4+k],tx-i),ty-j);
  }
  return out;
}

// View at infinity. x and y are impact coordinates in Schwarzschild radii.
// Tilt is elevation above the disk. Looking from +z with disk normal +y,
// L_y / E for the FORWARD photon is −x cos(tilt).
export function diskIntersection(x,y,tilt,table=transferTable()) {
  const b=Math.hypot(x,y),sa=Math.sin(tilt),ca=Math.cos(tilt);
  if(b===0)return {b,phi:0,hits:[],asymptote:null};
  const phi=Math.atan2(sa,-y*ca/b),sample=orbitSample(table,b,phi,[]);
  const hits=[];
  for(let i=0;i<3;i++) {
    const u=sample[i];
    if(u>1/15&&u<=1/3)hits.push({order:i,r:1/u,shift:Math.sqrt(1-1.5*u)/(1+x*ca*Math.sqrt(.5*u*u*u))});
  }
  return {b,phi,hits,asymptote:b>critical?sample[3]:null};
}

export function camera(p,info) {
  const {width:w,height:h,zoom=1,yaw=0,pitch=0}=info;
  return {
    w,h,unit:Math.min(w*.106,h*.083)*zoom,
    tilt:clamp(p.tilt*Math.PI/180+pitch,.012,Math.PI/2-.002),yaw,
    shift:info.view==='shift',exposure:p.exposure,emission:p.emission
  };
}

// Seeded periodic plasma and a sky of invented stars. The texture never
// enters any observable or geodesic. Bilinear sampling works on Canvas too.
export const SKY_W=2048,SKY_H=1024,NOISE=256;
export function makeTextures(seed) {
  const rng=randomStream(seed);
  const noise=Uint8Array.from({length:NOISE*NOISE},()=>256*rng());
  const sky=new Uint8Array(SKY_W*SKY_H*4);
  const add=(x,y,intensity,r,g,b)=>{
    const i=((x&(SKY_W-1))+y*SKY_W)*4;
    sky[i]=Math.min(255,sky[i]+intensity*r);
    sky[i+1]=Math.min(255,sky[i+1]+intensity*g);
    sky[i+2]=Math.min(255,sky[i+2]+intensity*b);
    sky[i+3]=255;
  };
  // Right ascension wraps. Painting in the latitude sine measure prevents
  // a pole from appearing as a bogus star cluster when the view turns.
  for(let n=0;n<47000;n++){
    const x=Math.floor(rng()*SKY_W),y=Math.floor(SKY_H*(.5+Math.asin(2*rng()-1)/Math.PI));
    const hot=rng(),mag=rng()**7,brightness=14+mag*195;
    const r=hot>.7?1:.65,g=.82,b=hot>.7?.61:1;
    if(mag>.8){
      for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)add(x+i,y+j,brightness*.20*Math.exp(-.92*(i*i+j*j)),r,g,b);
    }
    add(x,y,brightness,r,g,b);
  }
  return {noise,sky,seed};
}

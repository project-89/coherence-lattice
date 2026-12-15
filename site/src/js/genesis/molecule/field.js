import {surface,turn} from '../matter/art.js';
import {cap} from '../matter/physics.js';

// Orthographic camera. The molecular plane can turn in three dimensions,
// but clicks and their replay are stored in a fixed laboratory coordinate
// system. A nearly edge-on plane cannot be picked unambiguously.
export const REACH=13;
export function geometry(x,{width:w,height:h,yaw=0,pitch=0,zoom=1,view}) {
  const orbit=view==='flight';
  const roll=.095+.80*cap((1.34-w/h)/1.06);
  const transform=turn(orbit?yaw+.23:0,orbit?pitch+.18:0,roll);
  const centres=[0,2,4].map(i=>transform(x[i],x[i+1],0));
  const width=Math.max(...centres.map(q=>Math.abs(q[0])));
  const height=Math.max(...centres.map(q=>Math.abs(q[1])));
  const scale=Math.min(w/(width*2+(orbit?3.55:4.2)),h/(height*2+(orbit?3.42:4.05)),
    w/6.4,h/4.2)*(orbit?zoom:1);
  const screen=p=>[w*.5+scale*p[0],h*.5-scale*p[1]];
  const project=(x,y)=>screen(transform(x,y,0));
  const [a,b]=transform(1,0,0), [c,d]=transform(0,1,0);
  const det=a*d-b*c;
  const pick=(i,j)=>{
    if(Math.abs(det)<.08) return null;
    const u=(i-.5)*w/scale,v=(.5-j)*h/scale;
    const x=(d*u-c*v)/det,y=(a*v-b*u)/det;
    if(Math.max(Math.abs(x),Math.abs(y))>REACH) return null;
    return {x:.5+x/(2*REACH),y:.5+y/(2*REACH)};
  };
  return {centres,scale,project,pick,screen};
}

function opticalTable() {
  // Signed gain and depletion. Equal magnitudes have equal log scaling.
  const output=[];
  for(let k=-1024;k<=1024;k++) {
    const t=Math.abs(k)/1024;
    let contour=0;
    for(const level of [.001,.005,.02,.075]) {
      const distance=(Math.log1p(480*level)/4.5-t)*130;
      contour=Math.max(contour,1/(1+distance*distance));
    }
    const v=k>0?[4+105*t**2,66+230*t,88+150*t]:[112+184*t,28+158*t**1.5,37+37*t];
    output.push(v.map((c,i)=>[4,11,21][i]+c*t**.68+contour*45));
  }
  return output;
}

// A signed section on the plane, and a peak projection when WebGL2 is
// unavailable. Both use a radial table for the single contracted 1s. Numerical
// point readings evaluate the original contraction directly in double precision.
export function software(terms) {
  const pane=surface(1,1), ctx=pane.getContext('2d'), colours=opticalTable();
  const radial=new Float64Array(32769);
  for(let i=0;i<radial.length;i++)
    for(const [a,c] of terms) radial[i]+=c*Math.exp(-a*i/512);
  const chi=r2=>{
    const t=r2*512;
    if(t>=32768)return 0;
    const i=t|0;
    return radial[i]+(t-i)*(radial[i+1]-radial[i]);
  };
  let image;
  return (g,frame,P,level,{width:w,height:h,playing,dpr=1,view})=>{
    const flat=view==='density';
    const max=flat?(playing?168000:815000):(playing?33800:155000);
    const ratio=Math.min(dpr,Math.sqrt(max/(w*h)));
    const W=Math.round(w*ratio),H=Math.round(h*ratio);
    if(!image || pane.width!==W || pane.height!==H) {
      pane.width=W;pane.height=H;image=ctx.createImageData(W,H);
    }
    const {data}=image;
    const {centres:[a,b,c],scale:k}=frame;
    const [aa,ab,ac,,bb,bc,,,cc]=P;
    const density=(i,j,l)=>aa*i*i+bb*j*j+cc*l*l+2*(ab*i*j+ac*i*l+bc*j*l);
    const step=playing ? .20 : .096;
    const zMax=Math.max(a[2],b[2],c[2])+3.5,zMin=Math.min(a[2],b[2],c[2])-3.5;
    for(let j=0;j<H;j++) for(let i=0;i<W;i++) {
      const x=((i+.5)/W-.5)*w/k, y=(.5-(j+.5)/H)*h/k;
      const A=(x-a[0])**2+(y-a[1])**2;
      const B=(x-b[0])**2+(y-b[1])**2;
      const C=(x-c[0])**2+(y-c[1])**2;
      const offset=4*(j*W+i);
      if(flat) {
        const f=chi(A),h=chi(B),m=chi(C);
        const v=density(f,h,m)-(f*f+h*h+m*m);
        const t=Math.min(1024,Math.round(1024*Math.log1p(480*Math.abs(v))/4.5));
        const rgb=colours[1024+(v<0?-t:t)];
        data[offset]=rgb[0];data[offset+1]=rgb[1];data[offset+2]=rgb[2];
      } else {
        let value=0;
        if(Math.min(A,B,C)<12.25) for(let z=zMin;z<=zMax;z+=step) {
          value=Math.max(value,density(chi(A+(z-a[2])**2),chi(B+(z-b[2])**2),chi(C+(z-c[2])**2)));
        }
        const t=cap(Math.log1p(380*Math.max(0,value-.00045))/5.25);
        const edge=cap(1-Math.abs(value/level-1)*cap(k*ratio*.45,2,15));
        data[offset]=5+70*t+164*t**6+126*edge;
        data[offset+1]=10+247*t**1.45+116*edge;
        data[offset+2]=21+223*Math.sin(t*1.9)+74*edge;
      }
      data[offset+3]=255;
    }
    ctx.putImageData(image,0,0);
    g.drawImage(pane,0,0,w,h);
  };
}

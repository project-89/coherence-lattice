import {TAU,clamp,wrap,inspect,departed} from './ocean-model.js';

// A software point renderer works without WebGL. Project each lattice site,
// accumulate the light of overlapping points, then diffuse copies of that
// image at two scales. No scene data ever flows back into the integrator.
const BINS=8192, MASK=BINS-1, angleScale=BINS/TAU;
const height=new Float32Array(BINS), red=height.slice(),green=height.slice(),blue=height.slice();

for(let i=0;i<BINS;i++){
  const a=i/angleScale, c=Math.cos(a);
  const crest=(.5+.5*c)**18;
  const line=(.5+.5*Math.cos(a+.6))**65;
  const col=(.5+.5*Math.cos(a-1.3))**2;
  height[i]=c;
  red[i]=7+11*col+190*crest+62*line;
  green[i]=29+91*col+32*crest+184*line;
  blue[i]=54+85*col-59*crest+145*line;

}

function buffer(){
  return document.createElement('canvas');
}

function spot(c,x,y,r,colour){
  c.fillStyle=colour;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}
function ring(c,x,y,r,colour,width=1){
  c.strokeStyle=colour;c.lineWidth=width;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();
}
function line(c,x,y,X,Y,colour,width=1){
  c.strokeStyle=colour;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
}

function dial(c,x,y,r,theta,selected){
  const ink='#061424',glow=selected?'#ffdb9f':'#91e9ec';
  spot(c,x,y,r,ink);
  ring(c,x,y,r,selected?glow:'#65bad394',selected?1.6:1);
  if(r>10){
    ring(c,x,y,r*.8,'#48728b66');
    for(let i=0;i<4;i++){
      const s=Math.sin(i*TAU/4)*r,t=Math.cos(i*TAU/4)*r;
      line(c,x+.9*s,y+.9*t,x+s,y+t,'#abd5e6',1);
    }
  }
  const X=x+.8*r*Math.cos(theta),Y=y-.8*r*Math.sin(theta);
  line(c,x,y,X,Y,glow,Math.max(1.1,r*.09));
  spot(c,X,Y,Math.max(1.25,r*.16),glow);
  if(r>12)spot(c,x,y,r*.11,glow);
}

export function render(canvas) {
  const c=canvas.getContext('2d',{alpha:false});
  const layer=buffer(), raster=layer.getContext('2d');
  const map=buffer(), pixels=map.getContext('2d');
  let mapImage;
  const bloom=buffer(), glow=bloom.getContext('2d');
  const mist=buffer(), air=mist.getContext('2d');
  let w,h,sw,sh,image,scale,sky,xs,ys,local;
  function resize(){
    const box=canvas.getBoundingClientRect();
    if(!box.width || !box.height) return;
    const ratio=Math.min(2,Math.max(devicePixelRatio||1,Math.sqrt(1160000/(box.width*box.height))),Math.sqrt(1950000/(box.width*box.height)));
    const W=Math.round(box.width*ratio),H=Math.round(box.height*ratio);
    if(w===W && h===H)return;
    w=canvas.width=W;h=canvas.height=H;
    scale=w/box.width;
    sw=layer.width=w;sh=layer.height=h;
    bloom.width=Math.ceil(w/4);bloom.height=Math.ceil(h/4);
    mist.width=Math.ceil(w/16);mist.height=Math.ceil(h/16);
    image=raster.createImageData(w,h);
    sky=c.createRadialGradient(w*.56,h*.58,0,w*.56,h*.58,.59*Math.max(w,h));
    sky.addColorStop(0,'#082235');sky.addColorStop(.56,'#061829');sky.addColorStop(1,'#030c18');
  }
  // Bilinear footprint for a subpixel point. Every call contributes to the
  // raster. Individual points need not occupy separate display pixels.
  function splat(data,q,t,r,g,b){
    data[q]+=t*r;data[q+1]+=t*g;data[q+2]+=t*b;data[q+3]=255;
  }
  // One texel per site. Difference must not vary with the perspective,
  // speed texture, point overlap or bloom of the tilted camera.
  function overhead(pair,view) {
    const {n,live,fixed}=pair,phase=view.arm==='fixed'?fixed.phase:live.phase;
    const diff=view.arm==='difference';
    if(mapImage?.width!==n) {
      map.width=map.height=n;
      mapImage=pixels.createImageData(n,n);
    }
    const data=mapImage.data;
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const p=i+j*n,q=4*p;
      xs[p]=w*(.04+.92*(i+.5)/n);
      ys[p]=h*(.18+.64*(j+.5)/n);
      if(diff){
        const gap=Math.abs(wrap(live.phase[p]-fixed.phase[p]));
        const mag=Math.sqrt(gap/(gap+.028));
        data[q]=8+227*mag;
        data[q+1]=22+41*mag+152*Math.sqrt(gap/Math.PI);
        data[q+2]=41+65*mag;
      }else{
        const bin=Math.round(phase[p]*angleScale)&MASK;
        data[q]=red[bin];data[q+1]=green[bin];data[q+2]=blue[bin];
      }
      data[q+3]=255;
    }
    pixels.putImageData(mapImage,0,0);
    c.imageSmoothingEnabled=n>w*.92||n>h*.64;
    c.drawImage(map,.04*w,.18*h,.92*w,.64*h);
    c.imageSmoothingEnabled=true;
    return n*n;
  }
  function mark(view){
    if(view.mark){
      const x=xs[view.focus],y=ys[view.focus];
      ring(c,x,y,scale*10,'#031425',4*scale);
      ring(c,x,y,scale*10,'#fff3cf',1.5*scale);
      spot(c,x,y,scale*2,'#fff');
    }
    local=null;
  }
  function surface(pair,view) {
    const {n,live,fixed}=pair;
    const phase=view.arm==='fixed'?fixed.phase:live.phase;
    const rr=red,gg=green,bb=blue;
    const data=image.data; data.fill(0);
    let submitted=0;
    if(xs?.length!==phase.length){
      xs=new Float32Array(phase.length);ys=new Float32Array(phase.length);
    }
    if(view.flat || view.arm==='difference'){
      const count=overhead(pair,view);mark(view);return count;
    }
    const step=sw/n, area=sw*sh/(n*n);
    const large=n<=64;
    const exposure=clamp(.42*Math.sqrt(area),.1,1.88);
    const R=clamp(Math.floor(.11*step),1,5);
    for(let j=0;j<n;j++){
      const t=(j+.5)/n,v=.68*t/(1-.32*t);
      const yBase=sh*(.21+.60*v);
      const lift=sh*(.038+.058*v);
      const width=sw*(.68+.295*v);
      const intensity=exposure*(.65+.73*v);
      for(let i=0;i<n;i++){
        const p=i+j*n, u=(i+.5)/n-.5;
        const bin=Math.round(phase[p]*angleScale)&MASK;
        const x=sw*.5+u*width;
        const y=yBase-lift*height[bin]+.037*sh*u;
        xs[p]=x;ys[p]=y;
        const value=intensity*(.96+.56*pair.texture[p]);
        const r=value*rr[bin],g=value*gg[bin],b=value*bb[bin];
        const a=x|0,d=y|0;
        if(a<0 || a>=sw-1 || d<0 || d>=sh-1)continue;
        submitted++;
        const q=4*(a+d*sw),lx=x-a,ly=y-d;
        splat(data,q,(1-lx)*(1-ly),r,g,b);
        splat(data,q+4,lx*(1-ly),r,g,b);
        splat(data,q+4*sw,(1-lx)*ly,r,g,b);
        splat(data,q+4*sw+4,lx*ly,r,g,b);
        if(large)for(let dy=-R;dy<=R;dy++)for(let dx=-R;dx<=R;dx++){
          if((!dx&&!dy)||a+dx<0||a+dx>=sw||d+dy<0||d+dy>=sh)continue;
          const power=1/(1+5*(dx*dx+dy*dy)/(R*R));
          splat(data,q+4*(dx+dy*sw),power,r,g,b);
        }
      }
    }
    raster.putImageData(image,0,0);
    glow.globalCompositeOperation='copy'; glow.imageSmoothingQuality='medium';
    glow.drawImage(layer,0,0,bloom.width,bloom.height);
    air.globalCompositeOperation='copy';air.imageSmoothingQuality='medium';
    air.drawImage(bloom,0,0,mist.width,mist.height);
    c.globalCompositeOperation='lighter';
    c.globalAlpha=.66;c.drawImage(mist,0,0,w,h);
    c.globalAlpha=.55;c.drawImage(bloom,0,0,w,h);
    c.globalAlpha=.95;c.drawImage(layer,0,0);
    c.globalCompositeOperation='source-over';c.globalAlpha=1;
    mark(view);
    return submitted;
  }
  function neighbourhood(pair,view){
    const {n,live,fixed}=pair;
    const target=view.focus,f=view.arm==='fixed'?fixed:live;
    const column=target%n,row=Math.floor(target/n);
    const pitch=Math.max(33,Math.min(w/scale/10,h/scale*.075));
    const cols=Math.min(n,Math.max(3,Math.floor(w/scale*.91/pitch)));
    // Reserve the top strip for the selected link and audio controls.
    const windowH=h/scale*.80;
    const rows=Math.min(n,Math.max(2,Math.floor((windowH-96)/pitch)));
    const start=clamp(column-(cols>>1),0,n-cols),top=clamp(row-(rows>>1),0,n-rows);
    const X=(w/scale-(cols-1)*pitch)/2,Y=(h/scale+36-(rows-1)*pitch)/2;
    local={pitch,cols,rows,start,top,X,Y,n};
    c.save();c.scale(scale,scale);c.lineCap='round';
    const link=inspect(f,target);
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const p=start+i+(j+top)*n,x=X+i*pitch,y=Y+j*pitch;
      const strong=Math.min(link.index,link.other)===p;
      if(i<cols-1)line(c,x,y,x+pitch,y,strong?'#ffdb9f':'#679abc88',Math.max(.4,2.2*f.east[p]));
      if(j<rows-1)line(c,x,y,x,y+pitch,'#679abc88',Math.max(.4,2.2*f.south[p]));
    }
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const p=start+i+(j+top)*n,x=X+i*pitch,y=Y+j*pitch;
      if(pair.scene==='level' && view.arm!=='difference' && departed(f.phase[p],pair.uniformPhase)){
        spot(c,x,y,pitch*.436,'#ffc67a2e');
        ring(c,x,y,pitch*.427,'#ffd492',1.55);
      }
      dial(c,x,y,.31*pitch,f.phase[p],p===target);
      if(view.arm==='difference') {
        const a=fixed.phase[p];
        line(c,x,y,x+.32*pitch*Math.cos(a),y-.32*pitch*Math.sin(a),'#ff887d',2);
      }
    }
    c.restore();
    return cols*rows;
  }
  function draw(pair,view) {
    if(!w)return;
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    return view.zoom?neighbourhood(pair,view):surface(pair,view);
  }
  function nearest(x,y){
    if(local) {
      const {pitch,cols,rows,start,top,X,Y,n}=local;
      return start+clamp(Math.round((x-X)/pitch),0,cols-1)+n*(top+clamp(Math.round((y-Y)/pitch),0,rows-1));
    }
    // Pick the projected site under the pointer. Folded waves may overlap.
    x*=scale;y*=scale;
    let best=Infinity,q=0;
    for(let i=0;i<xs.length;i++){
      const d=(xs[i]-x)**2+(ys[i]-y)**2;
      if(d<best) {best=d;q=i;}
    }
    return q;
  }
  resize();
  return {draw,resize,nearest};
}

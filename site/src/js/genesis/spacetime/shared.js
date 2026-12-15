// The public registry and these source files share the same Foundation pin.
const rev='b107e4a45491b6edac783beb133bed789a19843d';
export function proof(module,name,note,rung=2) {
  const dir=rung===2?'Rung2_Matter_3D':'Rung0_Substrate';
  return {decl:'Foundation.Rung'+rung+'.'+module+'.'+name,note,
    file:'Foundation/'+dir+'/'+module+'.lean',rev,repo:'foundation'};
}

export async function loadData(path) {
  const root=import.meta.url.startsWith('file:')?'../../../../public/data/':'../../../data/';
  const url=new URL(root+path,import.meta.url);
  if(url.protocol==='file:') {
    const {readFile}=await import('node:fs/promises');
    return JSON.parse(await readFile(url,'utf8'));
  }
  const res=await fetch(url);
  if(!res.ok)throw new Error('Could not load '+path);
  return res.json();
}

export const tau=2*Math.PI;
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const mix=(x,y,t)=>x+(y-x)*t;
export const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
export function randomStream(seed) {
  let x=seed>>>0;
  return ()=>{
    x=(Math.imul(1664525,x)+1013904223)>>>0;
    return x/4294967296;
  };
}

export function resize(c,{width:w,height:h,dpr=1},limit=2) {
  const ratio=Math.min(dpr,limit);
  const a=Math.max(1,Math.round(w*ratio)),b=Math.max(1,Math.round(h*ratio));
  const canvas=c.canvas;
  if(canvas.width!==a||canvas.height!==b){canvas.width=a;canvas.height=b;}
  c.setTransform(a/w,0,0,b/h,0,0);
  c.globalAlpha=1;
  c.globalCompositeOperation='source-over';
  c.lineJoin=c.lineCap='round';
}
export function layer(w,h) {
  const out=document.createElement('canvas');
  out.width=w;out.height=h;
  return out;
}

export const ice='#87ecff',gold='#ffc58d',cyan='#57dbf5',rose='#ff917a',
  ink='#050b17',paper='#f2f7ff',dim='#a7c0d2',lilac='#c0aeff',grid='#b0d5fa29';
export function dot(c,x,y,r,colour,stroke=0) {
  c.beginPath();c.arc(x,y,r,0,tau);
  if(stroke){c.strokeStyle=colour;c.lineWidth=stroke;c.stroke();}
  else{c.fillStyle=colour;c.fill();}
}
export function glow(c,x,y,r,colour) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,colour);
  g.addColorStop(1,colour.slice(0,7)+'00');
  dot(c,x,y,r,g);
}
export function line(c,points,colour,width=1) {
  c.beginPath();
  for(const [x,y] of points)c.lineTo(x,y);
  c.strokeStyle=colour;c.lineWidth=width;c.stroke();
}
export function label(c,x,y,str,colour=dim,size=12,align='center') {
  c.textAlign=align;c.textBaseline='middle';c.fillStyle=colour;
  c.font='500 '+size+'px Inter, system-ui, sans-serif';
  c.fillText(str,x,y);
}
export function light(c,x,y,r,colour=ice) {
  c.save();
  c.globalCompositeOperation='lighter';
  glow(c,x,y,r*8,colour+'38');glow(c,x,y,r*3,colour+'89');
  dot(c,x,y,r,colour);dot(c,x,y,r*.57,paper);
  c.restore();
}
export function ground(c,w,h,seed=17590){
  c.fillStyle='#030814';c.fillRect(0,0,w,h);
  glow(c,.34*w,.34*h,.62*Math.max(w,h),'#13457255');
  glow(c,.84*w,.67*h,.59*Math.max(w,h),'#2f2a692b');
  const rng=randomStream(seed);
  for(let i=0;i<w*h/490;i++) {
    const x=rng()*w,y=rng()*h,r=rng()**4;
    c.globalAlpha=.1+r*.43;
    dot(c,x,y,.32+r*.53,i%4?dim:ice);
  }
  c.globalAlpha=1;
}

// Plot geometry is shared by drawing and hit testing. Keep all labels in CSS pixels.
export function chart(c,w,h,{xMax,yMin=0,yMax,xTicks,yTicks,xtitle,ytitle,format=v=>v}) {
  const small=w<480||h<320;
  const x0=small?41:66,x1=w-(small?20:42),y0=small?35:56,y1=h-(small?44:65);
  const x=t=>mix(x0,x1,t/xMax),y=v=>mix(y1,y0,(v-yMin)/(yMax-yMin));
  const fs=small?10:12;
  for(const a of xTicks){
    line(c,[[x(a),y0],[x(a),y1]],grid);
    label(c,x(a),y1+15,String(a),dim,fs);
  }
  for(const a of yTicks){
    line(c,[[x0,y(a)],[x1,y(a)]],a===0?'#d8e5f777':grid);
    label(c,x0-8,y(a),String(format(a)),dim,fs,'right');
  }
  label(c,(x0+x1)*.5,h-(small?12:19),xtitle,dim,fs+1);
  label(c,x0,y0-(small?17:27),ytitle,paper,fs+1,'left');
  return {x,y,x0,x1,y0,y1,fs};
}

export function errorBar(c,x,y0,y1,colour) {
  line(c,[[x,y0],[x,y1]],colour,1.2);
  for(const y of [y0,y1])line(c,[[x-2.5,y],[x+2.5,y]],colour,1.2);
}

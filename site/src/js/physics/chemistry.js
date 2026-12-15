import {curve,minimum,wave,overlap,coherence,separationEnergy,low,high} from './chemistry-model.js';
const $=id=>document.getElementById('ch-'+id);
const field=$('field'), graph=$('curve'), slider=$('r'), both=$('both');
const ice='#91e9ec', gold='#ffdb9f', ink='#071523', text='#bed4de';
let sign=1, r=3, signed=false, bonding=2;
const plane=document.createElement('canvas');
const fmt=(x,places=4)=>(x<0?'−':'')+Math.abs(x).toFixed(places);
function setup(canvas) {
  const {width:w,height:h}=canvas.getBoundingClientRect();
  const d=Math.min(devicePixelRatio||1,2.5);
  canvas.width=Math.round(w*d); canvas.height=Math.round(h*d);
  const c=canvas.getContext('2d');
  c.scale(d,d); c.lineCap='round'; c.lineJoin='round';
  c.font='12px system-ui,sans-serif';
  const line=(x1,y1,x2,y2,colour,width=1)=>{
    c.beginPath(); c.moveTo(x1,y1);c.lineTo(x2,y2);
    c.strokeStyle=colour;c.lineWidth=width;c.stroke();
  };
  return {c,w,h,line};
}
function drawField() {
  const {c,w,h,line}=setup(field);
  if(!w || !h) return;
  const fn=wave(r,sign);
  // An odd sampling grid includes the plane x = 0. The entire image keeps
  // the same 13-Bohr width and uses identical horizontal and vertical scales.
  const nx=461, ny=2*Math.round(h*nx/(2*w))+1;
  plane.width=nx;plane.height=ny;
  const pixels=plane.getContext('2d'), frame=pixels.createImageData(nx,ny);
  for(let j=0;j<ny;j++) for (let i=0;i<nx;i++) {
    const a=fn((i-(nx-1)/2)*13/nx,(j-(ny-1)/2)*13/nx);
    const negative=signed && a<0;
    const light=signed ? Math.asinh(9*Math.abs(a))/2.5 : Math.log1p(1200*a*a)/6;
    const k=4*(i+j*nx);
    frame.data[k]=7+light*(negative?249:144);
    frame.data[k+1]=21+light*(negative?190:218);
    frame.data[k+2]=35+light*(negative?106:211);
    frame.data[k+3]=255;
  }
  pixels.putImageData(frame,0,0);
  c.drawImage(plane,0,0,w,h);
  c.textAlign='center';c.fillStyle=text;
  const mid=w/2, y=h/2, shift=r*w/26;
  for(const x of [mid-shift,mid+shift]) {
    c.beginPath();c.arc(x,y,5.4,0,2*Math.PI);c.fillStyle=ink;c.fill();
    line(x-3,y,x+3,y,'white',1.5); line(x,y-3,x,y+3,'white',1.5);
  }
  if(sign<0) {
    c.fillStyle=text;c.fillText('Node',mid,19);
    c.setLineDash([2,5]);line(mid,29,mid,h-43,'#d4ebf8aa');c.setLineDash([]);
  }
  line(mid-shift,h-32,mid+shift,h-32,text);
  for(const x of [mid-shift,mid+shift]) line(x,h-35,x,h-29,text);
  c.fillStyle=text;c.fillText(fmt(r,2)+' Bohr radii',mid,h-10);
}
function drawGraph() {
  const {c,w,h,line}=setup(graph);
  const left=47,right=w-16,base=h-26;
  const zoom=sign>0&&!both.checked;
  const floor=zoom?-.09:-.13, ceiling=zoom?.22:1.08;
  const x=R=>left+(right-left)*(R-low)/(high-low);
  const y=v=>base-(base-12)*(v-floor)/(ceiling-floor);
  c.textAlign='right';
  for(const v of zoom?[-.05,0,.05,.1,.15,.2]:[0,.25,.5,.75,1]) {
    line(left,y(v),right,y(v),v===0?'#7392a4':'#233d4e');
    c.fillStyle=text;c.fillText(v===0?'0':fmt(v,2),left-7,y(v)+4);
  }
  c.textAlign='center';
  for(let d=low;d<=high;d+=2) {
    c.fillStyle=text;c.fillText(String(d),x(d),h-5);
  }
  for (const s of [-sign,sign]) {
    if(!both.checked && s!==sign) continue;
    const key=s===1?'plus':'minus', colour=s===1?ice:gold;
    c.beginPath();
    for (const point of curve) c.lineTo(x(point.r),y(point[key]));
    c.setLineDash(s===-1?[5,4]:[]);
    c.strokeStyle=colour;c.lineWidth=s===sign?2.6:1.6;c.stroke();
    c.setLineDash([]);
  }
  const X=x(r), Y=y(separationEnergy(r,sign));
  line(X,8,X,base,'#cee4f975');
  c.beginPath();c.arc(X,Y,5.5,0,2*Math.PI);
  c.fillStyle=ink;c.fill();c.strokeStyle=sign>0?ice:gold;c.lineWidth=2.4;c.stroke();
}
function update() {
  $('legend').hidden=!both.checked;
  slider.value=r;
  $('distance').value=fmt(r,2);
  slider.setAttribute('aria-valuetext',fmt(r,2)+' Bohr radii');
  const groups=[
    ['sign',String(sign)],['display',signed?'amplitude':'density'],['pair',String(bonding)]
  ];
  for(const [id,value] of groups) for(const el of document.querySelectorAll('[data-ch-'+id+']')) {
    el.setAttribute('aria-pressed',String(el.getAttribute('data-ch-'+id)===value));
  }
  const mid=wave(r,sign)(0,0), density=mid*mid;
  const quantity=mid===0?'zero':density<.001?density.toExponential(2):fmt(density,5);
  const energy=separationEnergy(r,sign);
  field.setAttribute('aria-label',(signed?'Signed wave':'Electron density')+
    (sign>0?' with amplitude between the protons.':' with a node halfway between the protons.'));
  $('key').textContent=signed?'Ice is positive amplitude. Gold is negative amplitude. The plus signs mark protons.':'Brightness shows probability density. The plus signs mark protons.';
  $('status').textContent=(sign>0?'Adding':'Subtracting')+' gives '+fmt(energy)+' hartree relative to separation. Midpoint density is '+quantity+(mid===0?'.':' per cubic Bohr radius.');
  $('overlap').textContent='At '+fmt(r,2)+' Bohr radii, overlap is '+fmt(overlap(r))+'. The adding state has relative energy '+fmt(separationEnergy(r,1))+' hartree.';
  $('score').textContent='Coherence score  '+fmt(coherence(overlap(r),bonding,2-bonding));
  drawField();drawGraph();
}
const setDistance=d=>{ r=Math.min(high,Math.max(low,Math.round(100*d)/100));update(); };
for(const el of document.querySelectorAll('[data-ch-sign]')) el.onclick=()=>{sign=Number(el.dataset.chSign);update();};
for(const el of document.querySelectorAll('[data-ch-display]')) el.onclick=()=>{signed=el.dataset.chDisplay==='amplitude';update();};
for(const el of document.querySelectorAll('[data-ch-pair]')) el.onclick=()=>{bonding=Number(el.dataset.chPair);update();};
$('minimum').onclick=()=>{sign=1;both.checked=false;setDistance(minimum.r);};
slider.oninput=()=>setDistance(Number(slider.value));
both.onchange=update;
for(const canvas of [field,graph]) {
  function seek(e) {
    const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left;
    setDistance(canvas===field?26*Math.abs(x/rect.width-.5):low+(high-low)*(x-47)/(rect.width-63));
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);seek(e);};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)) seek(e);};
}
window.addEventListener('physics:lesson',e=>{
  const i=e.detail.index;
  sign=[1,-1,-1,1,-1,1][i]; signed=i===1; both.checked=i===4;
  bonding=2;$('coherence').open=i===5;
  setDistance([9,3,3,6,minimum.r,1][i]);
});
new ResizeObserver(drawField).observe(field);
new ResizeObserver(drawGraph).observe(graph);
update();

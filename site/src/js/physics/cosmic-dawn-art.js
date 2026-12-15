// Illustrated history. No recorded sky pixels, inferred galaxy positions or
// temperature fluctuations are used here. The spectrum panel is data-driven.
const tau=2*Math.PI;
const ice='#91e9ec',gold='#ffdb9f',paper='#fffaf1',dim='#bed1df';
function disk(c,x,y,r,ink) {
  c.fillStyle=ink;
  c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
function glow(c,x,y,r,ink) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,ink);g.addColorStop(.32,ink.slice(0,7)+'26');g.addColorStop(1,ink.slice(0,7)+'00');
  disk(c,x,y,r,g);
}
function stroke(c,points,ink,width=1) {
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
  c.lineWidth=width;c.strokeStyle=ink;c.stroke();
}
function text(c,x,y,str,ink=dim,size=13,alignment='center'){
  c.fillStyle=ink;c.textAlign=alignment;c.textBaseline='middle';
  c.font='500 '+size+'px Inter,system-ui,sans-serif';c.fillText(str,x,y);
}
function star(c,x,y,r,colour){
  glow(c,x,y,14*r,colour+'85');glow(c,x,y,3.5*r,colour+'f0');
  for(const angle of [.2,.2+Math.PI/2]){
    const dx=Math.cos(angle)*r*6,dy=Math.sin(angle)*r*6;
    stroke(c,[[x-dx,y-dy],[x+dx,y+dy]],colour+'85',.6);
  }
  disk(c,x,y,r*.83,paper);
}
function sceneBox(w,h) {
  const compact=w<650;
  return {cx:w*(compact ? .54 : .68),cy:h*(compact ? .30 : .46),size:Math.min(w*(compact ? .395 : .28),h*(compact ? .24 : .40))};
}
function stream(seed) {
  let n=seed;
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
}
// Compressed perspective, with an older warm core and blue spiral knots.
// Early galaxies are much smaller irregular groups without ordered arms.
function stars(c,x,y,r,tilt,ordered,random){
  c.save();c.translate(x,y);c.rotate(tilt);
  const jitter=()=>random()+random()+random()-1.5;
  c.scale(1,ordered ? .49 : .77);
  glow(c,0,0,r*1.38,'#4374c43e');
  glow(c,0,0,r*.65,'#fda862b8');
  for(let i=0;i<(ordered?12800:400);++i){
    const t=random()**1.2;
    const a=ordered?(i%3)*tau/3+4.9*(t**.7)+jitter()*(i%4 ? .38 : 3.1):tau*random();
    const u=r*(t*Math.cos(a)+.058*jitter());
    const v=r*(t*Math.sin(a)+.061*jitter());
    const ink=t<.26?gold:i%8?'#96c8ff':'#fef5ce';
    c.globalAlpha=.14+.79*(1-t)*random();
    const radius=ordered ? .24+random()**7*1.45 : .22+random()*.73;
    disk(c,u,v,radius,ink);
    if(ordered&&i%61===1)glow(c,u,v,7+random()*9,ink+'75');
  }
  c.globalAlpha=1;
  glow(c,0,0,r*.36,'#ffbf7bf1');glow(c,0,0,r*.15,'#fff0b8fc');
  c.restore();
}
export function scene(c,w,h,stage){
  const {cx,cy,size}=sceneBox(w,h);
  const rand=stream(5839);
  c.fillStyle=['#35202c','#2a2133','#05152a','#041329','#071326','#050e22'][stage];
  c.fillRect(0,0,w,h);
  c.save(); c.globalCompositeOperation='lighter';
  // Filaments and knots provide a common visual field for all six moments.
  for(let i=0;i<110;i++){
    const x=rand()*w, y=cy+.13*w*Math.sin(x/w*4.5+1)+(rand()-.5)*h;
    const colour=stage===0?'#ff6421':stage===1?'#e76f2d':stage<4?'#29527e':'#2d4070';
    c.globalAlpha=stage<2 ? .33 : .15;
    glow(c,x,y,size*(.16+rand()*1.12),colour+'4d');
  }
  c.globalAlpha=1;
  for(let i=0;i<4100;i++){
    const t=rand(), x=w*t;
    const y=cy+.38*size*Math.sin(t*7.3+.5)+.32*size*Math.cos(t*11.2)+size*(rand()+rand()+rand()-1.5)*.63;
    const u=i%3 ? y : rand()*h;
    const ink=stage<2?(i%5?gold:ice):(i%8?'#bfe9ff':gold);
    c.globalAlpha=rand()**3*(stage===2 ? .12 : .66);
    disk(c,x,u,.26+rand()**6*1.05,ink);
  }
  c.globalAlpha=1;
  if(stage<=1) {
    // Paired marks denote a bound electron, no orbital scale implied.
    for(let i=0;i<50;i++) {
      const x=rand()*w, y=rand()*(cy+size), r=1.1+rand()**3*4.4;
      const ex=stage?x+2.3*r:rand()*w, ey=stage?y-r:rand()*h;
      if(stage){
        c.strokeStyle=ice+'68';c.lineWidth=.8;
        c.beginPath();c.arc(x,y,3.1*r,0,tau);c.stroke();
      }
      glow(c,x,y,r*5,'#f58b2590');disk(c,x,y,r,gold);
      glow(c,ex,ey,r*4,ice+'a0');disk(c,ex,ey,.6*r,ice);
    }
  }else if(stage<5){
    for(let k=0;k<10;k++){
      const x=k?rand()*w:cx, y=k?rand()*h:cy, radius=k?rand()*size*.27:size*.53;
      for(let j=0;j<72;++j){
        const a=rand()*tau, v=rand()**2*radius;
        const xx=x+v*Math.cos(a)*1.46, yy=y+v*Math.sin(a)*.83;
        glow(c,xx,yy,radius*(.08+.38*rand()),stage===2?'#16497429':'#2974b337');
      }
      if(stage===3 && k<5)star(c,x,y,k?1.5:5.2,k?ice:gold);
      if(stage===4)stars(c,x,y,radius,rand()*tau,false,rand);
    }
  }else stars(c,cx,cy,size*1.18,-.43,true,rand);
  if(stage>=4)for(let i=0;i<85;i++)star(c,rand()*w,rand()*h,.35+1.5*rand()**4,i%3?ice:gold);
  c.restore();
}

// One illustrative scatter path opens out to a free trajectory. The same
// launch and final scatter point are maintained across the transition.
export function photon(c,w,h,progress){
  const {cx,cy,size}=sceneBox(w,h);
  const t=Math.min(progress,1);
  const points=[[-2.7,-.36],[-1.5,-.56],[-1.77,.21],[-.67,-.03],[-.27,-.78],
    [-1.14,-.36],[-.65,.6],[.08,.05],[.44,-.79],[.75,-.22],[.08,-.48],
    [.31,.68],[1.08,.23],[.83,.8],[2.7,-.1]];
  const trace=points.map(([x,y],i)=>{
    const s=i>6?(i-6)/8:0;
    return [cx+size*((1-t)*x+t*(i<=6?x:-.65+4.05*s)),cy+size*((1-t)*y+t*(i<=6?y:.6-1.66*s))];
  });
  c.save();
  c.globalAlpha=Math.min(1,Math.max(0,(1.72-progress)*2));
  c.lineCap='round'; c.lineJoin='round';
  for(const [width,ink] of [[16,'#ff912f22'],[6,'#ffb66e62'],[1.65,'#fff5cb']])stroke(c,trace,ink,width);
  for(let i=1;i<trace.length-1;i++){
    const [x,y]=trace[i];c.save();
    if(i>6)c.globalAlpha*=1-t;
    glow(c,x,y,19,ice+'ab');disk(c,x,y,3,ice);c.restore();
  }
  const offset=(progress*23+8.2)%14, i=Math.floor(offset);
  const [x,y]=trace[i].map((v,j)=>v+(offset-i)*(trace[i+1][j]-v));
  star(c,x,y,3.8,gold);
  c.restore();
}

export function wave(c,w,h,sample) {
  const {microns,temperature}=sample;
  c.fillStyle='#071523';c.fillRect(0,0,w,h);
  const left=w*.084,length=w-2*left;
  const exp=Math.log(microns)/Math.log(1100);
  const tone=c.createLinearGradient(left,0,w-left,0);
  tone.addColorStop(0,gold);tone.addColorStop(1,ice);
  // Keep at least one wavelength visible. Steps of four in magnification
  // make the marked physical ruler unambiguous through a factor of 1100.
  const ruler=6*4**Math.max(0,Math.ceil(Math.log(microns/4)/Math.log(4)));
  const wavelength=length*microns/ruler;
  const cy=h*.428, amplitude=h*.126;
  const points=[];
  for(let i=0;i<=length;i+=.75)points.push([left+i,cy-amplitude*Math.cos(i/wavelength*tau)]);
  glow(c,left+exp*length,cy,h*.54,'#206b8b54');
  for(let i=0;i<=12;i++){
    const x=left+i*length/12;
    stroke(c,[[x,h*.24],[x,h*.62]],'#a6daf51b');
  }
  stroke(c,[[left,cy],[left+length,cy]],'#a6daf565');
  c.save(); c.shadowBlur=15;c.shadowColor=ice;stroke(c,points,tone,2.6);c.restore();
  const fmt=value=>value<1000?Number(value.toPrecision(4))+' µm':Number((value/1000).toPrecision(4))+' mm';
  text(c,w/2,h*.079,'From crest to crest',paper,14);
  text(c,w/2,h*.153,fmt(microns),gold,20);
  const y=h*.244;
  stroke(c,[[left,y],[left+wavelength,y]],gold,1.6);
  for(const x of [left,left+wavelength]){
    disk(c,x,cy-amplitude,4,gold);
    stroke(c,[[x,y-5],[x,cy-amplitude]],gold,1.1);
  }
  text(c,w/2,h*.655,'Width in view · '+fmt(ruler),dim,13);
  text(c,left,h*.785,'Radiation',paper,14,'left');
  const kelvin=Number(temperature.toPrecision(4));
  text(c,w-left,h*.785,kelvin+' K',ice,18,'right');
  stroke(c,[[left,h*.852],[left+length,h*.852]],tone,2);
  const x=left+length*exp;
  glow(c,x,h*.852,18,ice+'99');disk(c,x,h*.852,5,paper);
  text(c,left,h*.92,'Hotter',gold,12,'left');text(c,left+length,h*.92,'Cooler',ice,12,'right');
}

export function spectrum(c,w,h,channels,trial,index,diff,frequency,radiance){
  c.fillStyle='#071523';c.fillRect(0,0,w,h);
  if(!channels){text(c,w/2,h/2,'COBE / FIRAS',ice);return;}
  const left=48,span=w-left-19,top=78,bottom=h-64;
  const useSmall=w<420;
  const px=f=>left+f/670*span;
  const min=diff?-800:0,max=diff?400:650;
  const py=value=>bottom-(value-min)/(max-min)*(bottom-top);
  text(c,w/2,22,diff?'Reported differences · kJy/sr':'Sky brightness · MJy/sr',paper,14);
  if(diff)text(c,w/2,48,'Bars show ±1 standard deviation',ice,13);
  else{
    text(c,left,48,'●  COBE / FIRAS',ice,12,'left');
    text(c,w-17,48,'━  Thermal curve',gold,12,'right');
  }
  for(const value of diff?[-800,-600,-400,-200,0,200,400]:[0,100,200,300,400,500,600]){
    const y=py(value);
    stroke(c,[[left,y],[left+span,y]],value===0?gold+'99':'#b4e2ff21');
    text(c,left-6,y,String(value),dim,11,'right');
  }
  for(let i=0;i<=600;i+=useSmall?200:100)text(c,px(i),bottom+18,String(i),dim,12);
  text(c,w/2,bottom+43,'Frequency in gigahertz',paper,13);
  const x=px(frequency(channels[index][0]));
  c.setLineDash([3,4]);stroke(c,[[x,top],[x,bottom]],paper+'9a');c.setLineDash([]);
  if(!diff){
    const points=[];
    for(let v=0;v<=670;v+=2) points.push([px(v),py(radiance(v,trial))]);
    c.save();c.shadowBlur=10;c.shadowColor=gold;stroke(c,points,gold,2);c.restore();
  }
  channels.forEach(([cm,I,r,error],j)=>{
    const x=px(frequency(cm)),y=py(diff?r:I);
    if(diff){
      stroke(c,[[x,py(r-error)],[x,py(r+error)]],ice+'af',1.2);
      for(const yy of [py(r-error),py(r+error)])stroke(c,[[x-2,yy],[x+2,yy]],ice+'af',1.2);
    }
    if(index===j)glow(c,x,y,19,ice+'c5');
    disk(c,x,y,index===j?4.3:useSmall?2:2.9,index===j?paper:ice);
  });
}

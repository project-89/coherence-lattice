import {tau,clamp,randomStream,layer,ground,glow,line,light,dot,label,ice,gold,ink,dim} from './shared.js';

function galaxy(seed) {
  const bitmap=layer(470,470),c=bitmap.getContext('2d');
  const rand=randomStream(seed);
  c.translate(235,235);c.rotate(-.39);c.scale(1,.64);
  c.globalCompositeOperation='lighter';
  glow(c,0,0,220,'#3251c486');glow(c,0,0,143,'#72368292');
  for(let i=0;i<28000;i++){
    const t=rand()**1.12;
    const radius=201*t,blur=rand()+rand()+rand()-1.5;
    const angle=i%3*tau/3-4.2*Math.log(1+t*2.4)+blur*(i%4?.48:2.2);
    const x=radius*Math.cos(angle),y=radius*Math.sin(angle);
    c.globalAlpha=.145+.45*(1-t);
    const color=t<.3?'#ffbb8d':i%7?'#85bdfa':'#ffca97';
    if(i%113===0)glow(c,x,y,6+rand()*18,color+'8e');
    c.fillStyle=color;
    const size=.55+rand()**7*2.3;
    c.fillRect(x,y,size,size);
  }
  c.globalAlpha=1;
  glow(c,0,0,85,'#ffc27e91');glow(c,0,0,41,'#ffce99c4');
  return bitmap;
}

function makeSky(seed) {
  const rand=randomStream(seed^0xd65982);
  // A uniformly sampled sphere is stretched only by measured/model ratios.
  // These tracers are explanatory. They are not catalogue galaxy locations.
  const stars=[];
  for(let i=0;i<9300;i++){
    const y=rand()*2-1,d=Math.sqrt(1-y*y),a=rand()*tau;
    stars.push([d*Math.cos(a),y,d*Math.sin(a),rand()**7]);
  }
  return {seed,stars,galaxy:galaxy(seed)};
}
function ellipse(c,x,y,rx,ry,colour,width) {
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);
  c.strokeStyle=colour;c.lineWidth=width;c.stroke();
}

export function rulerView() {
  let sky;
  return function(c,s,p,info) {
    const {width:w,height:h,yaw=0,pitch=0,zoom=1}=info;
    const bin=s.fit.bins[s.index];
    if(sky?.seed!==s.seed)sky=makeSky(s.seed);
    const qx=bin.cross**p.gain,qy=bin.along**p.gain;
    const cp=Math.cos(pitch),sp=Math.sin(pitch);
    const height=Math.hypot(qy*cp,qx*sp);
    const size=zoom*Math.min(.425*w/Math.max(1,qx),.39*h/Math.max(1,height));
    const x=.5*w,y=.506*h;
    ground(c,w,h,s.seed);
    glow(c,x,y,1.6*size,'#1d4b9177');
    const angle=yaw+s.t*.0031;
    const cosine=Math.cos(angle),sine=Math.sin(angle);
    // The acoustic shell is a statistical ruler, sketched in trial
    // coordinates around one illustrative centre.
    c.save();
    c.translate(x,y);
    for(let j=0;j<4;j++){
      const a=tau*j/8;
      line(c,[[-size*1.1*Math.cos(a),-size*1.1*Math.sin(a)],
        [size*1.1*Math.cos(a),size*1.1*Math.sin(a)]],'#92d0ff25');
    }
    for(let j=1;j<4;j++)dot(c,0,0,size*j*.25,'#b2dcff1c',.7);
    for(let i=0;i<120;i++){
      const a=tau*i/120,outer=size*(i%10?1.021:1.053);
      line(c,[[size*Math.cos(a),size*Math.sin(a)],[outer*Math.cos(a),outer*Math.sin(a)]],ice+'88',i%10?.66:1.2);
    }
    c.restore();

    c.save();
    c.globalCompositeOperation='lighter';
    const sx=size*qx,sy=size*qy;
    for(let k=0;k<12;k++){
      const a=angle+k*tau/12;
      const track=[];
      for(let j=0;j<=48;j++){
        const phi=Math.PI*(j/48-.5),dx=Math.cos(phi)*sx;
        track.push([x+dx*Math.cos(a),y+Math.sin(phi)*sy*cp+dx*Math.sin(a)*sp]);
      }
      line(c,track,'#ffd29e28',.75);
    }
    for(let j=-3;j<=3;j++){
      const b=tau*j/16,track=[];
      for(let k=0;k<=80;k++){
        const a=k*tau/80;
        track.push([x+sx*Math.cos(a)*Math.cos(b),y+sy*Math.sin(b)*cp+sx*Math.sin(a)*Math.cos(b)*sp]);
      }
      line(c,track,'#ebb6a429',.6);
    }
    const core=clamp(size*.73,33,490);
    c.drawImage(sky.galaxy,x-core*.5,y-core*.5,core,core);
    light(c,x,y,Math.max(2,size*.019),gold);
    for(let i=0;i<sky.stars.length;i++){
      const a=sky.stars[i];
      const dx=(a[0]*cosine-a[2]*sine)*sx;
      const dz=(a[0]*sine+a[2]*cosine)*sx;
      const dy=cp*a[1]*sy+sp*dz,depth=cp*dz-sp*a[1]*sy;
      const intensity=a[3];
      c.fillStyle=i%6?gold:'#fb8363';
      c.globalAlpha=(depth>0?.35:.15)+.55*intensity;
      const r=(.43+intensity*1.4)*clamp(size/165,.78,1.7);
      c.fillRect(x+dx,y+dy,r,r);
      if(i%131===0)glow(c,x+dx,y+dy,5.5,gold+'56');
    }
    c.globalAlpha=1;c.restore();
    for(const [wt,a] of [[12,'12'],[4,'32'],[1.4,'ec']]){
      ellipse(c,x,y,size*qx,size*height,gold+a,wt);
      dot(c,x,y,size,ice+a,wt);
    }
    c.setLineDash([3,4]);
    dot(c,x,y,size,ink+'b0',1);c.setLineDash([]);
    const small=w<430||h<330,fs=small?10:12;
    const legend=bin.isotropic?'Volume only':'Across × along';
    label(c,w*.5,.051*h,'z = '+bin.z.toFixed(3)+'    ·    '+legend+'    ·    '+p.gain+'× log stretch',dim,fs);
    if(w>=570&&h>=365&&size*Math.max(1,qx)<.32*w){
      label(c,.045*w,.50*h-13,bin.isotropic?'One ruler':'Along',dim,fs,'left');
      label(c,.045*w,.5*h+11,bin.isotropic?'1.0000 ×':bin.along.toFixed(4)+' ×',bin.isotropic?ice:gold,fs+1,'left');
      label(c,w*.955,.5*h-13,bin.isotropic?'Mean':'Across',dim,fs,'right');
      label(c,w*.955,.5*h+11,bin.cross.toFixed(4)+' ×',gold,fs+1,'right');
    }
    label(c,w*.5,.954*h,'Cyan · one ruler      Gold · trial',dim,fs);
  };
}

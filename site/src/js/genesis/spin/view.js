import {pixels} from '../gl.js';
import {alignment,bonds,face,mul,inv,positions,routes} from './lattice.js';

const tau=2*Math.PI, ice='#72f4e0', gold='#ffbf79', white='#fff5db';
const circle=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(tau*i/n));

function camera(yaw,pitch) {
  const a=Math.cos(yaw), b=Math.sin(yaw), c=Math.cos(pitch), d=Math.sin(pitch);
  return (x,y,z)=>{
    const r=z*a-x*b;
    return [x*a+z*b,d*r-y*c,r*c+y*d];
  };
}

// Equal turns about axes symmetric around i trace a genuine 2-sphere
// inside S³. The j component of both products vanishes in this chart.
function sweep(turn,axes,sign) {
  const a=turn*Math.PI/180, h=axes*Math.PI/360, t=1-Math.cos(a);
  return [1-t*Math.cos(h)**2,Math.sin(a)*Math.cos(h),0,sign*t*Math.sin(h)*Math.cos(h)];
}

export function renderer(canvas) {
  const ctx=canvas.getContext('2d',{alpha:false});
  const targets=[];
  let clip;
  const stroke=(pts,colour,width=1,alpha=1)=>{
    ctx.beginPath();
    for(const [x,y] of pts)ctx.lineTo(x,y);
    ctx.strokeStyle=colour;ctx.lineWidth=width;ctx.globalAlpha=alpha;ctx.stroke();ctx.globalAlpha=1;
  };
  const disc=([x,y],r,colour)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=colour;ctx.fill();
  };
  const glow=([x,y],r,colour,alpha)=>{
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,colour);g.addColorStop(.33,colour+'58');g.addColorStop(1,colour+'00');
    ctx.globalAlpha=alpha;disc([x,y],r,g);ctx.globalAlpha=1;
  };
  const ring=([x,y],r,colour,width=1)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.strokeStyle=colour;ctx.lineWidth=width;ctx.stroke();
  };
  function beam(path,colour,size,dash=false){
    stroke(path,colour,10*size,.08);
    stroke(path,colour,4*size,.22);
    if(dash)ctx.setLineDash([4.4*size,3.5*size]);
    stroke(path,colour,1.9*size);
    ctx.setLineDash([]);
  }
  function sphere(s,p,cam,r) {
    const lens=camera((cam.yaw||0)+.8,(cam.pitch||0)+.1);
    const point=([w,x,,k])=>{
      const [a,b,z]=lens(-w,k,x);
      return [a*r,b*r,z];
    };
    const centre=[0,0], scale=Math.max(.6,Math.min(1.7,r/145));
    glow(centre,r*1.45,'#1577a6',.48);
    const shade=ctx.createRadialGradient(0,0,0,0,0,r);
    for(const [t,c] of [[0,'#06121f'],[.63,'#0a1f31'],[.9,'#102d41'],[.97,'#193d54'],[1,'#36647a']])
      shade.addColorStop(t,c);
    disc(centre,r,shade);
    for(let i=-5;i<=5;i++){
      const a=i*Math.PI/12, c=Math.cos(a), h=Math.sin(a);
      stroke(circle(72,t=>point([c*Math.cos(t),c*Math.sin(t),0,h])), '#8ecfef',.65,i===0?.5:.14);
      stroke(circle(72,t=>point([c*Math.cos(t),h*Math.cos(t),0,Math.sin(t)])), '#8ecfef',.6,.14);
    }
    ring(centre,r,'#87dbf2ad',scale);
    for(let i=0;i<120;i++){
      const a=i*tau/120, ray=f=>[f*Math.cos(a),f*Math.sin(a)];
      stroke([ray(1.038*r),ray(1.038*r+(i%5?2:6)*scale)],'#afe5ff',.8,i%5?.25:.62);
    }
    const {P,Q,gap}=routes(s);
    const end=[point(P),point(Q)];
    // A fan samples the same angular sweep at smaller axis separations.
    // Endpoints are evaluated from the four actual directed lattice links.
    for(let i=0;i<2;i++){
      const sign=(s.swap?-1:1)*(i?-1:1), colour=i?gold:ice;
      const arc=(angle,axes)=>Array.from({length:65},(_,j)=>point(sweep(angle*j/64,axes,sign)));
      if(p.axes>0)for(let j=1;j<22;j++)stroke(arc(p.turn,p.axes*j/22),colour,scale,.055+j*.007);
      stroke(arc(180,p.axes),colour,1.1*scale,.24);
      beam(arc(p.turn,p.axes),colour,1.5*scale,i===1);
      if(gap>1e-8)stroke([centre,end[i]],colour,1.25*scale,.62);
    }
    const start=point([1,0,0,0]);
    glow(start,20*scale,white,.46);disc(start,3.1*scale,white);
    ctx.setLineDash([scale,4*scale]);stroke(end,white,1.4*scale,.73);ctx.setLineDash([]);
    for(const [i,pt] of end.entries()){
      const colour=i?gold:ice;
      glow(pt,30*scale,colour,.69);
      if(i)ring(pt,7*scale,colour,2*scale);
      else disc(pt,5*scale,colour);
      disc(pt,2.45*scale,white);
    }
    if(r>112){
      for(const [i,pt] of end.entries()){
        if(Math.hypot(pt[0]-end[1-i][0],pt[1]-end[1-i][1])<36) break;
        ctx.font='500 '+Math.max(11,12*scale)+'px "IBM Plex Mono",monospace';
        const side=pt[0]>0?-1:1;
        ctx.textAlign=side>0?'left':'right';
        ctx.fillStyle=i?gold:ice;
        ctx.fillText(i?'y → x':'x → y',pt[0]+side*15*scale,pt[1]);
      }
    }
  }

  function lattice(s,arm,cam,cx,cy,r,paired){
    // The home pose separates even the closest projected sites by almost
    // half an edge. Preserve the actual depth order after an orbit.
    const lens=camera((cam.yaw||0)-.46,(cam.pitch||0)+.22);
    const raw=positions.map(([x,y,z])=>lens(x-1.5,y-1.5,z-1.5));
    const spacing=r/Math.max(...raw.map(([x,y])=>Math.max(Math.abs(x),Math.abs(y))));
    const points=raw.map(([x,y,z])=>[x*spacing,y*spacing,z]);
    const size=Math.max(.56,Math.min(1.65,spacing/70));
    glow([0,0],1.55*r,'#185482',.45);
    // Far planes recede. Width tracks K even when a link has become
    // misaligned. Negative alignment is marked in rose.
    bonds.forEach(({i,j},e)=>{
      const path=[points[i],points[j]], c=alignment(s,arm,e), k=arm.K[e];
      const brightness=.65+.07*(points[i][2]+points[j][2]);
      const colour=c<0?'#fc8191':'#7ecffa';
      stroke(path,colour,.35+1.13*k*size,brightness*(.05+.37*k/2));
      stroke(path,colour,5*size,brightness*.038*k);
    });
    const [a,b,c,d]=face(s.selected);
    if(!paired){
      for(const [j,path] of [[a,b,c],[a,d,c]].entries()){
        const colour=j?gold:ice;
        beam(path.map(i=>points[i]),colour,size*1.42,j===1);
        for(let l=0;l<2;l++){
          const [x,y]=points[path[l]], [u,v]=points[path[l+1]];
          ctx.save();ctx.translate((x+u)/2,(y+v)/2);ctx.rotate(Math.atan2(v-y,u-x));
          stroke([[-3*size,-3.5*size],[size,0],[-3*size,3.5*size]],colour,1.75*size);
          ctx.restore();
        }
      }
    }
    const order=points.map((_,i)=>i).sort((i,j)=>points[i][2]-points[j][2]);
    for(const id of order) {
      const [x,y,z]=points[id], q=arm.q[id];
      const axis=u=>lens(...mul(mul(q,u),inv(q)).slice(1));
      const m=axis([0,0,1,0]), n=axis([0,0,0,1]);
      const selected=id===s.selected, active=!paired&&[a,b,c,d].includes(id);
      const tone=active?(id===b?ice:id===d?gold:white):'#97dafa';
      const radius=spacing*(active||selected?.24:.165)*(1+.076*z);
      const at=t=>[x+radius*(m[0]*Math.cos(t)+n[0]*Math.sin(t)),y+radius*(m[1]*Math.cos(t)+n[1]*Math.sin(t))];
      const tip=at(Math.PI/2);
      const strength=.64+.14*z;
      glow([x,y],radius*1.85,tone,active?.48:.24*strength);
      stroke(circle(32,at),tone,(active?1.7:1.05)*size,active?.95:strength);
      stroke([[x,y],tip],tone,1.4*size,active?1:strength);
      disc([x,y],size*1.2,tone);
      glow(tip,size*9,tone,strength*.65);
      disc(tip,(active?3:2)*size,active?white:'#c5efff');
      if(selected)ring([x,y],radius*1.35,white,1.1*size);
      targets.push({x:cx+x,y:cy+y,r:Math.max(12,.46*spacing),id,clip});
    }
  }

  return {
    draw(s,p,info) {
      const {width:w,height:h,view,zoom=1}=info;
      const dpr=pixels(canvas,info);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.fillStyle='#040b14';ctx.fillRect(0,0,w,h);
      ctx.lineCap=ctx.lineJoin='round';ctx.textBaseline='middle';
      targets.length=0;
      const single=view==='sphere', paired=view==='pair', tall=h>w*1.09;
      const dx=single||tall?w:w/2, dy=single||!tall?h:h/2;
      const size=Math.min(dx,dy);
      const text=size>90;
      const spacing=Math.min(tall?dy:dx,1.38*size);
      const radius=Math.max(1,(size-(text?23:3))*.426);
      for(let i=0;i<(single?1:2);i++){
        const orb=single||(!paired&&i===1);
        const offset=single?0:(i-.5)*spacing;
        const cx=w*.5+(tall?0:offset), cy=h*.5+(tall?offset:0)-(text?8:0);
        ctx.save();
        clip={x:tall?0:i*dx,y:tall?i*dy:0,dx,dy};
        ctx.beginPath();ctx.rect(clip.x,clip.y,dx,dy);ctx.clip();
        ctx.translate(cx,cy);
        const arm=i?s.fixed:s.live;
        if(orb){
          sphere(s,p,info,radius*zoom);
          targets.push({x:cx,y:cy,r:radius*zoom*1.08,id:null,clip});
        }else lattice(s,arm,info,cx,cy,radius*zoom,paired);
        if(text){
          const K=arm.K.reduce((a,b)=>a+b,0)/bonds.length;
          const name=orb?'Spin gap  '+routes(s).gap.toFixed(3):
            (i?'Frozen':'Living')+'  ·  K '+K.toFixed(2);
          ctx.font='500 '+Math.max(10.5,Math.min(14,size/27))+'px "IBM Plex Mono",monospace';
          ctx.textAlign='center';ctx.fillStyle=orb?'#f4dfc1':'#b7def2';
          if(zoom>1.08){
            ctx.strokeStyle='#040b14';ctx.lineWidth=4;ctx.strokeText(name,0,size/2-6,dx-10);
          }
          ctx.fillText(name,0,size/2-6,dx-10);
        }
        ctx.restore();
      }
    },
    pick(x,y,{width,height}){
      let selected=null, distance=Infinity;
      const px=x*width, py=y*height;
      for(const t of targets){
        const {x:left,y:top,dx,dy}=t.clip;
        if(px<left || px>left+dx || py<top || py>top+dy)continue;
        const d=Math.hypot(t.x-px,t.y-py);
        if(d<=t.r&&d<=distance){selected=t;distance=d;}
      }
      if(!selected) return null;
      return selected.id===null ? {x:.5,y:.25} : {x:(selected.id+.5)/64,y:.75};
    }
  };
}

// Two cuts through exactly the same addresses. The mask belongs to the
// clocks, not to Q. Even inside a pooled octet each measured winding gets
// its own position, since its stencil can reach across a block boundary.
import {AQUA,GOLD,ICE,MUTED,SKY,alpha,begin,dot,glow,label,line,surface} from '../matter/art.js';
import {look,zAt} from './model.js';
import {index as at} from './lattice.js';
import {block} from './topology.js';

const {abs,min,max,sqrt,floor}=Math;
const clamp=(x,a,b)=>min(max(a,x),b);
const ink=q=>q>0?GOLD:q<0?AQUA:MUTED;
const night='#04101c';

function layer(s,a,extent){
  const z=zAt(s,a);
  const total=[0,0];
  let limit=Number.isFinite(extent)?max(0,extent):0;
  let active=0,best=0,index=null;
  for(let x=0;x<16;x++)for(let y=0;y<16;y++){
    const i=at(x,y,z),q=abs(a.charge[i]),fold=abs(a.foldCharge[i]);
    if(q>best){best=q;index=i;}
    limit=max(limit,q,fold);
    total[0]+=q;total[1]+=fold;
    if(!(x%2||y%2))active+=a.fine[block(i)];
  }
  if((a.peak&15)===z&&best>0)index=a.peak;
  const picked=s.probe!=null&&(s.probe&15)===z;
  if(picked)index=s.probe;
  return {z,total,limit,index,active,picked};
}

function layout({width:w,height:h}){
  const tall=h>1.15*w&&h>250;
  const wide=!tall&&(w>1.45*h&&w>=480||w>1.8*h||h<180&&w>1.5*h);
  const short=wide&&h<190;
  const rack=!wide&&!tall;
  const font=clamp(min(w/40,h/23),9,15);
  const pad=clamp(min(w,h)*.028,4,18),head=font*2.1,foot=font*1.86;
  const legend=short?0:font*2.12;
  let left,top,right,bottom,side,deck,baseline;
  if(tall){
    const band=max(58,w*.235);
    side=min(w-band-pad*2,(h-2*(head+foot)-legend-3*pad)/2);
    left=right=(w-band-side)/2;
    top=(h-2*side-2*(head+foot)-legend-pad)/2+head;
    bottom=top+side+head+foot+pad;
    const height=min(side*1.55,32*16);
    deck={x:left+side+band*.21,y:(h-legend-height)/2,w:band*.71,h:height};
    baseline=h-pad-legend/2;
  }else{
    let gap=wide?min(w*.185,h*.39):pad*2.2;
    const row=rack?clamp(h*.14,19,58):0;
    side=min((w-2*pad-gap)/2,h-2*pad-head-foot-legend-row);
    side=max(20,side);
    gap=min(max(gap,(w-2*side)*.52),side*.78);
    left=(w-2*side-gap)/2;
    right=left+side+gap;
    top=bottom=(h-side-head-foot-legend-row)/2+head;
    if(rack){
      const length=min(w-2*pad-4*font,16*32);
      deck={x:(w-length)/2+font*1.66,y:top+side+foot,w:length,h:row};
      baseline=deck.y+deck.h+legend/2;
    }else{
      const span=gap*(short ? .91 : .712);
      deck={x:(w-span)/2,y:top,w:span,h:side};
      baseline=top+side+foot+legend/2-(short?foot*.45:0);
    }
  }
  return {w,h,font,head,foot,side,rack,wide,tall,short,baseline,deck,
    planes:[{x:Math.round(left),y:Math.round(top)},{x:Math.round(right),y:Math.round(bottom)}]};
}

function polygon(g,points,fill,stroke,width=1){
  g.beginPath();g.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
  g.closePath();
  if(fill){g.fillStyle=fill;g.fill();}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}
}

// Opposite tips give a second sign cue. The two glyphs are congruent.
// Scale both dimensions by sqrt(|Q| / limit) for area proportional to |Q|.
function crystal(positive){
  const pane=surface(128,128),g=pane.getContext('2d');
  g.translate(64,64);
  if(!positive)g.scale(1,-1);
  const [rim,deep,light,middle]=positive?
    ['#ffe6a1','#ed4716','#fffdee','#ffad31']:['#a7ffe2','#0089b0','#f4fffd','#34efcd'];
  glow(g,0,0,64,deep,.6);
  glow(g,0,0,39,middle,.8);
  const top=[0,-21],l=[-18,10],r=[18,10],base=[0,17],joint=[0,5];
  polygon(g,[top,l,joint],middle,rim,.8);
  polygon(g,[top,r,joint],deep,rim,.8);
  polygon(g,[l,joint,base],deep,rim,.8);
  polygon(g,[r,joint,base],middle,rim,.8);
  line(g,...top,...joint,light,1.2);
  glow(g,...joint,20,rim,.89);
  dot(g,...joint,3,light);
  return pane;
}

// Broad illumination lets weak samples show even when one very large
// charge controls the scale. Only the marker itself measures area.
function light(positive){
  const pane=surface(96,96),g=pane.getContext('2d');
  glow(g,48,48,48,positive?'#ff721a':'#00cebc',.96);
  return pane;
}

function mesh(g,s,d,layer,folded,drawLight){
  const {x,y}=d.planes[folded],pitch=d.side/16,size=2*pitch;
  const lit=(u,v)=>!folded||s.fine[block(at(2*u,2*v,layer.z))];
  const square=alpha('#6693ae',.43);
  const divisions=alpha('#94c2dc',.27);
  const edge=alpha('#a8e1f2',.72);
  g.fillStyle=night;g.fillRect(x,y,d.side,d.side);
  g.fillStyle='#0c2231';
  for(let u=0;u<8;u++)for(let v=0;v<8;v++)if(lit(u,v)){
    g.fillRect(x+u*size,y+(7-v)*size,size,size);
  }
  drawLight();
  for(let u=0;u<8;u++)for(let v=0;v<8;v++){
    const left=x+u*size,top=y+(7-v)*size;
    const open=lit(u,v);
    if(open){
      line(g,left+pitch,top,left+pitch,top+size,divisions,.78);
      line(g,left,top+pitch,left+size,top+pitch,divisions,.78);
    }
    // An isolated border follows a change of resolution, including across
    // the periodic seam. A fully open fold looks identical to the fine cut.
    const west=lit((u+7)%8,v)!==open,south=lit(u,(v+7)%8)!==open;
    line(g,left,top,left,top+size,west?edge:square,west?1.35:.93);
    line(g,left,top+size,left+size,top+size,south?edge:square,south?1.35:.93);
    if(u===7)line(g,left+size,top,left+size,top+size,lit(0,v)!==open?edge:square);
    if(v===7)line(g,left,top,left+size,top,lit(u,0)!==open?edge:square);
  }
}

function plane(g,s,d,layer,folded,stones,lights){
  const {x,y}=d.planes[folded],side=d.side,pitch=side/16;
  const values=folded?s.foldCharge:s.charge;
  glow(g,x+side/2,y+side/2,side*.82,'#104160',.29);
  function samples(halo){
    if(!layer.limit)return;
    g.save();g.beginPath();g.rect(x,y,side,side);g.clip();
    if(halo)g.globalCompositeOperation='lighter';
    for(let u=0;u<16;u++)for(let v=0;v<16;v++){
      const q=values[at(u,v,layer.z)];
      if(!q)continue;
      const a=x+(u+.5)*pitch,b=y+(15.5-v)*pitch;
      const magnitude=sqrt(abs(q)/layer.limit);
      const r=halo?pitch*1.09:pitch*1.47*magnitude;
      if(halo)g.globalAlpha=.63*sqrt(magnitude);
      g.drawImage((halo?lights:stones)[q>0?1:0],a-r,b-r,r*2,r*2);
    }
    g.restore();
  }
  mesh(g,s,d,layer,folded,()=>samples(true));
  samples(false);
  // Registration marks and the same cell on both planes.
  const notch=clamp(pitch*.54,2.6,10);
  for(const i of [-1,1])for(const j of [-1,1]){
    const a=x+(i+1)*side/2,b=y+(j+1)*side/2;
    line(g,a,b,a-i*notch,b,ICE);
    line(g,a,b,a,b-j*notch,ICE);
  }
  if(layer.index==null)return;
  const u=layer.index>>8,v=(layer.index>>4)&15;
  const cx=x+(u+.5)*pitch,cy=y+(15.5-v)*pitch;
  const radius=max(2.2,pitch*.56),bar=radius*.6;
  for(const [colour,width] of [[night,pitch<10?2:3.1],[ICE,pitch<10?1:1.38]]){
    for(const i of [-1,1])for(const j of [-1,1]){
      const a=cx+radius*i,b=cy+radius*j;
      line(g,a,b,a-i*bar,b,colour,width);
      line(g,a,b,a,b-j*bar,colour,width);
    }
  }
  if(side>160){
    polygon(g,[[x,cy],[x-5,cy-3],[x-5,cy+3]],ICE);
    polygon(g,[[cx,y+side],[cx-3,y+side+5],[cx+3,y+side+5]],ICE);
  }
}

function text(g,word,x,y,colour,size,width,align='center'){
  label(g,word,x,y,colour,align,min(size,width/(max(1,word.length)*.62)));
}
function number(v){
  const a=abs(v);
  if(!a)return '0';
  return a<.001||a>=1000?a.toExponential(1).replace('e-','e−'):String(+a.toPrecision(3));
}
function signed(q){
  return (q<0?'−':q>0?'+':'')+number(q);
}
const coordinates=l=>l.index==null?'':(l.picked?'Cell ':'Peak ')+(l.index>>8)+', '+((l.index>>4)&15);

function planeLabels(g,s,d,l,folded){
  const {x,y}=d.planes[folded],{side,font:f}=d;
  const title=folded?'Folded':'Fine',width=side*.41;
  const q=l.index==null?0:(folded?s.foldCharge:s.charge)[l.index];
  text(g,title,x,y-d.head*.54,ICE,f*1.09,width,'left');
  text(g,(side>133?'Q ':'')+signed(q),x+side,y-d.head*.54,ink(q),f,side-width,'right');
  if(d.short)return;
  const value=number(l.total[folded]);
  const split=!folded&&d.rack&&side>167;
  const sum=(!split&&side>186?'Total |Q| ':'Σ|Q| ')+value;
  const v=y+side+d.foot*.54;
  if(split){
    text(g,sum,x,v,MUTED,f,side*.52,'left');
    text(g,coordinates(l),x+side,v,ICE,f,side*.43,'right');
  }else text(g,sum,x+side/2,v,MUTED,f,side);
}

// Each face in the locator is one z plane, in order. The translucent
// stack sits between the cuts on large screens and along the edge on a
// phone. Short screens use the same sixteen targets in a horizontal row.
function locator(g,d,l){
  const {x,y,w,h}=d.deck,{rack,font,short}=d;
  const step=(rack?w:h)/(short?8:16);
  for(let i=0;i<16;i++){
    const z=rack?i:short?14-2*floor(i/2)+i%2:15-i,chosen=z===l.z;
    const cx=x+(rack?step*(i+.5):short?w*(.25+.5*(i%2)):w/2);
    const cy=y+(rack?h/2:step*((short?floor(i/2):i)+.5));
    const across=(rack?h:short?w/2:w)*(chosen ? .5 : .42),rise=step*.42;
    const xy=(a,b)=>rack?[cx+b*rise,cy+a*across]:[cx+a*across,cy+b*rise];
    const front=xy(-.14,1),left=xy(-1,-.12),back=xy(.14,-1),right=xy(1,.12);
    const body=g.createLinearGradient(...left,...right);
    const tint=chosen?['#337dab','#c5f6ff','#468fb5']:['#0d283d','#16435a','#0b2134'];
    tint.forEach((colour,n)=>body.addColorStop(n*.5,colour));
    if(chosen){
      glow(g,cx,cy,rack?1.25*step:across*1.5,'#75cfff',.6,rack?h*.72:1.25*step);
    }
    polygon(g,[front,left,back,right],body,chosen?ICE:alpha(SKY,.45),chosen?1.26:.72);
    if(short){
      if(step>11)text(g,String(z),cx,cy,chosen?night:ICE,font*.89,w*.38);
      continue;
    }
    const subdivisions=chosen?8:4;
    if(step>=12)for(let k=1;k<subdivisions;k++){
      const t=k/subdivisions,edge=alpha(ICE,chosen ? .51 : .16);
      line(g,...xy(-1+t*.86,-.12+1.12*t),...xy(.14+t*.86,-1+1.12*t),edge,.66);
      line(g,...xy(-1+t*1.14,-.12-.88*t),...xy(-.14+t*1.14,1-.88*t),edge,.66);
    }
    if(!rack&&step>=15&&(z===0||z===15)){
      text(g,String(z),x+w+font*.27,cy,chosen?ICE:MUTED,font*.86,font*1.16,'left');
    }
    if(chosen&&l.index!=null){
      // The miniature cut carries the same x,y address. Two basis
      // vectors along its sides place the point inside the rhombus.
      const u=((l.index>>8)+.5)/16,v=(((l.index>>4)&15)+.5)/16;
      const point=xy(-.14+1.14*u-.86*v,1-.88*u-1.12*v);
      dot(g,...point,clamp(step*.123,1.7,4),night);
    }
  }
  if(rack)text(g,'z '+l.z,x-font*.7,y+h/2,ICE,font,3.4*font,'right');
  else text(g,(w>60?'Layer ':'z ')+l.z,x+w/2,y-d.head*.54,ICE,font,w*1.18);
}

function indicators(g,d,l,stones){
  const {w,font:f,baseline:y,deck}=d;
  const small=w<390;
  if(!d.rack){
    const position=d.short&&l.index!=null?(l.index>>8)+', '+((l.index>>4)&15):coordinates(l);
    text(g,position,deck.x+deck.w/2,deck.y+deck.h+d.foot*.54,ICE,f,deck.w*1.1);
  }
  const axis=d.wide?d.planes[0].x+d.side/2:w*.235;
  const length=min(155,d.wide?d.side*.38:w*(small ? .15 : .19));
  const end=axis+length/2,start=axis-length/2;
  const a=number(l.limit);
  const span=d.wide?d.side*.27:w*.119;
  const compact=d.wide?d.side<160:w<380;
  if(!l.limit)text(g,'Q = 0',axis,y,MUTED,f,span*2);
  else if(compact){
    const room=d.wide?d.side:w*.45;
    const r=min(f*1.5,room*.103);
    for(let i=0;i<2;i++)g.drawImage(stones[i],axis-room*.44+i*1.1*r-r,y-r,r*2,r*2);
    text(g,'Q ±'+a,axis+room*.108,y,ICE,f,room*.69);
  }
  else{
    text(g,'−'+a,start-f*.42,y,AQUA,f,span,'right');
    text(g,'+'+a,end+f*.42,y,GOLD,f,span,'left');
  }
  if(l.limit&&!compact)for(let i=-3;i<=3;i++){
    const cx=axis+i*length/7;
    if(i===0){dot(g,cx,y,1,MUTED);continue;}
    const r=min(length/7*1.4,f*1.3)*sqrt(abs(i)/3);
    g.drawImage(stones[i>0?1:0],cx-r,y-r,r*2,r*2);
  }
  const center=d.wide?d.planes[1].x+d.side/2:w*.74;
  const width=d.wide?d.side*.92:w*.47;
  for(let j=0;j<2;j++){
    const x=center+width*(j-.5)*.5,span=width*.49;
    const word=j?(64-l.active)+(width<114?'':' pooled'):l.active+(width<114?'':' open');
    const size=min(f,span/(.62*word.length+1.66));
    const left=x-(.62*word.length+1.55)*size/2;
    const side=size*.96;
    g.fillStyle=j?night:'#174566';g.fillRect(left,y-side/2,side,side);
    g.strokeStyle=j?MUTED:ICE;g.lineWidth=.88;
    g.strokeRect(left,y-side/2,side,side);
    if(!j){
      line(g,left,y,left+side,y,ICE,.75);
      line(g,left+side/2,y-side/2,left+side/2,y+side/2,ICE,.75);
    }
    text(g,word,left+size*1.55,y,j?MUTED:ICE,size,span,'left');
  }
}

export function section(canvas){
  const g=canvas.getContext('2d'),stones=[crystal(false),crystal(true)],lights=[light(false),light(true)];
  let frame;
  return {
    draw(s,p,info){
      begin(g,info);
      const data=look(s,p),d=layout(info),l=layer(s,data,info.extent);
      for(const folded of [0,1]){
        plane(g,data,d,l,folded,stones,lights);
        planeLabels(g,data,d,l,folded);
      }
      locator(g,d,l);
      indicators(g,d,l,stones);
      frame={d,z:l.z};
    },
    pick(x,y,info){
      if(!frame||x<0||y<0||x>1||y>1)return null;
      const {d,z}=frame,{side,rack,deck}=d,u=x*d.w,v=y*d.h;
      for(const plane of d.planes){
        const a=floor((u-plane.x)*16/side),b=floor((v-plane.y)*16/side);
        if(a>=0&&a<16&&b>=0&&b<16)return {x:(at(a,15-b,z)+.5)/4096,y:.25};
      }
      const a=(u-deck.x)/deck.w,b=(v-deck.y)/deck.h;
      if(a>=0&&a<1&&b>=0&&b<1){
        const slice=rack?floor(16*a):d.short?14-2*floor(8*b)+floor(2*a):15-floor(16*b);
        return {x:(slice+.5)/16,y:.75};
      }
      return null;
    }
  };
}

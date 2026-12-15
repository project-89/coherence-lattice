// Illustrations for the five notebooks. Every mark follows the example's input.
// The studio owns the canvas, backdrop, slider, accessibility and redraw.
import {ice,gold,chalk,grid} from '../physics/observatory.js';

const mist='#afc9d8',ink='#071725',rose='#ffa58c';
const captions={
  information:'Each lamp represents one of 32 equally likely possibilities, with gold marking the event whose surprise you measure below.',
  transformers:'The token ID picks a row in the frozen table, and the first coordinate of that row becomes the output.',
  zeronn:'Solid arches link a moon and a tide within the chosen distance, while dotted arches show the pairs still out of reach.',
  foldcore:'Gold moves east before turning, blue moves east after turning and the dotted chord joins the two endings.',
  organism:'Each column is one world, with a left action required above and a right action required below for a complete pair.'
};
const compact=x=>String(Number(x.toFixed(2)));
function patch(c,x,y,w,h,r,fill,border){
  c.beginPath();c.roundRect(x,y,w,h,r);
  if(fill){c.fillStyle=fill;c.fill();}
  if(border){c.strokeStyle=border;c.lineWidth=1;c.stroke();}
}

function information(v,x,y) {
  const {w,h,ctx:c}=v, lit=Math.round(32*x);
  const columns=w<480?8:16,rows=32/columns;
  const pitch=Math.min((w-30)/columns,45);
  const rise=Math.min((h-87)/rows,45);
  const r=Math.min(pitch*.29,rise*.31),width=Math.min(w-38,pitch*columns);
  const left=(w-width)/2,right=w-left;
  v.text(lit+' / 32 gold',left,22,gold,14,'left');
  v.text(compact(y)+(y===1?' bit':' bits'),right,22,chalk,14,'right');
  const mid=(h-24)/2;
  for(let i=0;i<32;i++){
    const a=w/2+(i%columns-(columns-1)/2)*pitch;
    const b=mid+(Math.floor(i/columns)-(rows-1)/2)*rise;
    if(i<lit) {
      v.glow(a,b,r*2.7,gold,.42);
      v.circle(a,b,r,gold,false,1);
      v.star(a,b,r*.67,gold);
    } else {
      v.circle(a,b,r,'#153d52',true);
      v.circle(a,b,r,'#5886a0');
      v.circle(a,b,r*.59,'#6fcbda',true);
      v.circle(a-r*.2,b-r*.22,r*.18,'#bef1f3',true);
    }
  }
  // A ruler where a complete block corresponds to one bit.
  const step=width/5;
  for(let j=0;j<5;j++){
    const a=left+j*step,b=h-39,q=Math.min(1,Math.max(0,y-j));
    patch(c,a,b,step-4,7,3,'#36576b');
    if(q>0)patch(c,a,b,(step-4)*q,7,3,ice);
  }
  v.text('0 bits',left,h-17,mist,12,'left');
  v.text('5 bits',right,h-17,mist,12,'right');
}

function transformers(v,x,y) {
  const {w,h,ctx:c}=v;
  const width=Math.min(w-26,490),left=(w-width)/2;
  const row=(h-35)/6,col=(width-54)/4;
  const cx=i=>left+54+col*(i+.5);
  v.text('ID',left+23,19,mist,12);
  for(let i=0;i<4;i++)v.text(i===0?'First':'#'+(i+1),cx(i),19,i===0?gold:mist,12);
  for(let i=0;i<6;i++){
    const mid=30+(i+.5)*row,active=i===x;
    if(active)patch(c,left,mid-row*.46,width,row*.92,7,'#225468','#91e9ec99');
    else if(i%2===0)patch(c,left,mid-row*.46,width,row*.92,7,'#87d4ed08');
    v.text(String(i),left+23,mid,active?ice:mist,14);
    if(active)v.arrow(left+width*.003+4,mid,left+15,mid,ice,1.5);
    const values=[i%3-1,1,i,0];
    for(let j=0;j<4;j++){
      if(active && j===0)patch(c,cx(j)-col*.41,mid-row*.40,col*.82,row*.8,5,gold);
      const number=active && j===0?y:values[j];
      v.text(String(number).replace('-','−'),cx(j),mid,active?(j===0?ink:chalk):mist,14);
    }
  }
  v.line(left+48,8,left+48,h-8,grid);
}

function zeronn(v,x,y) {
  const {w,h,ctx:c}=v;
  const words=['tide','rain','moon','tide','moon','rain','tide'];
  const step=Math.min((w-48)/6,102),left=w/2-step*3,at=i=>left+i*step;
  const base=h-57,scale=(base-51)/4,small=step<49;
  v.text('Reach '+x,18,22,mist,13,'left');
  v.text(y+(y===1?' link':' links'),w-18,22,ice,14,'right');
  v.line(left,base,at(6),base,grid,1.5);
  for(const a of [2,4])for(const b of [0,3,6]){
    const d=Math.abs(a-b),active=d<=x;
    if(!active)c.setLineDash([2,5]);
    const start=at(Math.min(a,b)),end=at(Math.max(a,b));
    v.path(t=>[start+(end-start)*(.5-.5*Math.cos(Math.PI*t)),base-d*scale*Math.sin(Math.PI*t)],
      active?ice:'#58809c99',active?2:1.2,48);
    c.setLineDash([]);
  }
  for(let i=0;i<7;i++){
    const kind=words[i],colour=kind==='moon'?gold:kind==='tide'?ice:mist;
    if(kind==='rain')v.circle(at(i),base,3,colour,true);
    else v.star(at(i),base,4.5,colour);
    const row=base+20+(small&&i%2?19:0);
    if(small&&i%2)v.line(at(i),base+8,at(i),row-10,'#6991a5');
    v.text(kind,at(i),row,colour,small?12:14);
  }
}

function foldcore(v,x,y) {
  const {w,h,ctx:c}=v,mid=w/2;
  const angle=x*Math.PI/180,cy=h-43,r=Math.min((h-98),w*.38);
  const end=mid+r,X=mid+r*Math.cos(angle),Y=cy-r*Math.sin(angle);
  v.text('Step, turn',mid-14,22,gold,13,'right');
  v.text('Turn, step',mid+14,22,ice,13,'left');
  v.line(mid,14,mid,30,grid);
  const pt=t=>[mid+r*Math.cos(t),cy-r*Math.sin(t)];
  v.path(t=>pt(t*Math.PI),'#436279',1.25);
  for(let i=0;i<=12;i++){
    const a=Math.PI*i/12;
    v.line(mid+r*.96*Math.cos(a),cy-r*.96*Math.sin(a),...pt(a),grid);
  }
  v.path(t=>pt(t*angle),gold,1.7);
  v.line(mid-r-9,cy,end+9,cy,grid);
  v.arrow(mid,cy,end,cy,ice,2);
  v.arrow(mid,cy,X,Y,gold,2);
  c.setLineDash([3,4]);v.line(end,cy,X,Y,chalk,2.2);c.setLineDash([]);
  v.circle(mid,cy,3,chalk,true);
  v.star(end,cy,5.5,ice);v.star(X,Y,4.6,gold);
  if(x===0)v.circle(end,cy,8,ice);
  v.text('Distance  '+compact(y),mid,h-17,chalk,14);
}

function organism(v,x,y){
  const {w,h,ctx:c}=v,width=Math.min(w-26,654),pitch=width/12;
  const left=(w-width)/2,top=h*.36,bottom=h*.63,r=Math.min(pitch*.35,13);
  v.text('Left needed',left,22,mist,13,'left');
  v.text('12 / 12',w-left,22,ice,13,'right');
  for(let i=0;i<12;i++){
    const a=left+(i+.5)*pitch,ok=i<x;
    patch(c,a-r*1.14,top-r*1.4,r*2.28,bottom-top+r*2.8,r*1.14,ok?'#24627461':'#0c1d2f66',ok?'#64c5cd':'#345670');
    v.line(a,top+r,a,bottom-r,ok?'#85d3d687':'#304b5e',1);
    for(const second of [false,true]){
      const y0=second?bottom:top,dir=second&&ok?1:-1,colour=second&&!ok?rose:ice;
      v.circle(a,y0,r*.97,ink,true);
      v.arrow(a-dir*.72*r,y0,a+dir*.72*r,y0,colour,w<370?1.6:2.1);
    }
  }
  v.text('Right needed',left,h-39,mist,13,'left');
  v.text(x+' / 12',w-left,h-39,x===12?ice:rose,13,'right');
  v.text(x+(x===1?' pair':' pairs')+'   ·   '+y+' correct actions',w/2,h-15,chalk,13);
}

const {PI,sin,cos,min,max,sqrt,log2,exp,abs,round}=Math;
const rad=PI/180;
const num=(x,n=2)=>String(Number(x.toFixed(n))).replace('-','−');
const percent=p=>num(p*100,1)+'%';
const bits=x=>num(x,3)+(abs(Number(x.toFixed(3)))===1?' bit':' bits');
const signed=x=>(x>1e-8?'+':'')+num(x);
const catalogue={};
function add(id,i,description,draw) {
  (catalogue[id]??=[])[i]={description,draw};
}
for(const [id,draw] of Object.entries({information,transformers,zeronn,foldcore,organism})){
  add(id,0,captions[id],({v,x,y})=>draw(v,x,y));
}
export function caption(id,i){return catalogue[id]?.[i]?.description||'';}
export function illustrate(v,id,i,x,y) {
  if(!caption(id,i)||v.w<1||v.h<1)return;
  const {ctx:c,w,h}=v,mid=w/2,cy=h/2;
  const W=min(w-32,570),H=h-80,L=mid-W/2,R=mid+W/2,T=40,B=h-40;
  const title=s=>v.text(s,mid,20,chalk,13);
  const read=(s,col=gold)=>v.text(s,mid,h-18,col,14);
  const dash=(a,b,col=mist)=>{
    c.setLineDash([3,4]);v.line(...a,...b,col,1.45);c.setLineDash([]);
  };
  function arrow(a,b,col=ice,width=2.2){
    if(Math.hypot(a[0]-b[0],a[1]-b[1])<.005)v.circle(...a,2.5,col,true);
    else v.arrow(...a,...b,col,width);
  }
  function badge(px,py,t,col=ice){
    const size=max(36,10+7.4*t.length);
    patch(c,px-size/2,py-12,size,24,7,ink,col+'9a');
    v.text(t,px,py,col,12);
  }
  // A shared origin, scale and zero for geometric comparisons.
  function plane(x0,x1,y0,y1) {
    const s=min(W/(x1-x0),H/(y1-y0));
    const at=(u,q)=>[mid+s*(u-(x0+x1)/2),cy-s*(q-(y0+y1)/2)];
    for(let j=Math.ceil(x0);j<=x1;j++)v.line(...at(j,y0),...at(j,y1),j?'#7294aa26':grid);
    for(let j=Math.ceil(y0);j<=y1;j++)v.line(...at(x0,j),...at(x1,j),j?'#7294aa26':grid);
    return {s,at,O:at(0,0)};
  }
  function track(at,values,cols){
    let z=L;
    patch(c,L,at-6,W,12,6,'#344f62');
    values.forEach((p,j)=>{
      if(p>0)patch(c,z,at-6,W*p,12,min(W*p/2,5),cols[j]);
      z+=W*p;
    });
  }
  function bar(at,name,value,len,col){
    v.text(name,L,at-17,mist,12,'left');
    v.text(value,R,at-17,col,13,'right');
    track(at,[len],[col]);
  }
  function shares(values,labels,highlight=0){
    const gap=W/values.length, base=B-20, height=base-T-14;
    for(let j=0;j<values.length;j++){
      const p=values[j],q=L+gap*(j+.5),d=min(46,gap*.58),col=j===highlight?gold:ice;
      patch(c,q-d/2,base-height,d,height,5,'#8cbfd81c','#64879966');
      if(p>0)patch(c,q-d/2,base-height*p,d,height*p,min(4,height*p*.5),col);
      v.text(percent(p),q,T+1,col,values.length>4&&w<370?10:12);
      v.text(labels[j],q,B-3,j===highlight?gold:chalk,12);
    }
  }
  function metric(label,value,pos,col=ice){
    const radius=min(18, W/19);
    v.glow(pos,cy,radius*3,col,.13);
    v.text(label,pos,cy-28,mist,12);
    badge(pos,cy+2,value,col);
  }
  function stack(at,count,total,col){
    const step=W/total;
    for(let j=0;j<total;j++)patch(c,L+step*j,at-8,step*.82,16,min(3,step*.3),j<count?col:'#335061');
  }
  c.save();
  catalogue[id][i].draw({v,x,y,c,w,h,mid,cy,W,H,L,R,T,B,title,read,dash,arrow,badge,plane,bar,track,shares,metric,stack});
  c.restore();
}

// Information. Probabilities are areas or lengths and the bit costs are
// labelled separately so a probability cannot be mistaken for an entropy.
add('information',1,'Blue and gold split the possible flashes while the two lines show their contributions to average surprise.',
  ({v,c,x,y,L,R,cy,H,W,title,read})=>{
    title('Two colours, one lamp');
    const r=min(H*.42,W*.204),a=L+r+2;
    v.glow(a,cy,r*1.45,ice,.15);v.circle(a,cy,r,gold,true);
    if(x>0){
      c.fillStyle=ice;c.beginPath();c.moveTo(a,cy);
      c.arc(a,cy,r,-PI/2,2*PI*x-PI/2);c.closePath();c.fill();
    }
    v.circle(a,cy,r*.68,ink,true);v.text(percent(x),a,cy,ice,13);
    for(const [p,t,col] of [[x,cy-23,ice],[1-x,cy+23,gold]]){
      const b=a+r+18, contribution=p>0?-p*log2(p):0;
      v.text(num(contribution,3)+' bits',b,t-10,col,12,'left');
      v.line(b,t+6,R,t+6,grid,5);
      if(contribution>0)v.line(b,t+6,b+(R-b)*contribution/.55,t+6,col,5);
    }
    read('Average   '+bits(y));
  });

add('information',2,'Read across from each possible first colour, with brighter paths showing more likely outcomes for the next lamp.',
  ({v,x,y,mid,cy,W,H,title,read})=>{
    title('First lamp  →  Second lamp');
    const l=mid-W*.39,r=mid+W*.39,up=cy-H*.34,down=cy+H*.34;
    for(const [from,to,p,col] of [[up,down,1-x,gold],[down,up,1-x,ice],[up,up,x,ice],[down,down,x,gold]]){
      v.line(l,from,r,to,p>0?col+'b0':'#35516b55',.6+p*5);
    }
    for(const q of [l,r]){v.star(q,up,8,ice);v.star(q,down,8,gold);}
    patch(v.ctx,mid-56,cy-12,112,24,12,ink);
    v.text(percent(x)+' copy',mid,cy,chalk,12);
    read('Shared   '+bits(y));
  });

add('information',3,'The observed split stays halfway while your forecast shifts, with blue on the left and gold on the right.',
  ({v,x,y,L,R,T,B,W,track,read})=>{
    for(const [t,p,label] of [[T+23,.5,'Observed'],[B-12,x,'Forecast']]){
      v.text(label,L,t-20,chalk,13,'left');v.text(percent(p)+' blue',R,t-20,ice,12,'right');
      track(t,[p,1-p],[ice,gold]);
      v.circle(L+W*p,t,4,ink,true);
    }
    read('Extra   '+bits(y)+' per flash');
  });

add('information',4,'Gold is the true partner and the three blue distractors divide the probability left over after the temperature changes.',
  ({y,shares,title,read})=>{
    const p=2**(-y),d=(1-p)/3;
    title('Four traces compete');shares([p,d,d,d],['Partner','B','C','D']);
    read('Loss   '+bits(y));
  });

add('information',5,'The rightmost mark is the three-bit limit for eight slots, and the arrow subtracts the expected loss.',
  ({v,x,y,L,R,W,T,B,title,read,arrow})=>{
    title('Eight slots · one hidden partner');
    for(let j=0;j<8;j++){
      const q=L+W*(j+.5)/8;
      v.circle(q,T+18,11,'#3f7086');v.text('?',q,T+18,ice,13);
    }
    const pos=q=>L+(q+2)*W/5;
    v.line(L,B-27,R,B-27,grid,1.5);
    for(let j=-2;j<=3;j++){
      v.line(pos(j),B-32,pos(j),B-22,j?grid:chalk);
      v.text(num(j),pos(j),B-8,mist,11);
    }
    arrow([R,B-40],[pos(y),B-40],gold,2.6);v.star(pos(y),B-40,3.5,gold);
    read('3 − '+num(x)+' = '+bits(y),y<0?rose:gold);
  });

add('information',6,'Each arrow is compared with every arrow, including itself, with blue tiles for equal directions and coral for opposite ones.',
  ({v,x,y,c,W,H,cy,mid,title,read})=>{
    title('All 64 ordered pairs');
    const step=min(H/8,W/18),left=mid-step*8.8,top=cy-4*step;
    for(let i=0;i<8;i++){
      const dir=i<x?1:-1,a=left+(i%2)*step*3.3,b=cy+(Math.floor(i/2)-1.5)*step*1.65;
      v.arrow(a+(1-dir)*step,b,a+(1+dir)*step,b,dir===1?gold:ice,2);
      for(let j=0;j<8;j++)patch(c,mid+j*step,top+i*step,.84*step,.84*step,2,(i<x)===(j<x)?ice:rose);
    }
    read('Mean score   '+num(y,3));
  });

add('information',7,'The two east rows share one sum and the west row has another, with a vertical mark at the average of all three.',
  ({v,x,y,L,R,W,T,H,title,read,dash})=>{
    title('Row sums before taking logs');
    const z=L+46,w=R-z-40;
    [2*x+1,2*x+1,x+2].forEach((sum,i)=>{
      const a=T+H*(i+.5)/3;
      v.text(i<2?'East':'West',L,a,mist,12,'left');
      v.line(z,a,z+w,a,grid,5);
      v.line(z,a,z+w*sum/33,a,i===2?ice:gold,6);
      v.text(num(sum),R,a,chalk,12,'right');
    });
    const mean=z+w*(5*x+4)/99;
    dash([mean,T],[mean,T+H],chalk);read('Gap   '+num(y,3)+' thousandths');
  });

// Transformer snapshots. These show one frozen comparison at a time.
add('transformers',1,'Each pair shares a zero line, with the raw coordinate in blue and its normalised copy in gold.',
  ({v,x,y,cy,W,H,L,B,title,read})=>{
    title('Original and normalised');
    const a=W/4,s=(H*.5-14)/3;
    for(let j=0;j<4;j++){
      const z=L+(j+.5)*a,value=[x,-x,1,-1][j],normal=value/sqrt(x*x/2+.75);
      v.line(z-a*.35,cy-7,z+a*.35,cy-7,grid);
      for(const [side,hue,n] of [[-1,ice,value],[1,gold,normal]]){
        const k=z+side*a*.1;
        v.line(k,cy-7,k,cy-7-n*s,hue,5);
        v.circle(k,cy-7-n*s,3.2,hue,true);
      }
      v.text('#'+(j+1),z,B-3,mist,12);
    }
    read('First coordinate   '+num(y,3));
  });

add('transformers',2,'The query and key multiply down each column, then the four products are added and divided by two.',
  ({v,x,y,L,T,H,W,title,read})=>{
    title('Multiply matching coordinates');
    const rows=[[2,-1,0,1],[x,1,1,3],[2*x,-1,0,3]];
    rows.forEach((row,i)=>{
      const t=T+(i+.5)*H/3;
      v.text(['Query','Key','Product'][i],L,t,mist,12,'left');
      row.forEach((value,j)=>{
        const q=L+61+(W-61)*(j+.5)/4;
        if(!i)v.line(q,t+11,q,t+H*2/3-11,grid);
        v.circle(q,t,13,ink,true);v.text(num(value),q,t,i===2?gold:ice,13);
      });
    });
    read('Sum   '+num(2*y)+'   ÷   2   =   '+num(y));
  });

add('transformers',3,'Blue is the query and gold the key, with the same pair shown again after shifting both positions forward by three.',
  ({v,x,y,cy,mid,W,H,title,read})=>{
    title('Shift both positions together');
    const r=min(H*.38,W*.19);
    for(const [delta,pos] of [[0,mid-W*.24],[3,mid+W*.24]]){
      v.dial(pos,cy-7,r);v.hand(pos,cy-7,r*.85,delta*PI/2,ice);
      v.hand(pos,cy-7,r*.59,(delta+x)*PI/2,gold);
      v.text(delta===0?'Original':'Shifted',pos,cy+r+9,mist,12);
    }
    read('Dot product   '+num(y));
  });

add('transformers',4,'Only the two visible scores divide the strip and the future token contributes no weight to either share.',
  ({v,x,y,L,R,W,T,B,track,badge,read})=>{
    ['First','Second','Future'].forEach((s,i)=>{
      const a=L+W*(i+.5)/3;
      v.text(s,a,T+4,mist,12);badge(a,T+32,[num(x),'0','5'][i],i===0?gold:i===1?ice:rose);
      if(i===2)v.line(a-21,T+46,a+21,T+17,rose,2.3);
    });
    track(B-29,[y,1-y],[gold,ice]);
    v.text(percent(y),L,B-8,gold,12,'left');v.text(percent(1-y),R,B-8,ice,12,'right');
    read('Future share   0%');
  });

add('transformers',5,'Blue runs east, the fixed write goes three north and the gold diagonal is the sum.',
  ({v,x,y,L,W,H,cy,title,read,arrow})=>{
    title('A sideways write');
    const s=min(W/11,H/4),a=L+(W-10*s)/2,b=cy+1.5*s;
    for(let j=0;j<=10;j++)v.line(a+j*s,b-3.5*s,a+j*s,b+s*.3,'#48637b55');
    arrow([a,b],[a+s*x,b],ice);arrow([a+s*x,b],[a+s*x,b-3*s],chalk);
    arrow([a,b],[a+s*x,b-3*s],gold,2.6);
    v.path(t=>[a+s*.8*cos(t*y*rad),b-s*.8*sin(t*y*rad)],gold,1.5);
    read('Turn   '+num(y,1)+'°');
  });

add('transformers',6,'Read the same row through the first map, the rectifier, the second map and the final residual addition.',
  ({v,x,y,L,W,cy,title,read,metric})=>{
    title('One row passes through four steps');
    const a=3*x-1,b=max(0,a);
    [a,b,2*b,y].forEach((n,i)=>{
      const p=L+(i+.5)*W/4;
      metric(['Map','Clip','Double','Add ½'][i],num(n),p,i===3?gold:ice);
      if(i<3)v.arrow(p+22,cy+2,p+W/4-22,cy+2,mist,1.4);
    });
    read(a<0?'No write below the threshold':'Write   '+num(2*b));
  });

add('transformers',7,'The gold bar gives the probability of the observed token and all five alternatives have the same score.',
  ({y,title,shares,read})=>{
    const p=2**(-y);
    title('Which token came next?');shares([p,...Array(5).fill((1-p)/5)],['A','B','C','D','E','F']);
    read('Observed A   ·   '+bits(y));
  });

// Word geometry. Use the same unit-circle convention for the tangent step,
// a measured displacement and a held-out comparison.
add('zeronn',1,'The vertical step at the east tip is tangent to the circle, then the gold tip is returned to unit length.',
  ({v,x,y,title,read,plane,arrow,dash})=>{
    title('Step sideways, then renormalise');
    const {at,O,s}=plane(-1.6,1.6,-2.25,2.25);
    v.circle(...O,s,grid);arrow(O,at(1,0),ice);arrow(at(1,0),at(1,x),chalk);
    dash(O,at(1,x));
    const p=at(1/sqrt(1+x*x),y);
    arrow(O,p,gold);v.star(...p,3.4,gold);
    dash(at(0,y),p,gold);v.circle(...at(0,y),2.6,gold,true);
    read('Final height   '+num(y,3));
  });

add('zeronn',2,'Ten arrows share two axes, and their proportions determine the two entries of the mean outer product.',
  ({v,x,y,L,R,W,T,B,track,title,read})=>{
    title('Two possible directions');
    const d=min(15,W/17);
    for(let j=0;j<10;j++){
      const pos=L+W*(j+.5)/10;
      v.circle(pos,T+22,d*.69,grid);
      if(j<x)v.arrow(pos-d*.54,T+22,pos+d*.54,T+22,ice,2);
      else v.arrow(pos,T+22+d*.54,pos,T+22-d*.54,gold,2);
    }
    track(B-32,[x/10,1-x/10],[ice,gold]);
    v.text('East  '+num(x/10),L,B-10,ice,12,'left');v.text('North  '+num(1-x/10),R,B-10,gold,12,'right');
    read('Effective directions   '+num(y,2));
  });

add('zeronn',3,'The two bars use the same capital scale as the exponent changes, and their difference decides which configuration scores higher.',
  ({x,y,T,B,bar,title,read})=>{
    const a=.9*2**x,b=.6*4**x;
    title('Agreement × dimension weight');
    bar(T+30,'Before  ·  2 axes',num(a,3),a/4.8,ice);
    bar(B-8,'After  ·  4 axes',num(b,3),b/4.8,gold);
    read('Change   '+signed(y),y<0?rose:gold);
  });

add('zeronn',4,'After removing a common rotation the dashed line measures the remaining displacement of one old landmark.',
  ({v,x,y,plane,title,read,arrow,dash})=>{
    title('The same landmark, twice');
    const {O,at,s}=plane(-.26,1.26,-.2,1.2);
    const A=at(1,0),B=at(cos(rad*x),sin(rad*x));
    v.path(t=>at(cos(t*PI/2),sin(t*PI/2)),grid);
    arrow(O,A,ice);arrow(O,B,gold);dash(A,B);
    v.star(...A,4,ice);v.star(...B,4,gold);
    if(!x)v.circle(...A,s*.092,ice);
    read('Tip separation   '+num(y,3));
  });

add('zeronn',5,'The held-out arrow casts a gold shadow towards its partner and a blue shadow towards its rival.',
  ({v,x,y,plane,title,read,arrow,dash})=>{
    title('Partner east   ·   rival north');
    const {at,O}=plane(-.2,1.2,-.2,1.2);
    const a=cos(rad*x),b=sin(rad*x),Q=at(a,b);
    v.path(t=>at(cos(t*PI/2),sin(t*PI/2)),grid);
    dash(at(a,0),Q);dash(at(0,b),Q);
    v.line(...O,...at(a,0),gold,5);v.line(...O,...at(0,b),ice,5);
    arrow(O,Q,chalk);v.star(...Q,3.5,chalk);
    read(abs(y)<1e-8?'Partner and rival tie':'Partner lead   '+signed(y));
  });

add('zeronn',6,'Each strip counts retrieved partners among forty passages, with positions sorted by outcome rather than by passage identity.',
  ({v,x,y,L,R,T,B,title,read,stack})=>{
    title('Same passages, different dimensions');
    for(const [t,n,s,col] of [[T+30,25,'Smaller map',ice],[B-9,x,'Larger map',gold]]){
      v.text(s,L,t-21,mist,12,'left');v.text(n+' / 40',R,t-21,col,12,'right');
      stack(t,n,40,col);
    }
    read(signed(y)+' percentage points');
  });

add('zeronn',7,'Gold shows the probability of a target chosen before the intervention and blue shows the competing continuation.',
  ({v,x,y,L,R,T,B,W,title,read,track})=>{
    title('Two possible continuations');
    const p=1/(1+exp(-x));
    for(const [t,k,label] of [[T+32,.5,'Original'],[B-10,p,'With direction']]){
      v.text(label,L,t-19,mist,12,'left');v.text(percent(k),R,t-19,gold,12,'right');
      track(t,[k,1-k],[gold,ice]);v.circle(L+W*k,t,4,ink,true);
    }
    read('Log gain   '+num(y,3)+' nats');
  });

// Affine memory. Every diagram applies the stated operation in order.
add('foldcore',1,'Blue ends at the point before the quarter turn and gold ends after it, with a dashed projection onto the east axis.',
  ({v,x,y,plane,title,read,arrow,dash})=>{
    title('Inject, then turn 90°');
    const {at,O}=plane(-6,6,-3.6,6.2);
    const start=at(1,1),a=at(3,1+x),b=at(y,3);
    v.circle(...start,2.7,ice,true);arrow(start,a,ice);
    v.path(t=>{
      const q=t*PI/2;
      return at(3*cos(q)-(1+x)*sin(q),3*sin(q)+(1+x)*cos(q));
    },'#9cb4c1',1.5);
    arrow(O,b,gold);v.star(...a,3.5,ice);v.star(...b,3.5,gold);
    dash(b,at(y,0),gold);
    read('Final east   '+num(y));
  });

add('foldcore',2,'First turn the older offset in blue, then add the gold displacement of five east and one south.',
  ({v,x,y,plane,title,read,arrow,dash})=>{
    title('Turn the old offset before adding');
    const {at,O}=plane(-5.6,8.6,-5.6,5.6);
    const q=x*rad,a=3*cos(q)-4*sin(q),b=3*sin(q)+4*cos(q);
    const P=at(a,b),Q=at(y,b-1);
    dash(O,at(3,4),mist);
    v.path(t=>at(3*cos(t*q)-4*sin(t*q),3*sin(t*q)+4*cos(t*q)),grid);
    arrow(O,P,ice);arrow(P,Q,gold);v.star(...Q,3.5,gold);dash(Q,at(y,0),gold);
    read('Combined east   '+num(y));
  });

add('foldcore',3,'The upper route applies three pages and the lower route combines the last two into one, preserving the final position.',
  ({v,x,y,L,W,T,B,title,read,badge})=>{
    title('Two ways to group the pages');
    const t1=T+27,t2=B-13;
    for(const [t,values,labels] of [[t1,[x,x+2,2-x,y],['Start','+2','Turn, +4','+3']],
      [t2,[x,x+2,y],['Start','+2','Turn, +7']]]){
      values.forEach((a,i)=>{
        const z=L+27+i*(W-54)/(values.length-1);
        const last=i===values.length-1;
        v.text(labels[i],z,t-22,mist,11.5);
        badge(z,t,num(a),last?gold:ice);
        if(!last)v.arrow(z+21,t,z+(W-54)/(values.length-1)-21,t,grid,1.6);
      });
    }
    read('Both end at   '+num(y));
  });

add('foldcore',4,'Blue points along the correct east axis and the gold hand shows the accidental turn from a mismatched frame.',
  ({v,x,y,plane,title,read,arrow,dash})=>{
    title('A join between two compasses');
    const {at,O,s}=plane(-.35,1.35,-1.16,1.16);
    const P=at(cos(x*rad),y);
    v.path(t=>at(cos(t*PI-PI/2),sin(t*PI-PI/2)),grid);
    arrow(O,at(1,0),ice);
    dash(P,at(0,y));arrow(O,P,gold);v.star(...P,3.6,gold);
    v.circle(...O,s*.05,chalk,true);
    read('Unwanted north   '+num(y,3));
  });

add('foldcore',5,'The blue and gold legs are offset slightly so you can see both passes along the same route.',
  ({v,x,y,cy,H,mid,title,read,arrow})=>{
    title('Out and back along one line');
    const b=cy+H*.41,a=b-H*.82*x/10;
    for(let j=0;j<=10;j++){
      const t=b-j*H*.082;
      v.line(mid-3,t,mid+3,t,grid);
    }
    arrow([mid-12,b],[mid-12,a],ice);
    arrow([mid+12,a],[mid+12,b],gold);
    v.star(mid,a,3.5,gold);
    v.text('North',mid-24,a,mist,12,'right');
    v.text('Home',mid+24,b,mist,12,'left');
    read(num(y)+' travelled   ·   0 net');
  });

add('foldcore',6,'Each page icon is one question, with a check for an answer, a cross for a reading failure and a dash for a missed page.',
  ({v,x,y,c,W,L,cy,title,read})=>{
    title('Eight questions in cold storage');
    const pitch=W/8,d=min(36,pitch*.73);
    for(let j=0;j<8;j++){
      const z=L+pitch*(j+.5),ok=j<x-2,miss=j>=x,col=ok?ice:miss?mist:rose;
      patch(c,z-d/2,cy-d*.72-6,d,d*1.44,4,ink,col);
      const r=d*.22;
      v.line(z-r,cy-6-r*1.55,z+r,cy-6-r*1.55,col);
      if(ok){v.line(z-r,cy-4,z-r*.25,cy-4+r*.8,col,2);v.line(z-r*.25,cy-4+r*.8,z+r,cy-4-r*.65,col,2);}
      else if(miss)v.line(z-r,cy-4,z+r,cy-4,col,2);
      else for(const d of [-1,1])v.line(z-r,cy-4+d*r,z+r,cy-4-d*r,col,2);
    }
    v.text((8-x)+' missed   ·   2 failed reads',L+W/2,cy+42,mist,12);
    read(y+' unanswered');
  });

add('foldcore',7,'Each added page can spend another 0.015 of the error allowance, with the central line marking the decision boundary.',
  ({v,x,y,W,L,R,mid,cy,title,read})=>{
    title('Where the guarantee ends');
    const step=W/16;
    for(let i=0;i<16;i++){
      const p=L+step*(i+.5),col=i<8?ice:rose;
      patch(v.ctx,p-step*.4,cy-12,step*.8,24,3,i<x?col:'#233a4a',i===x-1?chalk:null);
    }
    v.line(mid,cy-24,mid,cy+24,chalk,1.3);
    v.text('0.12',mid,cy-36,chalk,12);
    v.text('0',L,cy+34,mist,11,'left');v.text('0.24',R,cy+34,mist,11,'right');
    read('Allowance left   '+num(y,3),y>0?ice:rose);
  });

// Matched histories. Declines, wrong choices and missing evidence are
// displayed separately whenever the supplied experiment distinguishes them.
add('organism',1,'The marker is the pulsed reading, blue is the internal contribution and the remaining signed arrow is the inferred drive.',
  ({v,x,y,L,W,R,T,B,title,read})=>{
    title('Pulsed reading   ·   0.6');
    for(const [q,p,label] of [[T+30,.4,'Untouched twin'],[B-15,.5*x,'Assumed pull']]){
      const target=L+W*.75,end=L+W*p/.8,col=p>.6?rose:gold;
      v.text(label,L,q-19,mist,12,'left');v.text(num(p,3),R,q-19,ice,12,'right');
      v.line(L,q,R,q,grid,3);
      if(p>0)v.line(L,q,end,q,ice,5);
      v.line(target,q-7,target,q+8,chalk,1);
      if(abs(.6-p)>1e-7)v.arrow(end,q+9,target,q+9,col,2);
    }
    read('Drive error   '+num(y,3));
  });

add('organism',2,'Two distance ranges widen around scores 0.4 apart and touch when the guaranteed lead disappears.',
  ({v,x,y,W,L,H,cy,title,read,dash})=>{
    title('Can the distances overlap?');
    const at=t=>L+(t+.32)*W/1.04,span=x+.04;
    const a=cy-H*.21,b=cy+H*.21;
    for(const [d,t,col,label] of [[0,a,ice,'Nearer'],[.4,b,gold,'Further']]){
      const p=at(d),l=at(d-span),r=at(d+span);
      v.line(l,t,r,t,col+'87',11);v.line(l,t-9,l,t+9,col,1.5);v.line(r,t-9,r,t+9,col,1.5);
      v.star(p,t,3.5,col);v.text(label,p,t-21,col,12);
    }
    dash([at(span),a+10],[at(span),cy+4]);
    dash([at(.4-span),b-10],[at(.4-span),cy+4]);
    v.line(at(span),cy+4,at(.4-span),cy+4,y>0?ice:rose,2);
    read('Guaranteed lead   '+num(y),y>0?ice:rose);
  });

add('organism',3,'Each handover needs a positive margin and the ring identifies one of the weakest links on the route.',
  ({v,x,y,L,W,T,B,H,title,read})=>{
    title('Visit  →  Episode  →  Action');
    const base=T+H*.54,unit=H*.64;
    v.line(L,base,L+W,base,grid,1.5);
    const values=[.3,x,.2],weak=values.indexOf(y);
    values.forEach((margin,i)=>{
      const p=L+W*(i+.5)/3,a=base-margin*unit,col=margin<=0?rose:i===1?gold:ice;
      v.line(p,base,p,a,col,9);v.circle(p,a,4.5,col,true);
      if(i===weak)v.circle(p,a,9,chalk,false,1.5);
      v.text(num(margin),p,margin>=0?a-15:a+16,col,12);
    });
    read(y>0?'All three clear zero':'Withhold this route',y>0?ice:rose);
  });

add('organism',4,'The archive keeps its observation after the withdrawal at event six while the current support drops away.',
  ({v,x,y,L,W,cy,title,read,dash})=>{
    title('Withdraw the visit at event 6');
    const pos=j=>L+W*(j-.5)/10;
    for(const [t,label] of [[cy-25,'Archive'],[cy+30,'Current support']]){
      v.text(label,L,t-18,mist,11,'left');
      v.line(pos(1),t,pos(10),t,grid);
      for(let j=1;j<=10;j++){
        const colour=t<cy||j<6?ice:rose;
        v.circle(pos(j),t,4,j<=x?colour:grid,j<=x,1.4);
        if(t>cy && j>=6)v.line(pos(j)-3,t-3,pos(j)+3,t+3,ink,1.2);
      }
      v.circle(pos(x),t,8,gold,false,1.8);
    }
    dash([pos(6),cy-15],[pos(6),cy+20],rose);
    read('Event '+x+(y?'   ·   usable':'   ·   withdrawn'),y?ice:rose);
  });

add('organism',5,'The upper row marks six correct controls, and the lower row separates correct choices, errors and two refusals.',
  ({v,x,y,W,L,R,T,B,title,read})=>{
    title('Equal time, different plasticity');
    for(const [label,amount,t] of [['Frozen',6,T+30],['Adaptive',x,B-9]]){
      v.text(label,L,t-21,mist,12,'left');
      v.text(label==='Frozen'?'6 correct':x+' right · '+(8-x)+' wrong',R,t-21,ice,12,'right');
      const pitch=W/10,r=min(9,pitch*.34);
      for(let j=0;j<10;j++){
        const p=L+pitch*(j+.5);
        if(j<amount)v.star(p,t,r*.8,ice);
        else if(label==='Frozen')v.circle(p,t,r*.76,grid);
        else if(j<8){
          v.line(p-r*.56,t-r*.56,p+r*.56,t+r*.56,rose,2.4);
          v.line(p+r*.56,t-r*.56,p-r*.56,t+r*.56,rose,2.4);
        }else v.line(p-r*.65,t,p+r*.65,t,gold,2.6);
      }
    }
    read('2 refusals   ·   gain '+signed(y));
  });

add('organism',6,'The birth reader stays at thirteen while the developed reader is hypothetical except at the recorded tie.',
  ({v,x,y,W,L,R,T,B,title,read,stack})=>{
    title('DO-12 · same incomplete record');
    for(const [label,count,t,col] of [['Birth',13,T+29,ice],['Developed',x,B-8,gold]]){
      v.text(label,L,t-20,mist,12,'left');v.text(count+' / 36',R,t-20,col,12,'right');
      stack(t,count,36,col);
      const p=L+24*W/36;
      v.line(p,t-12,p,t+12,chalk,1.6);
    }
    read(y?'Hypothetical lead   '+signed(y):'Recorded tie   ·   13 each');
  });

add('organism',7,'Blue marks newly corrected choices, with two lost skills shown independently in coral.',
  ({v,x,y,W,L,R,T,B,title,read})=>{
    title('After the consequence comes back');
    for(const [t,count,label,col] of [[T+32,x,'Corrected',ice],[B-10,2,'Lost skills',rose]]){
      v.text(label,L,t-21,mist,12,'left');v.text(String(count),R,t-21,col,13,'right');
      const pitch=W/8;
      for(let i=0;i<8;i++){
        const p=L+(i+.5)*pitch;
        if(i<count){
          v.circle(p,t,9,col+'26',true);
          v.line(p-5,t,p+5,t,col,2.4);if(t===T+32)v.line(p,t-5,p,t+5,col,2.4);
        }else v.line(p-3,t,p+3,t,grid,1);
      }
    }
    read('Net change   '+signed(y),y<0?rose:gold);
  });

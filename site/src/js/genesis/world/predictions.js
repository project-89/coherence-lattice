// Two engravings of the same patch. A forecast stays still while the
// right-hand side advances. At the target time the auditing sample is held.
import {pixels} from '../gl.js';
import {side} from './optics.js';

const gold='#ffcb72',sky='#60cdf4',mist='#afc8d8',rose='#ff6493',ink='#f6ede1';
const fmt=k=>k.toLocaleString('en-US');
function cards(w,h){
  const cols=w>h*1.11||w>=490||h<260;
  const spacing=cols?Math.min(w*.052,55):13;
  const available=cols?Math.min((w-2*spacing)/2,h-55):Math.min(w-24,(h-spacing)/2-32);
  const size=Math.max(16,Math.floor(available));
  const pad=cols?0:15;
  const x=Math.floor(cols?(w-2*size-spacing)/2:(w-size)/2);
  const y=Math.floor(cols?(h-size)/2:(h-2*size-spacing-pad*2)/2);
  return [0,1].map(j=>({x:x+(cols?j*(size+spacing):0),
    y:y+(cols?0:j*(size+pad*2+spacing)),size,cols}));
}
function input(box,x,y){
  const a=(x-box.x)/box.size,b=(y-box.y)/box.size;
  return a>=0&&a<=1&&b>=0&&b<=1?{x:a,y:b}:null;
}
const bright=(rgb,t)=>'rgb('+rgb.map(x=>Math.round(x*t)).join(',')+')';

export function forecastRenderer(canvas) {
  const c=canvas.getContext('2d',{alpha:false});
  let hit=[];
  const shades=[gold,sky].map((_,j)=>Array.from({length:16},(v,i)=>bright(j?[91,207,252]:[255,191,103],.4+.6*i/15)));
  function caption(str,x,y,width,color,size=12,font='Inter Variable',align='center'){
    c.fillStyle=color;c.font='500 '+size+'px "'+font+'"';
    c.textAlign=align;c.textBaseline='middle';
    c.fillText(str,x,y,Math.max(12,width));
  }
  function drawMap(box,r,p,observed,predicted,now) {
    const {x:X,y:Y,size,cols}=box;
    const {truth,due,level}=r;
    const u=size/side, blind=p.blind&&predicted;
    const v=predicted?(blind?r.blind:r.height):observed;
    const w=cols?Math.max(size,Math.min((canvas.clientWidth-34)/2,size*1.5)):
      Math.max(size,Math.min(canvas.clientWidth-22,276));
    const f=Math.max(10.5,Math.min(14,size*.054));
    const middle=X+size/2;
    const small=size<164;
    const top=predicted?blind?'Mean only':'Forecast':truth?'Observed':'Live field';
    caption(top+' · '+(predicted||truth?due:now),middle,Y-(cols?14:11),w,predicted?gold:mist,f);
    c.fillStyle='#0a1928';c.fillRect(X,Y,size,size);
    for(let i=0;i<v.length;i++){
      const x=X+u*(i%side),y=Y+u*Math.floor(i/side);
      const open=predicted&&!blind&&!r.width[i];
      const above=v[i]>level;
      const wrong=predicted&&truth&&above!==(truth[i]>level);
      const wear=predicted&&!blind&&r.withheld[i];
      const k=Math.min(15,Math.floor(15*Math.abs(v[i]-level)));
      c.fillStyle=open?'#15293a':wear?'#ae85f6':wrong?rose:shades[+!above][k];
      c.fillRect(x,y,u+.1,u+.1);
      if(u>3.6){
        c.fillStyle=open?'#476175':wear?'#ddbcfe':wrong?'#ffefef':above?'#ffebbb':'#b8eeff';
        const a=Math.min(u*.23,1.43);
        c.fillRect(x+u*.5-a*.5,y+u*.5-a*.5,a,a);
      }
      if(!predicted||open||size<140)continue;
      const n=p.blind?r.limit:r.width[i];
      if(n>1&&(i%side)%n===0&&Math.floor(i/side)%n===0){
        c.strokeStyle='#07192678';c.lineWidth=.66;
        c.strokeRect(x,y,n*u,n*u);
      }
    }
    // The most recently touched tip and its possible downstream square.
    if(r.input!=null&&r.input>=0) {
      const x=X+u*(r.input%side),y=Y+u*Math.floor(r.input/side);
      const distance=predicted?r.reach:Math.min(now-r.touched,r.reach);
      c.save();c.beginPath();c.rect(X,Y,size,size);c.clip();
      const extent=distance*u;
      c.strokeStyle='#ffffff';c.lineWidth=1.1;
      c.strokeRect(x-extent,y-extent,2*extent+u,2*extent+u);
      c.restore();
    }
    const count=p.blind?side*side:r.offered-r.withdrawn;
    const errors=p.blind?r.naiveFailures:r.failures;
    const line=predicted?(count?fmt(count)+' predicted':'No predictions'):
      truth?(count?fmt(errors)+' wrong':'Nothing to score'):(due-now)+' to go';
    const hue=predicted?ink:!truth?mist:!count?'#a1b1bb':errors?rose:'#83e8d0';
    caption(line,middle,Y+size+(cols?15:11),w,hue,small?10.5:f,'IBM Plex Mono');
  }
  return {
    pick(x,y,{width,height}){
      if(!hit.length)return null;
      return input(hit[0],x*width,y*height)||input(hit[1],x*width,y*height);
    },
    draw(s,p,info){
      const {width:w,height:h}=info;
      const d=pixels(canvas,info);
      c.setTransform(d,0,0,d,0,0);
      c.fillStyle='#040b14';c.fillRect(0,0,w,h);hit=[];
      const r=s.forecast;
      if(!r){
        caption('Where will the wave be?',w/2,h*.48,w-24,ink,Math.min(38,w*.076),'Newsreader Variable');
        caption('Start a forecast on the living sheet.',w/2,h*.48+38,w-24,mist);
        return;
      }
      const layout=cards(w,h);
      if(!r.truth)hit=layout;
      const actual=r.truth||s.lens.levels[0].y;
      if(layout[0].cols){
        const midX=w/2,gap=layout[1].x-layout[0].x-layout[0].size;
        const t=Math.min(1,(s.f.t-r.start)/r.look);
        const length=Math.max(1,Math.min(15,gap*.37));
        c.beginPath();c.strokeStyle='#415667';c.moveTo(midX-length,h/2);c.lineTo(midX+length,h/2);
        c.lineTo(midX+length-4,h/2-4);c.moveTo(midX+length,h/2);c.lineTo(midX+length-4,h/2+4);c.stroke();
        c.beginPath();c.arc(midX+length*(2*t-1),h/2,2.5,0,Math.PI*2);c.fillStyle=gold;c.fill();
      }
      for(let j=0;j<2;j++)drawMap(layout[j],r,p,actual,j===0,s.f.t);
    }
  };
}

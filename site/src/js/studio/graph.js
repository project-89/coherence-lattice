import {surface,clock,ice,gold,grid,chalk} from '../physics/observatory.js';

const between=(x,a,b)=>Math.min(b,Math.max(a,x));
export function samples({fn,min,max,step,kind}) {
  const n=kind==='curve'?300:Math.round((max-min)/step);
  return Array.from({length:n+1},(_,i)=>{
    const x=Number((min+(max-min)*i/n).toPrecision(12));
    return [x,fn(x)];
  });
}
const fmt=(y,n=5)=>String(Math.abs(y)<1e-13?0:+y.toPrecision(n));
const axis=y=>fmt(y,3).length>8?y.toExponential(1):fmt(y,3);
export function graph(root,art,id){
  const el=s=>root.querySelector(s);
  const plot=el('#st-instrument').content.firstElementChild.cloneNode(true);
  const canvas=plot.querySelector('canvas'),control=plot.querySelector('input');
  const xOut=plot.querySelector('[data-x]'),yOut=plot.querySelector('[data-y]');
  const diagram=document.createElement('canvas'),note=document.createElement('div');
  diagram.className='st-diagram';
  diagram.setAttribute('role','img');
  note.className='st-caption';
  plot.prepend(diagram,note);
  canvas.before(plot.querySelector('.st-control'));
  el('[data-instrument]').append(plot);
  const view=surface(canvas),sketch=surface(diagram);
  let l,pts,lesson,x,low,high,at=0,dir=1,left,right;
  function draw(){
    if(!l||!view.w)return;
    const y=l.fn(x);
    xOut.textContent=fmt(x,8); yOut.textContent=fmt(y,6);
    control.value=x;
    control.setAttribute('aria-valuetext',l.input+' '+fmt(x,8)+'. '+l.output+' '+fmt(y,6));
    canvas.setAttribute('aria-label',l.input+' on the horizontal axis, '+l.output+' on the vertical axis. '+control.getAttribute('aria-valuetext'));
    if(!diagram.hidden&&sketch.w){
      sketch.backdrop();
      art.illustrate(sketch,id,lesson,x,y);
    }
    const {ctx,w,h}=view;
    const pad=l.kind==='bars'?Math.max(4,(w-88)/(2*pts.length)):0;
    left=61+pad;right=w-24-pad;
    const top=24,bottom=h-39;
    const X=a=>left+(a-l.min)/(l.max-l.min)*(right-left);
    const Y=b=>bottom-(b-low)/(high-low)*(bottom-top);
    view.backdrop();
    for(let j=0;j<=4;j++){
      const p=low+(high-low)*j/4;
      view.line(54,Y(p),w-18,Y(p),'#284458');
      view.text(axis(p),48,Y(p),'#bbd3e3',11.5,'right');
    }
    if(low<0&&high>0)view.line(54,Y(0),w-18,Y(0),'#7892a7',1.3);
    if(l.min<0&&l.max>0)view.line(X(0),top,X(0),bottom,grid);
    view.line(54,bottom,w-18,bottom,grid);
    const ticks=w>430?4:2;
    for(let j=0;j<=ticks;j++){
      const t=l.min+(l.max-l.min)*j/ticks;
      view.line(X(t),bottom,X(t),bottom+4,grid);
      if(Math.abs(X(t)-X(l.to))>34)view.text(axis(t),X(t),bottom+20,'#bbd3e3',12);
    }
    const xp=X(x),yp=Y(y);
    // Show the target on the input axis only. The output is for the
    // learner to estimate before moving the point.
    view.text(fmt(l.to),X(l.to),bottom+20,gold,13);
    view.circle(X(l.to),bottom,3.5,gold,true);
    if(l.kind==='bars'){
      const barWidth=Math.max(1,(right-left)/(pts.length-1)*.64);
      for(const [a,b] of pts){
        ctx.fillStyle=a===x?ice:'#307381';
        ctx.fillRect(X(a)-barWidth/2,Y(0),barWidth,Y(b)-Y(0));
        view.circle(X(a),Y(b),Math.min(2.5,barWidth/2),ice,true);
      }
    }else{
      const grad=ctx.createLinearGradient(0,top,0,bottom);
      grad.addColorStop(0,'#4fdfed4f');grad.addColorStop(1,'#63eaf603');
      ctx.beginPath();
      pts.forEach(([a,b],j)=>{
        if(l.kind==='steps'&&j)ctx.lineTo(X(a),Y(pts[j-1][1]));
        ctx.lineTo(X(a),Y(b));
      });
      ctx.strokeStyle=ice;ctx.lineWidth=2.35;ctx.stroke();
      ctx.lineTo(right,bottom);ctx.lineTo(left,bottom);ctx.closePath();
      ctx.fillStyle=grad;ctx.fill();
    }
    ctx.setLineDash([4,4]);
    view.line(xp,bottom,xp,yp,gold,1.3);
    view.line(54,yp,xp,yp,ice,1.1);
    ctx.setLineDash([]);
    view.star(xp,yp,5.8,gold);
    view.circle(xp,yp,10,gold);
    view.circle(xp,bottom,3,chalk,true);
  }
  function place(raw){
    const i=Math.round((raw-l.min)/l.step);
    x=Number(between(l.min+i*l.step,l.min,l.max).toPrecision(12));
  }
  const player=clock(canvas,view,plot.querySelector('[data-play]'),dt=>{
    const span=l.max-l.min;
    at+=dir*dt*span/Math.max(5,Math.min(12,span/l.step/6));
    if(at>=l.max||at<=l.min){at=between(at,l.min,l.max);dir*=-1;}
    place(at);
  },draw);
  new ResizeObserver(()=>{sketch.resize();draw();}).observe(diagram);
  function set(value){
    player.set(false);
    place(value);
    at=x;dir=x===l.max?-1:1;
    draw();
  }
  control.addEventListener('input',()=>set(Number(control.value)));
  plot.querySelector('[data-reset]').onclick=()=>set(l.from);
  function touch(event){
    const px=event.clientX-canvas.getBoundingClientRect().left;
    set(l.min+(l.max-l.min)*(px-left)/(right-left));
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touch(e);};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))touch(e);};
  return {set,plot,stop:()=>player.set(false),load(node,example,index){
    l=example;lesson=index;
    const text=art.caption(id,index);
    diagram.hidden=note.hidden=!text;
    diagram.setAttribute('aria-label',text||'');note.textContent=text||'';
    node.querySelector('[data-instrument]').append(plot);
    pts=samples(l);
    const values=pts.map(p=>p[1]);
    low=Math.min(...values);high=Math.max(...values);
    if(l.kind==='bars'){low=Math.min(0,low);high=Math.max(0,high);}
    if(high===low){low--;high++;}
    plot.querySelector('[data-x-name]').textContent=l.input;
    plot.querySelector('[data-y-name]').textContent=l.output;
    control.setAttribute('aria-label',l.input);
    for(const key of ['min','max','step'])control[key]=l[key];
    view.resize();sketch.resize();set(l.from);
  }};
}

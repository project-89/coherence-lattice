// Drawing primitives shared by the first six instruments. Coordinates are CSS pixels.
export const gold='#ffda9b', ice='#94eff0', blue='#90b9ff', chalk='#e1edf2', grid='#456479';
export function surface(canvas) {
  const ctx=canvas.getContext('2d');
  let width=0,height=0;
  function resize(){
    width=canvas.clientWidth; height=canvas.clientHeight;
    const d=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(width*d); canvas.height=Math.round(height*d);
    ctx.setTransform(d,0,0,d,0,0);
    ctx.lineJoin=ctx.lineCap='round';
  }
  resize();
  function glow(x,y,r,col,alpha=.28) {
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col); g.addColorStop(1,col.startsWith('#')?col+'00':col.replace('rgb(', 'rgba(').replace(')', ',0)'));
    ctx.save();ctx.globalAlpha*=alpha;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();
  }
  function backdrop(){
    ctx.fillStyle='#061320'; ctx.fillRect(0,0,width,height);
    glow(width*.36,height*.38,width*.57,'#144761',.5);
    glow(width*.86,height*.91,width*.4,'#392a37',.36);
  }
  function path(fn,color=grid,weight=1,steps=96){
    ctx.beginPath();
    for(let i=0;i<=steps;i++){
      const [x,y]=fn(i/steps);
      if(!i) ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke();
  }
  function line(x,y,X,Y,color=grid,weight=1){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke();
  }
  function circle(x,y,r,color=grid,fill=false,weight=1){
    ctx.beginPath();ctx.arc(x,y,Math.max(0,r),0,Math.PI*2);
    if(fill){ctx.fillStyle=color;ctx.fill();}
    else {ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke();}
  }
  function star(x,y,r,col=gold){
    glow(x,y,r*6,col,.4);circle(x,y,r,col,true);circle(x-.16*r,y-.2*r,r*.39,'#fffbee',true);
  }
  function arrow(x,y,X,Y,col=ice,weight=2){
    const a=Math.atan2(Y-y,X-x),h=Math.min(9,Math.hypot(Y-y,X-x)*.42);
    line(x,y,X,Y,col,weight);
    for(const s of [-1,1]) line(X,Y,X-h*Math.cos(a+s*.46),Y-h*Math.sin(a+s*.46),col,weight);
  }
  function text(str,x,y,col=chalk,size=14,align='center'){
    ctx.font=`500 ${size}px "Inter Variable", sans-serif`;
    ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=col;ctx.fillText(str,x,y);
  }
  function dial(x,y,r){
    circle(x,y,r,'#537083');
    for(let i=0;i<60;i++){
      const a=i*Math.PI/30,c=Math.cos(a),s=Math.sin(a),l=r*(i%5 ? .954 : .90);
      line(x+l*c,y+l*s,x+r*c,y+r*s,i%5?'#385164':'#82a6b7',i%5?1:1.5);
    }
  }
  function hand(x,y,r,a,col){
    const X=x+r*Math.cos(a),Y=y-r*Math.sin(a);
    line(x,y,X,Y,col,2.4);star(X,Y,Math.max(3,r*.058),col);circle(x,y,3.3,chalk,true);
  }
  return {ctx,get w(){return width;},get h(){return height;},resize,backdrop,glow,path,line,circle,star,arrow,text,dial,hand};
}

// A paused or hidden lab takes no integration steps. Large grids advance
// in model time, independent of how fast a device can paint them.
export function clock(canvas,view,play,advance,draw,initial=false,interval=1000/60) {
  let active=initial,visible=false,frame=0,last=0;
  function tick(now) {
    if(now-last>=interval-1) {
      const dt=Math.min(.06,(now-last)/1000);
      last=now;
      advance(dt);
      draw();
    }
    if(active&&visible&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  function set(value){
    active=value;
    play.textContent=active?'Pause':'Play';
    cancelAnimationFrame(frame);
    if(active&&visible&&!document.hidden) {
      last=performance.now();frame=requestAnimationFrame(tick);
    }
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;set(active);}).observe(canvas);
  new ResizeObserver(()=>{view.resize();draw();}).observe(canvas);
  document.addEventListener('visibilitychange',()=>set(active));
  play.addEventListener('click',()=>set(!active));
  set(active);draw();
  return {set,get playing(){return active;}};
}

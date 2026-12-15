import {boost,interval,relation,flashes,fan} from './spacetime-model.js';

const lab = document.querySelector('#st-instrument');
if(lab) start(lab);

function start(root) {
  const get=s=>root.querySelector('#st-'+s);
  const canvas=get('canvas'), c=canvas.getContext('2d');
  const ice='#91e9ec',gold='#ffdb9f',paper='#f4f6ed',dim='#b9cdd7';
  const colours=[ice,gold,'#dfa6ff','#a4efa2'];
  const names=['Phase B','Phase A','Uniform','(5, 7)'];
  const speed=get('speed'), count=get('faces'), angle=get('turn'), epoch=get('epoch'), initial=get('start');
  let mode='cone', choice='apart', data, w, h, timer;
  const tau=2*Math.PI, sign=x=>Math.abs(x)<1e-8?'0.00':x.toFixed(2);
  const label=(x,y,s,colour=dim,align='center',size=13)=>{
    c.textAlign=align; c.textBaseline='middle';
    c.font='500 '+size+'px Inter,system-ui,sans-serif';
    c.fillStyle=colour;c.fillText(s,x,y);
  };
  function path(points,stroke,width=1,fill) {
    c.beginPath();
    for(const [x,y] of points) c.lineTo(x,y);
    if(fill) {c.closePath();c.fillStyle=fill;c.fill();}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
  }
  function dot(x,y,r,colour,outline=false) {
    c.beginPath();c.arc(x,y,r,0,tau);
    if(outline){c.strokeStyle=colour;c.lineWidth=1.4;c.stroke();}
    else {c.fillStyle=colour;c.fill();}
  }
  function shine(x,y,r,colour) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,colour);g.addColorStop(1,colour.slice(0,7)+'00');
    dot(x,y,r,g);
  }
  function orbitPoint(x,y,colour) {
    shine(x,y,26,colour+'8d');
    dot(x,y,8.5,colour,true);
    dot(x,y,4,colour);
  }
  function scene() {
    c.fillStyle='#071523';
    c.fillRect(0,0,w,h);
    shine(.45*w,.45*h,w*.78,'#23547a51');
  }
  function explain(text) {canvas.setAttribute('aria-label',text);}
  function cone(){
    const b=Number(speed.value)/100, event=flashes[choice], viewed=boost(event,b);
    const dx=viewed.x, dy=viewed.t;
    const x0=w/2, y0=h/2;
    const unit=Math.min((x0-42)/Math.max(3,Math.abs(dx)),(y0-51)/Math.max(3,Math.abs(dy)));
    const px=q=>[x0+q.x*unit,y0-q.t*unit];
    const grid=(x,t)=>px(boost({x,t},b));
    const [x,y]=px(viewed);
    const radius=h*.5-32;
    c.save(); c.beginPath(); c.rect(9,30,w-18,h-60);c.clip();
    for(const dir of [-1,1]){
      const edge=y0+radius*dir;
      const g=c.createLinearGradient(x0,y0,x0,edge);
      g.addColorStop(0,ice+'45');g.addColorStop(1,ice+'06');
      path([[x0,y0],[x0-radius,edge],[x0+radius,edge]],null,1,g);
    }
    // Draw the ORIGINAL ruler and clock lines in the new frame, so they
    // agree with the location of B. The bright diagonals remain invariant.
    for(let i=-36;i<=36;i++){
      path([grid(i,-80),grid(i,80)],'#b3dbe625');
      path([grid(-80,i),grid(80,i)],'#b3dbe625');
    }
    for(const dir of [-1,1]) {
      const points=[[x0-radius,y0+radius*dir],[x0+radius,y0-radius*dir]];
      for(const [width,colour] of [[16,ice+'09'],[6,ice+'19'],[1.45,ice]]) path(points,colour,width);
    }
    path([[x0,0],[x0,h]],'#d7e1eb8c');
    path([[0,y0],[w,y0]],'#d7e1eb8c');
    for(let i=-12;i<=12;i++){
      if(i===0) continue;
      path([[x0+i*unit,y0-3],[x0+i*unit,y0+3]],dim);
      path([[x0-3,y0+i*unit],[x0+3,y0+i*unit]],dim);
    }
    c.setLineDash([4,4]);
    path([[x0,y],[x,y],[x,y0]],gold,1.25);
    c.restore();
    label(x0,17,'Later ↑',paper);
    label(x0,h-16,'Earlier ↓',dim);
    label(16,y0-18,'Space',dim,'left',12);
    orbitPoint(x0,y0,ice);orbitPoint(x,y,gold);
    label(x0-24,y0+11,'A',ice,'center',15);
    label(x+17,y-13,'B',gold,'center',15);
    const status=Math.abs(dy)<1e-9?'Simultaneous':dy>0?'A flashes first':'B flashes first';
    const times='In this frame B is at '+sign(dx)+' light-seconds and '+sign(dy)+' seconds. A is at zero on both axes.';
    get('events').textContent=times;
    get('order').textContent=status;
    get('speed-read').textContent=speed.value+'% of light speed';
    speed.setAttribute('aria-valuetext',get('speed-read').textContent);
    get('interval').textContent='Signed interval '+sign(interval(viewed))+' seconds squared · '+relation(event);
    explain(status+'. '+times+' Light travels along the two bright diagonals.');
  }
  function pieces(){
    const n=Number(count.value), a=Number(angle.value)*tau/360;
    const {rim,tip,deficit}=fan(n,a);
    const wide=w>455, r=Math.min(w*(wide ? .244 : .33),h*(wide ? .31 : .267));
    const cx=w*(wide ? .326 : .5),cy=h*(wide ? .56 : .32);
    const screen=([x,y,z])=>[cx+x*r,cy+(.53*y-.848*z)*r];
    const top=screen(tip);
    shine(cx,cy,r*1.45,'#276f8688');
    for(let j=1;j<=3;++j){
      c.beginPath();c.ellipse(cx,cy,r*(.5+.23*j),r*(.5+.23*j)*.53,0,0,tau);
      c.strokeStyle='#90c7eb35';c.lineWidth=.8;c.stroke();
    }
    // Sort faces back-to-front for an orthographic view of the convex fan.
    const faces=rim.map((v,i)=>[v,rim[(i+1)%n]]);
    faces.sort(([u,v],[s,t])=>u[1]+v[1]-s[1]-t[1]);
    for(const [u,v] of faces) {
      const g=c.createLinearGradient(top[0],top[1],...screen(v));
      g.addColorStop(0,ice+'ce');
      g.addColorStop(1,'hsl(193 53% '+(24+11*u[0]+4*v[1])+'%)');
      path([top,screen(u),screen(v)],ice,1.15,g);
    }
    orbitPoint(...top,gold);
    label(cx,25,'Joined edges',paper);
    const x=w*(wide ? .814 : .36),y=h*(wide ? .535 : .782);
    const s=Math.min(w*(wide ? .138 : .179),h*(wide ? .25 : .153));
    const vertex=i=>[x+s*Math.cos(i*tau/6),y-s*Math.sin(i*tau/6)];
    for(let i=0;i<6;i++){
      c.setLineDash(i>=n?[3,4]:[]);
      path([[x,y],vertex(i),vertex(i+1)],i<n?ice:gold,1.2,i<n?ice+'20':gold+'17');
    }
    c.setLineDash([]);
    if(wide){
      label(x,25,'Opened flat',paper);
      label(x,y+s+24,deficit+'° missing',gold);
    }else{
      label(w*.73,y-10,'Opened flat',paper);
      label(w*.73,y+13,deficit+'° missing',gold);
    }
    get('angle').textContent=angle.value+'°';
    get('count').textContent=n;
    get('defect').textContent=deficit?deficit+'° missing':'A flat surface';
    const summary=n+' corners of 60° give '+n*60+'° at the centre. '+(deficit?'Joining the two cut edges lifts the tip.':'The triangles already make a full turn.');
    get('corners').textContent=summary;explain(summary);
  }
  function trails(){
    const epochIndex=Number(epoch.value), current=data.runs.map(run=>run.trace[epochIndex]);
    const left=45,bottom=h-61,span=w-66,height=h-112;
    const px=k=>left+span*(k-2)/3.65, py=d=>bottom-height*(d+.3)/1.06;
    label(left,22,'Asymmetry ↑',dim,'left');
    label(w/2,h-16,'Inverse gravitational coupling →',dim,'center',12);
    for(const k of [2,3,4,5]){
      path([[px(k),bottom],[px(k),bottom-height]],'#c1e7fd33');
      label(px(k),bottom+16,String(k),dim,'center',12);
    }
    for(const d of [-.2,0,.2,.4,.6]){
      path([[left,py(d)],[left+span,py(d)]],'#c1e7fd33');
      label(left-6,py(d),d.toFixed(1),dim,'right',11);
    }
    for(const run of data.runs) {
      const colour=colours[data.starts.indexOf(run.start)];
      const line=run.trace.slice(0,epochIndex+1).map(([k,d])=>[px(k),py(d)]);
      path(line,colour+'32',6);path(line,colour+'cb',1.5);
      const [x,y]=line[0], [xx,yy]=line.at(-1);
      dot(x,y,4,colour,true);
      if(run.rep===0)label(x,y-14,names[data.starts.indexOf(run.start)],colour,'center',11);
      shine(xx,yy,12,colour+'75');dot(xx,yy,3.1,colour);
    }
    const [k,d]=data.fixed;
    dot(px(k),py(d),9,paper,true);
    const ranges=[0,1].map(i=>{
      const arr=current.map(point=>point[i]);
      return (Math.max(...arr)-Math.min(...arr)).toFixed(3);
    });
    const text='Spread across eight runs, horizontal '+ranges[0]+', vertical '+ranges[1]+'.';
    get('spread').textContent=text;
    get('step').textContent=epochIndex+' of 84';
    explain('Four pairs of trails at step '+epochIndex+'. '+text);
  }
  function scores(){
    const selected=Number(initial.value), span=w-105, x=value=>75+span*value, y=i=>68+(h-120)*(i+.5)/4;
    label(20,23,'● Adaptive',ice,'left');
    label(w-20,23,'○ Fixed control',gold,'right');
    for(const f of [0,.25,.5,.75,1]){
      path([[x(f),60],[x(f),h-47]],'#acd6de35');
      label(x(f),h-30,String(f),dim,'center',11);
    }
    c.setLineDash([4,3]);path([[x(.94),58],[x(.94),h-47]],paper);c.setLineDash([]);
    label(x(.94),48,'0.94',paper,'center',11);
    data.starts.forEach((start,i)=>{
      const group=data.runs.filter(r=>r.start===start), active=i===selected;
      if(active) {c.fillStyle='#91e9ec14'; c.fillRect(8,y(i)-19,w-16,38);}
      label(12,y(i),names[i],active?paper:dim,'left',12);
      path([[x(0),y(i)],[x(1),y(i)]],'#c6d1ff26');
      for(const r of group) {
        dot(x(r.score),y(i)-7,4.5,ice);
        dot(x(r.fixedScore),y(i)+7,4.5,gold,true);
      }
      if(active){
        get('selected').textContent=names[i];
        initial.setAttribute('aria-valuetext',names[i]);
        const pair=field=>group.map(r=>r[field].toFixed(3)).join(' and ');
        const text='Adaptive fits of '+pair('score')+'. Fixed controls score '+pair('fixedScore')+'.';
        get('fit').textContent=text;
        explain(names[i]+'. '+text+' Two of eight adaptive runs and one fixed run exceed 0.94.');
      }
    });
  }
  function redraw() {
    if(!w||!h)return;
    scene();
    if(mode==='cone')cone();
    else if(mode==='fan')pieces();
    else if(data) (mode==='paths'?trails:scores)();
    else label(w/2,h/2,'EXP-LP-077',ice);
  }
  function resize(){
    const rect=canvas.getBoundingClientRect();
    w=rect.width; h=rect.height;
    if(!w||!h)return;
    const ratio=Math.min(2,devicePixelRatio||1);
    canvas.width=Math.round(w*ratio); canvas.height=Math.round(h*ratio);
    c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    redraw();
  }
  function stop(){
    clearInterval(timer);timer=null;
    get('sweep').textContent='Change frame';
    get('spin').textContent='Turn the surface';
    get('replay').textContent='Replay eight runs';
  }
  function pressed(attr,value){
    root.querySelectorAll('[data-st-'+attr+']').forEach(btn=>btn.setAttribute('aria-pressed',btn.getAttribute('data-st-'+attr)===value));
  }
  function select(next,which){
    stop();mode=next;
    if(which){choice=which;speed.value=0;}
    pressed('event',choice);pressed('mode',mode);
    root.querySelectorAll('[data-st-panel]').forEach(p=>p.hidden=p.dataset.stPanel!==mode);
    resize();
  }
  function animate(button){
    if(timer){stop();return;}
    button.textContent='Pause';
    let direction=Number(speed.value)===80?-1:1;
    if(mode==='paths')epoch.value=0;
    timer=setInterval(()=>{
      if(mode==='paths'){
        epoch.value=Number(epoch.value)+1;
        if(epoch.value==='84')stop();
      } else if(mode==='cone'){
        speed.value=Number(speed.value)+direction;
        if(Math.abs(Number(speed.value))===80) direction*=-1;
      } else angle.value=(Number(angle.value)+1)%360;
      redraw();
    },mode==='paths'?85:mode==='cone'?42:27);
  }
  root.addEventListener('click',event=>{
    const b=event.target.closest('button'); if(!b)return;
    if(b.dataset.stMode)select(b.dataset.stMode);
    if(b.dataset.stEvent)select('cone',b.dataset.stEvent);
    if(b===get('rest'))select('cone',choice);
    if([get('sweep'),get('spin'),get('replay')].includes(b))animate(b);
  });
  root.addEventListener('input',()=>{stop();redraw();});
  window.addEventListener('physics:lesson',event=>{
    const i=event.detail.index;
    if(i===3)count.value=6;
    if(i===4)epoch.value=0;
    select(['cone','cone','cone','fan','paths','scores'][i],['light','apart','linked'][i]);
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)stop();}).observe(root);
  new ResizeObserver(resize).observe(canvas);
  resize();
  fetch(new URL('../../data/physics/spacetime.json',import.meta.url)).then(res=>{
    if(!res.ok)throw new Error('Receipt unavailable');
    return res.json();
  }).then(value=>{
    data=value;
    initial.disabled=epoch.disabled=get('replay').disabled=false;
    redraw();
  }).catch(()=>{
    get('fit').textContent=get('spread').textContent='Archived results unavailable. See the linked paper for the recorded comparison.';
  });
}

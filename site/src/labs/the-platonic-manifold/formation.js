// Shared by the web essay and the offline video renderer. The coordinates,
// topic IDs, display quaternion and scores all come from the essay export.
(function () {
  'use strict';
  const colours = {0:'#c6492c',1:'#078174',7:'#415ebb'};
  const duration = 12;
  const step = t => t<2 ? 0 : t<8 ? 1 : 2;
  function smooth(x) {
    x = Math.min(1,Math.max(0,x));
    return x*x*(3-2*x);
  }
  // The exporter applied a display rotation to the already aligned projection.
  // Undo only that rotation, with exactly the same angle for every point.
  function turn([w,a,b,d],progress) {
    const half = Math.acos(w);
    const k = Math.sin(progress*half)/Math.sin(half);
    const x=a*k,y=b*k,z=d*k,s=Math.cos(progress*half);
    return ([u,v,r])=>[
      (1-2*y*y-2*z*z)*u+2*(x*y-z*s)*v+2*(x*z+y*s)*r,
      2*(x*y+z*s)*u+(1-2*x*x-2*z*z)*v+2*(y*z-x*s)*r,
      2*(x*z-y*s)*u+2*(y*z+x*s)*v+(1-2*x*x-2*y*y)*r
    ];
  }

  // One, fixed plotting frame for both maps. Interpolation moves points only,
  // never inventing a score or moving a point onto its counterpart.
  function draw(c,data,t,focus=-1,yaw=0,pick=-1) {
    const {hero,points_meta:{dom_ids}}=data;
    const frames=hero.frames, last=frames.length-1;
    const progress = t<5.9 ? 4*smooth((t-2)/3.9) : 4+(last-4)*smooth((t-5.9)/2.1);
    const i=Math.floor(progress), next=Math.min(last,i+1), u=progress-i;
    const rotate=turn(hero.align_quat,smooth((t-8)/3.1));
    const positions=frames[i].pts.map((p,j)=>rotate(p.map((v,k)=>v+(frames[next].pts[j][k]-v)*u)));
    const visible=[];
    const cos=Math.cos(yaw),sin=Math.sin(yaw);
    for(const [side,cloud] of [positions,hero.ghost_openai].entries()) {
      const cx=side?544:176, cy=156, radius=148;
      const pts=cloud.map(([a,b,d],id)=>{
        const x=cos*a+sin*d,z=cos*d-sin*a;
        const depth=.8*b+.6*z;
        return {id,x:cx+radius*x,y:cy+radius*(.8*z-.6*b),depth,group:dom_ids[id]};
      });
      visible.push(pts);
      c.save();
      c.translate(cx,cy); c.rotate(-.245); c.strokeStyle='#e5eaec'; c.lineWidth=.85;
      for (const ratio of [.32,.6,.83,.966]) {
        for (const a of [0,Math.PI/2]) {
          c.beginPath(); c.ellipse(0,0,radius,radius*ratio,a,0,Math.PI*2);c.stroke();
        }
      }
      c.beginPath();c.arc(0,0,radius,0,Math.PI*2);
      c.strokeStyle='#c5cfd3';c.lineWidth=1.2;c.stroke();
      c.restore();
      // Only the oscillator system has word-coupling edges.
      if (!side && t<7) {
        c.strokeStyle='#8099a7';c.globalAlpha=.24*(1-smooth((t-2)/5));
        c.lineWidth=.92;c.beginPath();
        for(const [a,b] of hero.edges){
          c.moveTo(pts[a].x,pts[a].y);c.lineTo(pts[b].x,pts[b].y);
        }
        c.stroke();
      }
      const active=p=>focus<0 ? !!colours[p.group] : focus===p.group;
      for(const p of pts.slice().sort((a,b)=>Number(active(a))-Number(active(b))||a.depth-b.depth)) {
        const lit=active(p);
        c.globalAlpha=lit?.85+p.depth*.145:focus===-1?.57+p.depth*.21:.27;
        c.fillStyle=lit ? colours[p.group] : '#96a4af';
        c.beginPath();c.arc(p.x,p.y,(lit?4.35:3.05)+.57*p.depth,0,Math.PI*2);c.fill();
        if(lit){c.lineWidth=.7;c.strokeStyle='#fff';c.stroke();}
      }
      c.globalAlpha=1;
      if (pick>=0) {
        const p=pts[pick];
        for(const [rad,col,width] of [[10,'#fff',5],[10,'#142b38',2.6],[5,'#fff',1.6]]){
          c.beginPath();c.arc(p.x,p.y,rad,0,Math.PI*2);c.strokeStyle=col;c.lineWidth=width;c.stroke();
        }
        c.fillStyle=colours[p.group]||'#172d3b';c.beginPath();c.arc(p.x,p.y,4.5,0,Math.PI*2);c.fill();
      }
    }
    return visible;
  }

  function mount(data,observe,reduced){
    const $=id=>document.getElementById(id);
    const canvas=$('heroCanvas'), c=canvas.getContext('2d');
    const caption=$('heroStepCap'), play=$('heroPlayBtn');
    const buttons=[...document.querySelectorAll('#heroBar [data-step]')];
    const topics=[...document.querySelectorAll('#map-topics [data-topic]')];
    const captions=[
      'Each dot is a sentence. The lines on the left connect sentences that share words. The OpenAI model’s map stays fixed on the right.',
      'Watch the scattered colours gather. The oscillators see the word connections. They never see the colours or the model’s answers.',
      'Turn the map to compare neighbourhoods. In 128 dimensions, 117 of 120 sentences found their match among the ten nearest candidates.'
    ];
    let running=!reduced.matches, t=running?0:duration, focus=-1,pick=-1,yaw=0;
    let previous=-1,visible;
    function sync(){
      const index=step(t);
      if(index!==previous){
        previous=index;caption.textContent=captions[index];
        buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)));
      }
      const state=running?'Pause':t>=duration?'Replay':'Play';
      if(play.textContent!==state)play.textContent=state;
      play.setAttribute('aria-label',state+' map formation');
    }
    function paint(dt){
      if(running) {
        t=Math.min(duration,t+dt);
        if(t>=duration) running=false;
      }
      sync();
      c.setTransform(canvas.width/720,0,0,canvas.height/312,0,0);
      c.clearRect(0,0,720,312);
      visible=draw(c,data,t,focus,yaw,pick);
      return running;
    }
    const redraw=observe(canvas,paint);
    function seek(time,animate=false) { t=time;running=animate;sync();redraw(); }
    function inspect(id){
      pick=id;
      $('map-sentence').hidden=id<0;
      $('picked-text').textContent=id<0?'':data.points_meta.texts[id];
      redraw();
    }
    play.onclick=()=>{
      if(t>=duration){yaw=0;inspect(-1);seek(0,true);}
      else seek(t,!running);
    };
    buttons.forEach((button,i)=>button.onclick=()=>{
      yaw=0;
      seek([0,7.97,duration][i]);
    });
    topics.forEach(b=>b.onclick=()=>{
      focus=focus===+b.dataset.topic?-1:+b.dataset.topic;
      topics.forEach(q=>q.setAttribute('aria-pressed',String(+q.dataset.topic===focus)));
      inspect(-1);
    });
    const nextPick=()=>{
      const topics=data.points_meta.dom_ids;
      let id=(pick+1)%topics.length;
      while(focus!==-1 && topics[id]!==focus)id=(id+1)%topics.length;
      inspect(id);
    };
    $('map-example').onclick=nextPick;
    $('clear-sentence').onclick=()=>inspect(-1);
    canvas.onkeydown=e=>{
      if (e.key==='Enter')nextPick();
      else if(e.key==='Escape')inspect(-1);
      else if(['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();yaw+=e.key==='ArrowLeft'?-.15:.15;redraw();
      }
    };
    let start=null;
    canvas.onpointerdown=e=>{
      start={x:e.clientX,y:e.clientY,yaw};canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove=e=>{
      if(!start)return;
      const dx=e.clientX-start.x;
      if(Math.abs(dx)>4){yaw=start.yaw+dx*5/canvas.clientWidth;redraw();}
    };
    canvas.onpointercancel=()=>{start=null;};
    canvas.onpointerup=e=>{
      const a=start;start=null;
      if(!a||!visible||Math.hypot(e.clientX-a.x,e.clientY-a.y)>5)return;
      const box=canvas.getBoundingClientRect();
      const x=(e.clientX-box.left)*720/box.width, y=(e.clientY-box.top)*312/box.height;
      let best=-1,r=18;
      for(const p of visible[x>360?1:0]){
        if(focus!==-1 && focus!==p.group)continue;
        const distance=Math.hypot(x-p.x,y-p.y);
        if(distance<r){r=distance;best=p.id;}
      }
      inspect(best===pick?-1:best);
    };
    reduced.addEventListener('change',()=>{if(reduced.matches)seek(duration);});
    paint(0);
  }
  window.ManifoldFormation={draw,mount,duration,colours};
})();

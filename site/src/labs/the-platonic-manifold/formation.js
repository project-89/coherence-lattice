// Shared by the web essay and the offline video renderer. The coordinates,
// topic IDs, display quaternion and scores all come from the essay export.
(function () {
  'use strict';
  // The standalone film uses the original paper palette. The web essay
  // reads the same CSS variables as its topic keys, even during a pause.
  const colours = {0:'#c6492c',1:'#078174',7:'#415ebb'};
  let paper='#fff', ink='#142b38', grid='#e5eaec', rim='#c5cfd3';
  const duration = 15;
  const step = t => t<2 ? 0 : t<8 ? 1 : 2;
  function smooth(x) {
    x = Math.min(1,Math.max(0,x));
    return x*x*(3-2*x);
  }
  const mergeOf = t => smooth((t-10.7)/2.8);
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

  function globe(c,cx,cy,radius,alpha=1) {
    if (alpha<=0.005) return;
    c.save();
    c.globalAlpha*=alpha;
    c.translate(cx,cy); c.rotate(-.245); c.strokeStyle=grid; c.lineWidth=.85;
    for (const ratio of [.32,.6,.83,.966]) {
      for (const a of [0,Math.PI/2]) {
        c.beginPath(); c.ellipse(0,0,radius,radius*ratio,a,0,Math.PI*2); c.stroke();
      }
    }
    c.beginPath(); c.arc(0,0,radius,0,Math.PI*2);
    c.strokeStyle=rim; c.lineWidth=1.2; c.stroke();
    c.restore();
  }

  // One, fixed plotting frame for both maps. Interpolation moves points only,
  // never inventing a score or moving a point onto its counterpart.
  function draw(c,data,t,focus=-1,yaw=0,pick=-1) {
    const {hero,points_meta:{dom_ids}}=data;
    const frames=hero.frames, last=frames.length-1;
    const progress = t<5.9 ? 4*smooth((t-2)/3.9) : 4+(last-4)*smooth((t-5.9)/2.1);
    const i=Math.floor(progress), next=Math.min(last,i+1), u=progress-i;
    const rotate=turn(hero.align_quat,smooth((t-8)/2.6));
    const positions=frames[i].pts.map((p,j)=>rotate(p.map((v,k)=>v+(frames[next].pts[j][k]-v)*u)));
    const merge=mergeOf(t);
    const cy=156, radius=148;
    const centers=[176+(360-176)*merge, 544+(360-544)*merge];
    const cos=Math.cos(yaw), sin=Math.sin(yaw);
    const visible=[positions,hero.ghost_openai].map((cloud,side)=>{
      const cx=centers[side];
      return cloud.map(([a,b,d],id)=>{
        const x=cos*a+sin*d, z=cos*d-sin*a;
        const depth=.8*b+.6*z;
        return {id,side,x:cx+radius*x,y:cy+radius*(.8*z-.6*b),depth,group:dom_ids[id]};
      });
    });

    // Draw sphere wireframes, coalescing cleanly into one globe as they overlap.
    globe(c,centers[0],cy,radius,1);
    globe(c,centers[1],cy,radius,1-merge);

    // Only the oscillator system has word-coupling edges during settling.
    if (t<7) {
      c.save();
      c.strokeStyle='#8099a7'; c.globalAlpha=.24*(1-smooth((t-2)/5));
      c.lineWidth=.92; c.beginPath();
      for(const [a,b] of hero.edges){
        c.moveTo(visible[0][a].x,visible[0][a].y);
        c.lineTo(visible[0][b].x,visible[0][b].y);
      }
      c.stroke();
      c.restore();
    }

    const active=p=>focus<0 ? !!colours[p.group] : focus===p.group;

    // Subtle pair-tethers between matched sentences once the two spheres overlap.
    if (merge>.35) {
      const linkAlpha=.24*smooth((merge-.35)/.65);
      c.save();
      c.lineWidth=.85;
      for (let id=0; id<visible[0].length; id++) {
        const p0=visible[0][id], p1=visible[1][id];
        if (!active(p0)) continue;
        c.strokeStyle=colours[p0.group]||'#6b7e8a';
        c.globalAlpha=linkAlpha*(.55+.45*((p0.depth+p1.depth)/2+1)/2);
        c.beginPath(); c.moveTo(p0.x,p0.y); c.lineTo(p1.x,p1.y); c.stroke();
      }
      c.restore();
    }

    function drawPoint(p) {
      const lit=active(p);
      const col=lit ? colours[p.group] : '#96a4af';
      if (p.side===0) {
        const baseR=(lit ? 4.35-.55*merge : 3.05-.45*merge)+(.57-.05*merge)*p.depth;
        c.globalAlpha=lit ? .88+p.depth*.115 : focus===-1 ? .57+p.depth*.21 : .24;
        c.fillStyle=col;
        c.beginPath(); c.arc(p.x,p.y,baseR,0,Math.PI*2); c.fill();
        if (lit) { c.lineWidth=.72; c.strokeStyle=paper; c.stroke(); }
      } else {
        // Side-by-side: solid dot. Overlapped: crisp open ring around oscillator dot.
        const solidR=(lit?4.35:3.05)+.57*p.depth;
        const ringR=(lit?5.55:3.65)+.60*p.depth;
        const r=solidR+(ringR-solidR)*merge;
        if (merge<.98) {
          c.globalAlpha=(1-merge)*(lit?.85+p.depth*.145:focus===-1?.57+p.depth*.21:.27);
          c.fillStyle=col;
          c.beginPath(); c.arc(p.x,p.y,r,0,Math.PI*2); c.fill();
          if (lit) { c.lineWidth=.7; c.strokeStyle=paper; c.stroke(); }
        }
        if (merge>.02) {
          c.globalAlpha=merge*(lit?.36:focus===-1?.20:.08);
          c.fillStyle=paper;
          c.beginPath(); c.arc(p.x,p.y,r,0,Math.PI*2); c.fill();
          c.globalAlpha=merge*(lit?.88+p.depth*.11:focus===-1?.46+p.depth*.18:.20);
          c.strokeStyle=col;
          c.lineWidth=lit?1.75:1.1;
          c.beginPath(); c.arc(p.x,p.y,r,0,Math.PI*2); c.stroke();
        }
      }
    }

    if (merge<.05) {
      for (const pts of visible) {
        for (const p of pts.slice().sort((a,b)=>Number(active(a))-Number(active(b))||a.depth-b.depth)) {
          drawPoint(p);
        }
      }
    } else {
      const combined=[...visible[0],...visible[1]].sort(
        (a,b)=>Number(active(a))-Number(active(b))||a.depth-b.depth||(b.side-a.side)
      );
      for (const p of combined) drawPoint(p);
    }

    c.globalAlpha=1;
    if (pick>=0) {
      const p0=visible[0][pick], p1=visible[1][pick];
      if (merge>.25) {
        c.save();
        c.strokeStyle=ink; c.lineWidth=1.8; c.setLineDash([3,3]);
        c.beginPath(); c.moveTo(p0.x,p0.y); c.lineTo(p1.x,p1.y); c.stroke();
        c.restore();
      }
      for (const p of [p1,p0]) {
        for(const [rad,col,width] of [[10,paper,5],[10,ink,2.6],[5,paper,1.6]]){
          c.beginPath(); c.arc(p.x,p.y,rad,0,Math.PI*2); c.strokeStyle=col; c.lineWidth=width; c.stroke();
        }
        if (p.side===1 && merge>.5) {
          c.fillStyle=paper; c.beginPath(); c.arc(p.x,p.y,4.5,0,Math.PI*2); c.fill();
          c.strokeStyle=colours[p.group]||ink; c.lineWidth=2.2; c.stroke();
        } else {
          c.fillStyle=colours[p.group]||ink; c.beginPath(); c.arc(p.x,p.y,4.5,0,Math.PI*2); c.fill();
        }
      }
    }
    return visible;
  }

  function mount(data,observe,reduced){
    const $=id=>document.getElementById(id);
    const canvas=$('heroCanvas'), c=canvas.getContext('2d');
    function palette(){
      const css=getComputedStyle(canvas);
      const value=name=>css.getPropertyValue(name).trim();
      colours[0]=value('--topic-sky'); colours[1]=value('--topic-life'); colours[7]=value('--topic-code');
      paper=value('--bg');
      ink=value('--ink-strong');
      grid=value('--globe-grid');
      rim=value('--globe-rim');
    }
    palette();
    document.addEventListener('themechange',palette);
    const caption=$('heroStepCap'), play=$('heroPlayBtn');
    const labels=$('heroMapLabels');
    const buttons=[...document.querySelectorAll('#heroBar [data-step]')];
    const topics=[...document.querySelectorAll('#map-topics [data-topic]')];
    const captions=[
      'Each dot is a sentence. The lines on the left connect sentences that share words. The OpenAI model’s map stays fixed on the right.',
      'Watch the scattered colours gather. The oscillators see only word connections — never the topic colours or the model’s answers.',
      'Rotated and overlapped: solid dots are coupled oscillators, open rings are OpenAI. Drag to turn the merged map — in 128 dimensions, 117 of 120 sentences found their match among the ten nearest candidates.'
    ];
    let running=!reduced.matches, t=running?0:duration, focus=-1,pick=-1,yaw=0;
    let previous=-1,visible,wasMerged=null;
    function sync(){
      const index=step(t);
      if(index!==previous){
        previous=index;caption.textContent=captions[index];
        buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)));
      }
      const merged=mergeOf(t)>.55;
      if(labels && merged!==wasMerged){
        wasMerged=merged;
        labels.classList.toggle('is-merged',merged);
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
      if(i===0) seek(0,false);
      else if(i===1) seek(7.97,false);
      else if(reduced.matches) seek(duration,false);
      else if(t>=8 && running) seek(duration,false);
      else seek(8,true);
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
      const pools = mergeOf(t)>.5 ? [visible[0],visible[1]] : [visible[x>360?1:0]];
      let best=-1,r=18;
      for(const pool of pools){
        for(const p of pool){
          if(focus!==-1 && focus!==p.group)continue;
          const distance=Math.hypot(x-p.x,y-p.y);
          if(distance<r){r=distance;best=p.id;}
        }
      }
      inspect(best===pick?-1:best);
    };
    reduced.addEventListener('change',()=>{if(reduced.matches)seek(duration);});
    paint(0);
  }
  window.ManifoldFormation={draw,mount,duration,colours,mergeOf};
})();

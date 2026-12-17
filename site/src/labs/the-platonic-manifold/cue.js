// An explanatory diagram, never a model trace. The measured comparison comes
// from Table 7, CTRL_SubjOnly_300M_D256. Social exports use this same clock.
(function (global) {
  'use strict';
  const { PI, cos, sin, sqrt, max, min, pow } = Math;
  const tau = 2*PI;
  const clamp = x => max(0,min(1,x));
  function ease(x) { x = clamp(x); return x*x*(3-2*x); }
  const ink = '#fff5df', warm = '#ffca72', mint = '#88eedf', quiet = '#acc2cd';
  const serif = '"Newsreader Variable", Georgia, serif', sans = 'Inter, sans-serif';
  let seed=561;
  const rnd = () => (seed=seed*16807%2147483647)/2147483647;
  const sky = Array.from({length:420},()=>[rnd()*1000,rnd()*700,.24+rnd()*.9,rnd()*.6]);
  // Depth, longitude and angular spread around several centres on a sphere.
  const stars=Array.from({length:2660},(_,i)=>{
    const g=i%25;
    const lon=2.39996*g+(rnd()+rnd()-1)*.77, lat=Math.asin((g+.5)/12.5-1)+(rnd()+rnd()-1)*.69;
    return [cos(lon)*cos(lat),sin(lat),sin(lon)*cos(lat),.89+rnd()*.13,rnd()];
  });
  function label(c,s,x,y,size,color=ink,weight=460,family=sans,align='center') {
    c.fillStyle=color;c.font=weight+' '+size+'px '+family;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);
  }
  function line(c,points,col,thickness=1) {
    c.strokeStyle=col;c.lineWidth=thickness;c.beginPath();
    for (const [x,y] of points) c.lineTo(x,y);
    c.stroke();
  }
  function dot(c,x,y,r,color) {
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function glow(c,x,y,r,rgb,power) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba('+rgb+','+power+')');g.addColorStop(1,'rgba('+rgb+',0)');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function night(c,width,height) {
    c.fillStyle='#071624';c.fillRect(0,0,width,height);
    glow(c,.24*width,height*.56,width*.4,'49,79,114',.37);
    glow(c,.8*width,height*.42,width*.37,'10,116,119',.22);
    for (const [x,y,r,a] of sky) {c.globalAlpha=a;dot(c,x*width/1000,y*height/700,r,'#d9edff');}
    c.globalAlpha=1;
  }
  function map(c,x,y,r,t) {
    const u=t*.21-.3;
    const a=cos(u),b=sin(u);
    glow(c,x,y,r*1.52,'243,142,37',.21);
    c.save();c.translate(x,y);c.rotate(-.37);
    for(let i=0;i<7;i++) {
      c.beginPath();c.ellipse(0,0,r,r*(.035+.16*i),0,0,tau);
      c.strokeStyle='#ffc25b38';c.lineWidth=1;c.stroke();
    }
    for(let i=0;i<6;i++) {
      c.beginPath();c.ellipse(0,0,r*.15*i+.5,r,0,0,tau);
      c.strokeStyle='#ffdc8950';c.stroke();
    }
    c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle='#ffdd9b99';c.stroke();
    const prev=[];
    for (let i=0;i<stars.length;i++) {
      const [X,Y,Z,rad,bright]=stars[i],z=Z*a-X*b,k=rad*r/(1.08-z*.10);
      const xp=(X*a+Z*b)*k,yp=Y*k;
      c.globalAlpha=.35+.34*z+bright*.28;
      if(i<450 && prev[i%25])line(c,[prev[i%25],[xp,yp]],'#ffc06268',.8);
      prev[i%25]=[xp,yp];
      dot(c,xp,yp,max(.52,1+bright+z*.82),bright>.7?'#fff3c4':'#ffb34f');
    }
    c.restore();
  }
  function model(c,x,y,r,t,hit) {
    glow(c,x,y,r*1.46,'32,211,205',.18);
    c.save();c.translate(x,y);c.scale(r/145,r/145);
    // A flowing stack of surfaces. One illuminated row marks the intervention.
    for (let i=0;i<9;i++) {
      const chosen = i===6;
      const k=chosen?hit:0;
      for (let j=0;j<12;j++) {
        const curve=[];
        for(let h=0;h<=52;h++){
          const a=h/52, v=j/11;
          const bend=sin(a*5.4+.74*i-.34*t+v*1.2);
          curve.push([-122+244*a+(v-.5)*71, (i-4)*28 + 19*bend + 20*(.5-v)+10*cos(a*6.2+i*.22)]);
        }
        c.globalAlpha=(.16+(j===0||j===11?.60:.03)+k*.15);
        line(c,curve,k>.28?'#ffcf77':i%2?'#91f8ea':'#5ad2e4',j===0?1.8:1);
        if (j%3===0) for (let h=2;h<52;h+=4) {
          const [u,v]=curve[h];dot(c,u,v,1.55,k>.28?warm:'#d6fff6');
        }
      }
    }
    c.restore();
  }

  const steps = [
    'Kyoto brings up Japan.',
    'Find Venice on the word map.',
    'Swap the internal cue for Kyoto.',
    'Same question. A different answer.',
  ];
  function stage(t) {return t<2.1?0:t<4.6?1:t<7?2:3;}
  function scene(c,t,card=false) {
    const s=stage(t), hit=ease((t-6.1)/.65);
    const travel=ease((t-4.4)/2.15);
    const cue=ease((t-1.9)/.55);
    if(!card) night(c,1000,700);
    if(!card) {
      label(c,'ILLUSTRATION   /   FIXED PROMPT',500,54,26,quiet,520);
      label(c,'Which country is Kyoto in?',500,124,63,ink,460,serif);
    }
    const y=card?327:337, r=card?156:134;
    map(c,238,y,r,t);
    model(c,760,y,r,t,hit);
    const key=[278,y+37], dest=[636,y+53];
    const path = f=>[key[0]+(dest[0]-key[0])*f,key[1]+16*f-102*sin(f*PI)];
    if(cue>0) {
      c.save();c.globalAlpha=cue;
      c.setLineDash([4,8]);line(c,Array.from({length:81},(_,i)=>path(i/80)), '#ffde94ba',2);c.setLineDash([]);
      for(let i=0;i<42;i++) {
        const [u,v]=path(max(0,travel-i/218));
        c.globalAlpha=cue*(1-i/42)*.86;
        dot(c,u,v,5.8*(1-i/42),warm);
      }
      c.globalAlpha=cue;
      for(const [x,z] of [key,path(travel)]) {
        glow(c,x,z,47,'255,174,48',.83);dot(c,x,z,8,'#fff7c3');
        c.strokeStyle=warm;c.lineWidth=1.7;c.beginPath();c.arc(x,z,13+6*sin(t*4),0,tau);c.stroke();
      }
      c.fillStyle='#302315';c.strokeStyle='#ffce84';c.lineWidth=1.5;
      c.beginPath();c.roundRect(408,y-127,184,60,30);c.fill();c.stroke();
      label(c,'Venice',500,y-96,37,warm,550);
      c.restore();
    }
    label(c,'Word map',238,y+r+41,34,warm,530);
    label(c,'Language model',760,y+r+41,34,mint,530);
    if(!card) {
      line(c,[[56,552],[944,552]],'#365160');
      label(c,'Answer',68,626,36,quiet,480,sans,'left');
      if(s<3) label(c,'Japan',636,630,77,ink,470,serif);
      else {
        label(c,'Japan',433,630,70,quiet,420,serif);
        label(c,'→',619,619,60,ink,420);
        label(c,'Italy',791,630,81,warm,510,serif);
      }
    }
  }
  const length=10;
  global.ManifoldArt={scene,night,stage,steps,label,line,glow,dot,serif,sans,warm,mint,quiet,ink,length,ease};
  const canvas=document.getElementById('cue-scene');
  if(!canvas)return;
  const c=canvas.getContext('2d');
  // A paper diagram keeps the prompt, intervention site and readout still.
  // Only the substituted signal moves. The separate social film uses scene().
  const diagram = {};
  function updatePalette() {
    const css = getComputedStyle(canvas);
    const value = name => css.getPropertyValue('--' + name).trim();
    const dark = document.documentElement.dataset.theme === 'dark';
    Object.assign(diagram, {
      bg:value('bg'), ink:value('ink'), grey:value('ink-muted'), teal:value('accent'),
      rule:value('stroke'), rust:dark ? '#ff9979' : '#bc462c',
      edge:dark ? '#506b77' : '#b5c8cc', node:dark ? '#88a3b2' : '#8aa1ac',
      wire:dark ? '#506b77' : '#bccbcd', neuron:dark ? '#88a3b2' : '#98aab2'
    });
  }
  updatePalette();
  function paper(t) {
    const {bg,ink,grey,teal,rust,edge,node,wire,neuron,rule} = diagram;
    const u=ease((t-4.45)/2.1),found=stage(t)>0;
    c.fillStyle=bg;c.fillRect(0,0,1000,700);
    label(c,'ILLUSTRATION    /    SAME PROMPT',500,41,27,grey);
    label(c,'Which country is Kyoto in?',500,115,66,ink,460,serif);
    const locations=[[147,322],[268,347],[180,396],[175,251],[301,250],[384,305],[344,415],[243,430]];
    for(const [a,b] of [[0,1],[0,2],[0,3],[1,2],[2,7],[1,4],[4,3],[6,1],[4,5],[7,6],[1,5],[5,6]]) {
      line(c,[locations[a],locations[b]],edge,3);
    }
    for(const [x,y] of locations)dot(c,x,y,10,node);
    for(let i=-2;i<=2;i++) {
      const y=347+i*40;
      line(c,[[639,y],[873,y]],wire,3);
      for(let j=0;j<6;j++) dot(c,641+j*46,y,9,neuron);
    }
    function mark(x,y,col) {
      dot(c,x,y,25,bg);dot(c,x,y,21,col);dot(c,x,y,8,bg);
    }
    if(found){
      label(c,'Venice',268,201,44,teal,550);
      mark(268,347,teal);
      c.setLineDash([7,10]);
      line(c,[[304,347],[704,347]],teal,3);c.setLineDash([]);
    }
    label(c,u===1?'Venice':'Kyoto',740,201,44,u===1?teal:rust,550);
    mark(733,347,rust);
    if(found)mark(268+465*u,347,teal);
    label(c,'Word map',256,517,38,grey);
    label(c,'Internal state',748,517,38,grey);
    line(c,[[60,563],[940,563]],rule,2);
    label(c,'Answer',75,636,43,grey,470,sans,'left');
    label(c,'Japan',stage(t)<3?683:521,644,75,stage(t)<3?rust:grey,475,serif);
    if(stage(t)===3) {
      label(c,'→',694,633,58,ink);label(c,'Italy',847,644,78,teal,490,serif);
    }
  }
  const $=id=>document.getElementById(id);
  const buttons=Array.from(document.querySelectorAll('[data-cue-stage]'));
  const control=$('cue-play'), note=$('cue-note');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let play=!motion.matches, visible=false, frame=0, last=0,t=play?0:8, lastStage=-1;
  function draw(){
    c.setTransform(canvas.width/1000,0,0,canvas.height/700,0,0);
    paper(t);
    const s=stage(t);
    if(lastStage===s)return;
    lastStage=s;
    note.textContent=steps[s];
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===s)));
  }
  function tick(now) {
    frame=0;
    if(!play || !visible || document.hidden){last=0;return;}
    if(!last || now-last>=40) {
      t = min(length,t+(last?min(100,now-last)/1000:0)); last=now; draw();
      if(t>=length) {play=false; sync();return;}
    }
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    control.textContent=play?'Pause':t>=length||t>=7?'Replay':'Play';
    if(!play||!visible||document.hidden)last=0;
    if(play && visible && !document.hidden && !frame)frame=requestAnimationFrame(tick);
  }
  buttons.forEach((b,i)=>b.onclick=()=>{play=false;t=[0,3.75,6.92,8.6][i];sync();draw();});
  control.onclick=()=>{if(!play && t>=7)t=0;play=!play;sync();draw();};
  motion.addEventListener('change',()=>{if(motion.matches){play=false;t=8;sync();draw();}});
  document.addEventListener('visibilitychange',sync);
  document.addEventListener('themechange',()=>{updatePalette();draw();});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();},{threshold:.2}).observe(canvas);
  document.fonts.ready.then(draw);
  draw();sync();
})(window);

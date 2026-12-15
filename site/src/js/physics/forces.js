import {field,lines,sources,decay,loop,spread} from './forces-model.js';

const lab=document.querySelector('#fc-instrument');
if(lab) setup(lab);
function setup(root) {
  const get=id=>root.querySelector('#fc-'+id);
  const canvas=get('canvas'), main=canvas.getContext('2d');
  const still=document.createElement('canvas'), c=still.getContext('2d');
  const ice='#91e9ec',gold='#ffdb9f',purple='#e9aaff',paper='#f3fcff',dim='#b3c7d6',sky='#071523';
  const tau=2*Math.PI, xProbe=get('x'), frame=get('frame'), twist=get('flux'), scale=get('scale');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let mode='field', kind='like', after=false, model='standard', data;
  let w,h, unit, routes, corners, visible=false, playing=!reduced.matches, send=false, phase=0, raf, last;
  const signed=n=>n>0?'+'+n:String(n);
  const vectors=new Map();
  function label(x,y,s,colour=dim,size=13,align='center'){
    c.textAlign=align;c.textBaseline='middle'; c.fillStyle=colour;
    c.font='500 '+size+'px Inter,system-ui,sans-serif';
    c.fillText(s,x,y);
  }
  function disk(x,y,r,colour,stroke=0,ctx=c) {
    ctx.beginPath();ctx.arc(x,y,r,0,tau);
    if(stroke){ctx.strokeStyle=colour;ctx.lineWidth=stroke;ctx.stroke();}
    else {ctx.fillStyle=colour;ctx.fill();}
  }
  function glow(x,y,r,colour,ctx=c){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,colour);
    g.addColorStop(1,colour.slice(0,7)+'00');
    disk(x,y,r,g,0,ctx);
  }
  function path(points,colour,width=1){
    c.beginPath();for(const p of points)c.lineTo(...p);
    c.lineWidth=width;c.strokeStyle=colour;c.stroke();
  }
  function arrow(x,y,angle,colour,size=5){
    c.save(); c.translate(x,y); c.rotate(angle);
    path([[-size,-size*.66],[0,0],[-size,size*.66]],colour,1.5);
    c.restore();
  }
  const describe=text=>canvas.setAttribute('aria-label',text);
  function fields(){
    unit=Math.min(w*.27,h*.35);
    const screen=([x,y])=>[w/2+unit*x,h/2-unit*y];
    if(!vectors.has(kind))vectors.set(kind,lines(kind));
    routes=vectors.get(kind).map(row=>row.map(screen));
    c.save();
    c.beginPath();c.rect(0,40,w,h-80);c.clip();
    routes.forEach((points,i)=>{
      const colour=i%2?ice:'#58bce9';
      path(points,colour+'10',4);
      path(points,colour+'78',.92);
      const j=Math.min(points.length-2,Math.floor(points.length*.37));
      const [x,y]=points[j], [nx,ny]=points[j+1];
      if(i%2===0 && Math.hypot(x-w/2,y-h/2)>unit*.42)arrow(x,y,Math.atan2(ny-y,nx-x),colour,4);
    });
    for(let i=0;i<2;i++){
      const colour=kind==='gravity'?gold:sources[kind][i]>0?ice:purple;
      const x=w/2+unit*(2*i-1),r=Math.min(20,unit*.18);
      glow(x,h/2,unit*.62,colour+'85');
      disk(x,h/2,r+4,colour+'7f',1.1);
      disk(x,h/2,r,colour);
      label(x,h/2,kind==='gravity'?'m':sources[kind][i]>0?'+':'−',sky,19);
    }
    const dx=xProbe.value/100, x=w/2+dx*unit, y=h/2;
    const [u]=field(dx,0,kind);
    disk(x,y,8,sky);disk(x,y,6,gold);
    if(u){
      // Direction only. Keep the arrow away from the source symbols.
      const length=Math.min(unit*.32,unit*(1-Math.abs(dx))*.68);
      const yy=y-28;
      path([[x,yy],[x+Math.sign(u)*length,yy]],gold,2);
      arrow(x+Math.sign(u)*length,yy,u>0?0:Math.PI,gold,6);
    }else disk(x,y,10,gold,1.4);
    c.restore();
    label(w/2,22,kind==='gravity'?'Two equal masses':'Electric field',paper,14);
    label(w/2,h-20,kind==='gravity'?'Gold probe · test mass':'Gold probe · positive test charge',gold,12);
    const direction=u<0?'Left':u>0?'Right':'A quiet point';
    const subject=kind==='gravity'?'A test mass':'A positive probe';
    const text=u?subject+' feels a force to the '+direction.toLowerCase()+'. Relative field strength '+Math.abs(u).toFixed(2)+'.':subject+' feels two equal forces in opposite directions. The total field is zero.';
    get('direction').textContent=direction;get('readout').textContent=text;
    get('position').textContent=dx===0?'Centre':Math.abs(Number(xProbe.value))+'% towards '+(dx>0?'right':'left');
    xProbe.setAttribute('aria-valuetext',get('position').textContent);
    describe(text+' Arrows show field direction.');
  }
  function neutron(){
    const record=decay(after);
    const cx=w*(after ? .31 : .5), cy=h*.51;
    const r=Math.min(w*.24,h*.29);
    glow(cx,cy,r*1.65,'#3470a567');
    disk(cx,cy,r*1.13,ice+'47',1);
    const q=[[cx,cy-r*.66],[cx-r*.59,cy+r*.32],[cx+r*.59,cy+r*.32]];
    q.forEach(([x,y],i)=>{
      const [xx,yy]=q[(i+1)%3];
      for(let j=-6;j<=6;j++){
        c.beginPath();c.moveTo(x,y);
        c.quadraticCurveTo(cx+(x+xx-2*cx)*j/10,cy+(y+yy-2*cy)*j/10,xx,yy);
        c.lineWidth=1.2;c.strokeStyle=ice+'78';c.stroke();
      }
    });
    q.forEach(([x,y],i)=>{
      const up=record.particles[i]==='u',colour=up?gold:ice;
      glow(x,y,r*.55,colour+'89');disk(x,y,r*.31,sky);
      disk(x,y,r*.31,colour,1.6);
      label(x,y-6,up?'up':'down',colour,r<92?11:13);
      label(x,y+9,up?'+⅔':'−⅓',paper,13);
    });
    if(after){
      for(const [y,text,col] of [[cy-r*.62,'electron',purple],[cy+r*.46,'electron',ice]]){
        const x=w*.8;
        glow(x,y,25,col+'99');disk(x,y,5,col);
        label(x,y+21,text,col,12);
        if(col===ice)label(x,y+36,'antineutrino',col,12);
      }
    }
    label(w/2,25,after?'After beta decay':'Before beta decay',paper,14);
    label(cx,cy+r*1.13+20,after?'proton · +1':'neutron · 0',paper,13);
    get('particle').textContent=after?'A proton remains':'A free neutron';
    const text=after?'One down quark became an up quark. The proton gains one unit of positive charge. The electron carries away one negative unit.':'The up quark contributes +⅔. The two down quarks each contribute −⅓. Their charges cancel.';
    get('change').textContent=text;
    get('sum').textContent='Total charge  '+(after?'+1 − 1 + 0':'⅔ − ⅓ − ⅓')+' = '+record.charge+'\nLepton number  '+(after?'+1 − 1 = ':'')+record.lepton;
    describe(text+(after?' An electron antineutrino is also emitted.':''));
  }
  function hand(x,y,r,degrees,colour){
    const a=-degrees*tau/360;
    const xx=x+r*Math.cos(a),yy=y+r*Math.sin(a);
    path([[x,y],[xx,yy]],colour,2.35);
    disk(xx,yy,3.25,colour);
  }
  function circuit(){
    const result=loop(Number(frame.value),Number(twist.value));
    const r=Math.min(w*.067,h*.067), a=Math.min(w*.28,h*.32), b=Math.min(h*.27,w*.255);
    const cx=w/2,cy=h*.5;
    corners=[[cx-a,cy-b],[cx+a,cy-b],[cx+a,cy+b],[cx-a,cy+b],[cx-a,cy-b]];
    for(let i=0;i<4;i++){
      const [x,y]=corners[i], [xx,yy]=corners[i+1];
      const u=(x+xx)/2, v=(y+yy)/2;
      const col=i===3?gold:ice;
      path([[x,y],[xx,yy]],col+'23',8);
      path([[x,y],[xx,yy]],col,1.2);
      arrow(u,v,Math.atan2(yy-y,xx-x),col,6);
      label(u+(i===1?29:i===3?-28:0),v+(i===0?-18:i===2?18:0),signed(result.links[i])+'°',col,12);
    }
    for(let i=0;i<4;i++){
      const [x,y]=corners[i];
      glow(x,y,r*1.75,ice+'60');
      disk(x,y,r,sky);disk(x,y,r,ice,1.5);
      hand(x,y,r*.75,result.turns[i],ice);
      if(i===0)hand(x,y,r*.75,result.shift,gold);
      label(x+(i===0||i===3?-1:1)*(r+11),y,'ABCD'[i],paper,14);
    }
    glow(cx,cy,b*.77,gold+Math.round(result.brightness*140).toString(16).padStart(2,'0'));
    label(cx,cy-9,Math.round(result.brightness*100)+'%',paper,20);
    label(cx,cy+14,'brightness',dim,12);
    label(w/2,20,'Start at A · follow the arrows',ice,13);
    label(w/2,h-20,'Gold hand · return to A',gold,13);
    get('offset').textContent=frame.value+'°';get('twist').textContent=twist.value+'°';
    const text='The returning hand turns through '+result.shift+'°. Against an equal reference wave it gives '+Math.round(result.brightness*100)+'% of full brightness.';
    get('return').textContent=text;
    describe('Clockwise links in degrees '+result.links.join(', ')+'. '+text);
  }
  function curves(){
    if(!data){label(w/2,h/2,'EXP-LP-084',ice);return;}
    const rows=data[model].trace;
    const row=rows[Number(scale.value)], [energy,...values]=row;
    const left=39,top=67,span=w-left-25,base=h-65;
    const px=power=>left+span*(power-2)/15;
    const py=value=>base-(base-top)*(value-5)/57;
    const colours=[gold,ice,purple], names=['Hypercharge','Weak','Strong'];
    const cursor=px(Math.log10(energy));
    label(left,19,'Inverse couplings',paper,13,'left');
    for(const value of [10,20,30,40,50,60]) {
      path([[left,py(value)],[left+span,py(value)]],'#bbdcfe32');
      label(left-7,py(value),String(value),dim,11,'right');
    }
    const powers=[2,5,8,11,14,17];
    powers.forEach((power,i)=>label(px(power),base+15,['10²','10⁵','10⁸','10¹¹','10¹⁴','10¹⁷'][i],dim,12));
    label(w/2,h-20,'Energy in GeV · logarithmic scale',dim,12);
    c.setLineDash([4,5]);path([[cursor,top],[cursor,base]],paper);c.setLineDash([]);
    for(let j=0;j<3;j++){
      const colour=colours[j];
      const pathData=rows.map(r=>[px(Math.log10(r[0])),py(r[j+1])]);
      path(pathData,colour+'28',6);path(pathData,colour,1.9);
      const spot=py(values[j]);
      glow(cursor,spot,13,colour+'69');disk(cursor,spot,3.1,colour);
      label(left+span*[0,.46,.74][j],42,names[j],colour,12,'left');
    }
    const exponent=Math.floor(Math.log10(energy));
    const readable=(energy/10**exponent).toFixed(2)+' × 10'+String(exponent).split('').map(n=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[n]).join('')+' GeV';
    get('energy').textContent=readable;scale.setAttribute('aria-valuetext',readable);
    const gap='Gap of '+spread(row).toFixed(2);
    const readings=values.map((value,i)=>names[i]+'  '+value.toFixed(3)).join('\n');
    get('gap').textContent=gap;
    get('values').textContent=readings;
    describe('At '+readable+'. '+readings+'. '+gap+'.');
  }
  function paint(){
    main.drawImage(still,0,0,w,h);
    if(mode==='field'){
      for(let i=0;i<routes.length;i++){
        const row=routes[i];
        const j=Math.floor(((phase+.381966*i)%1)*(row.length-1));
        const [x,y]=row[j];
        if(y<41 || y>h-41 || Math.abs(Math.abs(x-w/2)-unit)<unit*.19 && Math.abs(y-h/2)<unit*.19)continue;
        disk(x,y,1.75,ice,0,main);
      }
    }
    if(mode==='loop'&&send){
      const i=Math.min(3,Math.floor(phase*4)), t=phase*4-i;
      const [x,y]=corners[i].map((v,j)=>v*(1-t)+t*corners[i+1][j]);
      glow(x,y,22,gold+'aa',main);disk(x,y,4,paper,0,main);
    }
  }
  function redraw(){
    if(!w||!h)return;
    c.fillStyle=sky;c.fillRect(0,0,w,h);glow(w/2,h/2,Math.max(w,h)*.66,'#21567c66');
    ({field:fields,decay:neutron,loop:circuit,running:curves})[mode]();
    paint();
  }
  function resize(){
    const rect=canvas.getBoundingClientRect();w=rect.width; h=rect.height;
    const dpr=Math.min(devicePixelRatio||1,2);
    if(!w||!h)return;
    for(const ctx of [main,c]){
      ctx.canvas.width=Math.round(w*dpr);ctx.canvas.height=Math.round(h*dpr);
      ctx.setTransform(ctx.canvas.width/w,0,0,ctx.canvas.height/h,0,0);
    }
    redraw();
  }
  function tick(time){
    // The first frame timestamp can precede the call that registered it.
    // Always measure elapsed time between animation frames on the same clock.
    phase+=Math.min(.06,(time-(last??time))/1000)/(mode==='loop'?3.7:6);
    last=time;
    if(phase>=1 && mode==='loop'){send=false;phase=0;get('send').textContent='Send round';paint();return;}
    phase%=1;paint();raf=requestAnimationFrame(tick);
  }
  function animate(){
    cancelAnimationFrame(raf);
    get('play').textContent=playing?'Pause':'Play';
    get('send').textContent=send?'Stop':'Send round';
    if(visible && !document.hidden && ((mode==='field' && playing) || (mode==='loop' && send))){
      last=undefined;raf=requestAnimationFrame(tick);
    }
  }
  function pressed(key,value) {
    for(const b of root.querySelectorAll('[data-fc-'+key+']'))b.setAttribute('aria-pressed',b.getAttribute('data-fc-'+key)===value);
  }
  function setModel(next){
    model=next;pressed('model',next);
    if(!data)return;
    scale.max=data[next].trace.length-1;
    scale.value=scale.max;
    redraw();
  }
  function choose(next){
    mode=next; canvas.dataset.mode=mode;
    send=false;phase=0;
    pressed('mode',mode);pressed('field',kind);pressed('state',after?'after':'before');
    for(const panel of root.querySelectorAll('[data-fc-panel]'))panel.hidden=panel.dataset.fcPanel!==mode;
    resize();animate();
  }
  root.addEventListener('click',e=>{
    const button=e.target.closest('button');if(!button)return;
    const d=button.dataset;
    if(d.fcMode)choose(d.fcMode);
    if(d.fcField){kind=d.fcField;pressed('field',kind);redraw();}
    if(d.fcState){after=d.fcState==='after';pressed('state',d.fcState);redraw();}
    if(d.fcModel)setModel(d.fcModel);
    if(button===get('play')){playing=!playing;animate();}
    if(button===get('centre')){xProbe.value=0;redraw();}
    if(button===get('clear')){frame.value=twist.value=0;send=false;animate();redraw();}
    if(button===get('send')){phase=0;send=!send;animate();paint();}
    if(button===get('best')){scale.value=scale.max;redraw();}
  });
  root.addEventListener('input',redraw);
  function place(e){
    const x=e.clientX-canvas.getBoundingClientRect().left;
    xProbe.value=Math.round((x-w/2)*100/unit);redraw();
  }
  canvas.addEventListener('pointerdown',e=>{
    if(mode!=='field'||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);place(e);
  });
  canvas.addEventListener('pointermove',e=>{
    if(mode==='field'&&canvas.hasPointerCapture(e.pointerId))place(e);
  });
  window.addEventListener('physics:lesson',e=>{
    const i=e.detail.index;
    if(i<2){xProbe.value=i===0?0:30;kind='like';}
    if(i===2||i===3)after=false;
    if(i===4){frame.value=0;twist.value=90;}
    if(i===5)setModel('standard');
    choose(['field','field','decay','decay','loop','running'][i]);
  });
  document.addEventListener('visibilitychange',animate);
  reduced.addEventListener('change',()=>{if(reduced.matches){playing=false;send=false;animate();}});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;animate();}).observe(root);
  new ResizeObserver(resize).observe(canvas);
  choose(mode);
  fetch(new URL('../../data/physics/forces.json',import.meta.url)).then(res=>{
    if(!res.ok)throw new Error('Missing calculations');
    return res.json();
  }).then(result=>{
    data=result;scale.disabled=get('best').disabled=false;setModel(model);
  }).catch(()=>{get('values').textContent='Archived curves unavailable. See Paper 07D for the comparison.';});
}

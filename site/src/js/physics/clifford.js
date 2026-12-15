import {blades,moves,rewrite,product,coords,spin,compose,bond} from './clifford-model.js';
import {resize,chart,plane,walks,globeSpin,routes,bondBars} from './clifford-art.js';

const clean=x=>Math.abs(x)<.0005?0:x;
const fixed=x=>clean(x).toFixed(2).replace('-','−');
const signed=x=>(clean(x)>0?'+':'')+fixed(x);
function expression(a){
  let out='';
  for(const i of [0,1,2,4,3,5,6,7]){
    const n=clean(a[i]);
    if(n===0)continue;
    const num=Math.abs(n);
    const value=num===1?(i===0?'1':''):num.toFixed(2);
    out+=(n<0?(out?' − ':'−'):(out?' + ':''))+value+(i===0?'':blades[i]);
  }
  return out||'0';
}

function init(lab){
  const get=id=>document.getElementById('cf-'+id);
  const read=id=>Number(get(id).value);
  const put=(id,value)=>{get(id).textContent=value;};
  const pressed=(group,key)=>{
    for(const el of lab.querySelectorAll('[data-cf-'+group+']')){
      el.setAttribute('aria-pressed',String(el.getAttribute('data-cf-'+group)===String(key)));
    }
  };
  const ramp=(name,value,colour)=>{
    const row=document.createElement('div');
    row.className='cf-bar cf-'+colour;
    const label=document.createElement('span'),bar=document.createElement('i'),fill=document.createElement('b'),num=document.createElement('span');
    label.textContent=name;num.textContent=signed(value);
    fill.style.left=(50+Math.min(0,value)*50)+'%';
    fill.style.width=Math.abs(value)*50+'%';
    bar.append(fill);row.append(label,bar,num);return row;
  };
  const canvases=['plane','walk','globe','routes','bond'];
  const surfaces=new Map();
  let mix='ab', history=[{word:'xyxy',sign:1}], routeView=32;
  let playing='',raf,last,p=0;

  function draw(id){
    const view=surfaces.get(id);
    if(!view)return;
    const element=get(id);
    if(id==='plane'){
      const angle=read('angle'), {ab}=product(angle);
      plane(view,angle);
      element.setAttribute('aria-label','Two unit arrows separated by '+angle+' degrees. Shadow '+signed(-ab[0])+'. Signed area '+signed(ab[3])+'.');
    }else if(id==='walk'){
      walks(view,read('angle'),mix);
      element.setAttribute('aria-label','Starting along blue and starting along gold enclose the same area with opposite orientations. Selected result '+get('result').textContent+'.');
    }else if(id==='globe'){
      const q=spin(read('turn'),get('tilt').checked,get('negate').checked);
      globeSpin(view,q,read('turn'),read('view'),get('left').checked);
      element.setAttribute('aria-label','Rotor '+expression(q.r)+'. '+get('object').textContent+' '+get('image').textContent+'.');
    }else if(id==='routes'){
      routes(view,read('step'),routeView);
      element.setAttribute('aria-label','Gold ends at '+get('first').textContent+'. Blue ends at '+get('second').textContent+'.');
    }else {
      const q=bond(read('phase'),read('gauge'),get('compensate').checked);
      bondBars(view,q);
      element.setAttribute('aria-label','Components in the basis 1, xy, xz, yz. Right state '+expression(q.local)+'. Link '+expression(q.adjusted)+'. Translated state '+expression(q.received)+'.');
    }
  }
  const observer=new ResizeObserver(entries=>{
    for(const {target} of entries) {
      const id=target.id.slice(3);
      surfaces.set(id,resize(target));draw(id);
    }
  });
  for(const id of canvases)observer.observe(get(id));

  function combination(){
    const angle=read('angle');
    const result=product(angle)[mix];
    const [operation,reason]={
      ab:['Blue followed by gold','The number is minus the shadow. The plane term follows the sweep from blue towards gold.'],
      ba:['Gold followed by blue','The number stays fixed. Reversing the walk reverses the orientation of the plane term.'],
      symmetric:['Add both orders and halve','The opposite area terms cancel. Only the number part can survive.'],
      alternating:['Subtract gold-first from blue-first and halve','The equal number parts cancel. Only the signed area remains.']
    }[mix];
    put('operation',operation);
    put('result',expression(result));
    put('explain',reason);
    get('bars').replaceChildren(ramp('Grade 0 · 1',result[0],'ice'),ramp('Grade 2 · xy',result[3],'gold'));
    pressed('mix',mix);draw('walk');
  }
  function angleTo(value){
    get('angle').value=get('angle2').value=value;
    const {ab}=product(value);
    put('shadow',signed(-ab[0]));put('area',signed(ab[3]));
    put('degrees',value+'°');put('degrees2',value+'°');
    pressed('angle',value);draw('plane');combination();
  }
  function predict(choice){
    angleTo(60);mix='ba';combination();
    pressed('guess',choice);
    const reply=choice==='area'?'Yes. The sweep reverses.':choice==='number'?'The two arrows have the same dot product in either order.':'Only the signed area changes here.';
    put('prediction',reply+' At 60° the number stays at −0.50. The area term changes from +0.87xy to −0.87xy. Try Half the sum below.');
  }
  function showWord(){
    const {word,sign}=history.at(-1),possible=moves(word);
    const letters=[...word].map(ch=>{
      const tile=document.createElement('em');tile.textContent=ch;tile.dataset.axis=ch;return tile;
    });
    get('algebra').replaceChildren(sign<0?'−':'+',...letters,word.length?'':'1');
    get('algebra').setAttribute('aria-label',(sign<0?'Minus ':'Plus ')+(word?[...word].join(' '):'one'));
    const row=possible.map(m=>{
      const button=document.createElement('button');
      button.type='button';
      button.dataset.cfMove=m.i;
      button.textContent=(m.equal?'Collapse ':'Swap ')+m.pair+' · '+(m.i+1)+'–'+(m.i+2);
      return button;
    });
    get('moves').replaceChildren(...row);
    const trail=history.map(state=>{
      const step=document.createElement('li');
      step.textContent=(state.sign<0?'−':'+')+(state.word||'1');return step;
    });
    get('history').replaceChildren(...trail);
    get('undo').disabled=history.length<2;
    get('finish').disabled=possible.length===0;
    for(const button of lab.querySelectorAll('[data-cf-add]'))button.disabled=history[0].word.length>=8;
    for(const item of lab.querySelectorAll('[data-cf-grade]'))item.classList.toggle('is-result',!possible.length&&Number(item.dataset.cfGrade)===word.length);
    const reason=possible.length?'Choose a pair by its positions. Each legal step flips the sign.':'Grade '+word.length+' · '+['a scalar','an arrow','an oriented plane','an oriented volume'][word.length]+'. The remaining letters are distinct and in order.';
    put('hint',reason);
    pressed('word',history[0].word);
  }
  function loadWord(word) {history=[{word,sign:1}];showWord();}
  function spinView(){
    const angle=read('turn'), tilted=get('tilt').checked, opposite=get('negate').checked, left=get('left').checked;
    const q=spin(angle,tilted,opposite);
    put('turn-value',angle+'°');put('view-value',read('view')+'°');
    put('rotor',expression(q.r));put('image',expression(left?q.left:q.complete));
    put('object',left?'Left product · Rv':'Turned arrow');
    let note;
    if(left){
      if(Math.abs(q.left[7])>1e-6)note='The drawing shows only the arrow part. The extra xyz term has grade three.';
      else if(!tilted)note='With the tilt off, one-sided multiplication stays in the plane. Compare its angle with the full turn.';
      else note='At this angle the plane coefficient vanishes. Try 120° to reveal the extra grade.';
    } else if(opposite)note='Both factors changed sign. Their signs cancel, so the arrow stays put.';
    else if(angle===360)note='The vector is home. The rotor is −1. Continue for one more lap.';
    else if(angle===720)note='Now both have returned. Two laps of the arrow make one lap of the rotor.';
    else if(angle===0)note='Rotor +1 leaves the arrow unchanged. Compare 360° and 720°.';
    else note='The rotor dial has advanced '+(angle/2)+'°. '+(tilted?'The z component stays at 0.60.':'The whole arrow stays in the xy plane.');
    put('spin-note',note);pressed('turn',angle);draw('globe');
  }
  function paths(){
    const angle=read('step'), first=compose(angle), second=compose(angle,true);
    const diff=Math.hypot(...coords(first.end).map((v,i)=>v-coords(second.end)[i]));
    put('step-value',angle+'°');put('first',expression(first.end));put('second',expression(second.end));
    const note=angle===180?'The final directions match. The two products differ by sign, giving the same action on every arrow.':
      angle===90?'Gold goes from x to y to z. Blue stays on x during its first turn, then reaches y.':
      angle===0?'Both rotors are +1. Neither path moves.':'The tips finish '+diff.toFixed(3)+' units apart on the unit sphere, measured along the straight chord.';
    put('order-note',note);
    const make=(text,style)=>{const div=document.createElement('div');div.textContent=text;div.className='cf-value cf-'+style;return div;};
    get('products').replaceChildren(make(expression(first.total),'gold'),make(expression(second.total),'ice'));
    pressed('step',angle);draw('routes');
  }
  function connection(){
    const translate=get('compensate').checked,phase=read('phase'),frame=read('gauge');
    const q=bond(phase,frame,translate);
    put('phase-value',phase+'°');put('gauge-value',frame+'°');
    put('score',fixed(q.before)+' → '+fixed(q.alignment));put('energy',fixed(q.energy));
    const same=Math.abs(q.before-q.alignment)<1e-9;
    put('gauge-note',translate?'The state and the link can both change while their full product stays fixed.':
      same?'The number happens to agree here. Align the signal, then change the frame.':'The state changed without its link. We are now comparing different physical configurations.');
    draw('bond');
  }
  function stop(){
    playing='';cancelAnimationFrame(raf);
    put('play','Play');put('run','Play');
    get('result').setAttribute('aria-live','polite');
  }
  function animate(t){
    p+=Math.min(65,t-last)*(playing==='angle' ? .033 : .064);last=t;
    if(playing==='angle'){
      if(p>180)p-=360;
      const value=Math.round(p);if(value!==read('angle'))angleTo(value);
    }else if(playing==='spin'){
      get('turn').value=Math.min(720,Math.round(p));spinView();
      if(p>=720){stop();return;}
    }else return;
    raf=requestAnimationFrame(animate);
  }
  function play(which){
    const pause=playing===which;stop();
    if(pause)return;
    playing=which;last=performance.now();
    p=which==='angle'?read('angle'):read('turn')===720?0:read('turn');
    put(which==='angle'?'play':'run','Pause');
    get('result').setAttribute('aria-live','off');
    raf=requestAnimationFrame(animate);
  }
  lab.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||!lab.contains(b))return;
    const d=b.dataset;
    if(b===get('play')){play('angle');return;}
    if(b===get('run')){play('spin');return;}
    if(b.closest('.math-block'))return;
    stop();
    if(d.cfAngle!==undefined)angleTo(Number(d.cfAngle));
    if(d.cfMix){mix=d.cfMix;combination();}
    if(d.cfGuess)predict(d.cfGuess);
    if(d.cfWord!==undefined)loadWord(d.cfWord);
    if(d.cfAdd && history[0].word.length<8)loadWord(history[0].word+d.cfAdd);
    if(d.cfMove!==undefined){
      history.push(rewrite(history.at(-1),Number(d.cfMove)));showWord();
      // Preserve keyboard progress as legal moves disappear.
      if(e.detail===0)(get('moves').querySelector('button')||get('undo')).focus({preventScroll:true});
    }
    if(b===get('undo')&&history.length>1){history.pop();showWord();}
    if(b===get('erase'))loadWord('');
    if(b===get('finish')){
      let next=moves(history.at(-1).word)[0];
      while(next){history.push(rewrite(history.at(-1),next.i));next=moves(history.at(-1).word)[0];}
      showWord();
    }
    if(d.cfTurn!==undefined){get('turn').value=d.cfTurn;spinView();}
    if(b===get('transfer')){
      const value=2*read('angle');
      get('turn').value=value<0?value+720:value;
      get('left').checked=get('negate').checked=get('tilt').checked=false;
      spinView();get('globe').scrollIntoView({block:'center'});
      get('turn').focus({preventScroll:true});
    }
    if(d.cfStep!==undefined){get('step').value=d.cfStep;paths();}
    if(b===get('show-products')){
      const el=get('products');el.hidden=!el.hidden;
      b.setAttribute('aria-expanded',String(!el.hidden));
      b.textContent=el.hidden?'Compare the two rotors':'Hide the two rotors';
    }
    if(b===get('align')){get('phase').value=30;connection();}
    if(b===get('relabel')){get('gauge').value=180;connection();}
  });
  lab.addEventListener('input',e=>{
    const id=e.target.id.slice(3);stop();
    if(['angle','angle2'].includes(id))angleTo(read(id));
    if(['turn','view','tilt','left','negate'].includes(id))spinView();
    if(id==='step')paths();
    if(['phase','gauge','compensate'].includes(id))connection();
  });
  let drag;
  for(const id of ['plane','globe','routes']){
    const canvas=get(id);
    function move(e) {
      if(!drag||!canvas.hasPointerCapture(e.pointerId))return;
      if(id==='plane'){
        const rect=canvas.getBoundingClientRect(),{x,y,r}=chart(rect.width,rect.height);
        const dx=e.clientX-rect.left-x,dy=y-e.clientY+rect.top;
        if(Math.hypot(dx,dy)>r*.1)angleTo(Math.round(Math.atan2(dy,dx)*180/Math.PI));
      }else{
        const yaw=Math.round(drag.start+(e.clientX-drag.x)*250/canvas.clientWidth);
        const normalized=((yaw+180)%360+360)%360-180;
        if(id==='globe'){get('view').value=normalized;spinView();}
        else {routeView=normalized;draw('routes');}
      }
    }
    canvas.addEventListener('pointerdown',e=>{
      if(e.button!==0||!e.isPrimary)return;
      stop();canvas.setPointerCapture(e.pointerId);
      drag={start:id==='globe'?read('view'):routeView,x:e.clientX};
      move(e);
    });
    canvas.addEventListener('pointermove',move);
    canvas.addEventListener('lostpointercapture',()=>{drag=null;});
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  const watching=new IntersectionObserver(entries=>{
    for(const item of entries)if(!item.isIntersecting &&
      ((playing==='angle'&&item.target===get('start'))||(playing==='spin'&&item.target===get('spin'))))stop();
  });
  watching.observe(get('start'));watching.observe(get('spin'));
  angleTo(60);showWord();spinView();paths();connection();
}

const root=document.querySelector('#clifford');
if(root) init(root);

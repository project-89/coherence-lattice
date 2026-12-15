import {$,btn} from '../ui.js';
import {CHOOSE,REVEAL,REST,DAY} from './estuary.js';

const side=value=>value>0?'right':'left';
function garden(t,session){
  const g=t.state.estuary;
  if(!g)return;
  const weather=g.cue===1?'Sun':g.cue===-1?'Rain':'Quiet';
  const seen=g.correct+g.holds+g.wrong;
  const start=g.day===1;
  const choice=g.choice===0?'The gate held.':!g.sent?'The gate chose '+side(g.choice)+'. Pipes are closed.':
    'Water went '+side(g.choice)+'.';
  $('question').textContent=start?'Which flower needs water?':g.revealed===null?'What did the ring learn?':
    g.choice===0?'The gate held':g.choice===g.revealed?'The ring chose well':'The other flower was thirsty';
  $('chapter').textContent='Estuary · Day '+g.day+' · '+weather+
    (seen?' · '+g.correct+'/'+seen+' right':'');
  $('lead').textContent=g.choice===null?
    start?'Sun and rain turn the ring. It must choose a flower before a glint of gold reveals which one is thirsty.':
    g.dawn<40?'The same clocks feel a new morning. Each valve still has the links it learned yesterday.':
      'The sky has gone quiet. Now the ring has to choose.':
    g.revealed===null?choice+' Look for gold at the thirsty flower.':
    choice+' The '+side(g.revealed)+' flower needed water. '+
      (g.dawn<REST?t.params.fixed||t.params.freezePorts?'Valve learning is frozen.':'Watch the valve links change.':'Another dawn is coming.');
  const toChoice=g.dawn<CHOOSE,toReveal=!toChoice&&g.dawn<REVEAL;
  const next=toChoice?CHOOSE:toReveal?REVEAL:DAY;
  $('actions').innerHTML=btn('watchGarden',toChoice?'See the choice':toReveal?'Show the need':'Next morning','data-to="'+(t.tick+next-g.dawn)+'"','primary')+
    btn('act',g.polarity>0?'Reverse seasons':'Restore seasons','data-id="reverse"')+
    (session.ref?btn('unsplit','Keep B'):btn('takeRing','Carry the ring'));
}

function forecast(t) {
  const p=t.params,r=t.state.forecast,blind=p.blind;
  const pending=r&&!r.truth;
  const count=r?(blind?4096:r.offered-r.withdrawn):0;
  const wrong=r?(blind?r.naiveFailures:r.failures):null;
  const fmt=k=>k.toLocaleString('en-US');
  $('question').textContent='How far ahead can you see?';
  $('chapter').textContent='The same ocean · Forecast';
  $('lead').textContent=!r?'Before the next wave, predict which tips will be above the line.':
    pending?blind?'The mean makes a prediction for every clock. Tap one clock to disturb it before the wave arrives.':
    (count?'Gold predicts above. Blue predicts on or below. Dark tiles stay open.':'No patch cleared the margin. Try a shorter horizon.')+
      (r.withdrawn?' Violet marks withdrawn predictions.':count?' Tap to disturb one clock.':''):
    !count?'No predictions survived. The experiment has nothing to score. Look a little less far ahead.':
    fmt(count)+' of 4,096 predicted. '+(wrong?'Pink marks '+fmt(wrong)+' wrong.':'All '+fmt(count)+' agreed.')+
      (r.withdrawn&&!blind?' '+fmt(r.withdrawn)+' withdrawn.':'')+' Try a different horizon.';
  $('horizon').value=r?.look??p.look;
  $('actions').innerHTML=(pending?btn('checkFuture','Check at '+r.due,'','primary'):
    btn('forecast',r?'Predict again':'Predict','','primary'))+
    (r?btn('foldRule',blind?'Use bounds':'Trust the mean'):'')+btn('foldLens','Fold');
}

export function setView(t,session){
  const select=$('view-select');
  const mode=session.view;
  const future=mode==='future';
  if(mode==='estuary')garden(t,session);
  else if(future)forecast(t);
  else if(mode==='lens'){
    $('question').textContent='Which clocks can speak as one?';
    $('chapter').textContent='The same ocean · 64 × 64';
    $('lead').textContent=t.params.blind?
      'Pink marks clocks on the wrong side of the line. Try the safe fold at this very instant.':
      'Gold is above the line. Blue is on or below it. Choose a tile and turn one clock. Does the tile split?';
    $('actions').innerHTML=btn('foldRule',t.params.blind?'Check the fold':'Trust the mean','','primary')+
      btn('act','Turn one clock','data-id="turnHere"')+btn('forecast','Look ahead')+btn('ocean','Return');
  }else if(!session.ref&&t.state.lens){
    $('actions').querySelector('[data-id="pulse"]')?.remove();
    $('actions').insertAdjacentHTML('beforeend',t.state.estuary?btn('garden','Estuary'):btn('foldLens','Fold the light'));
  }
  for(const o of select.options){
    const ring=['trace','sectors'].includes(o.value);
    const lens=['lens','future'].includes(o.value);
    o.hidden=o.disabled=o.value==='estuary'?!t.state.estuary:ring?!t.state.ear:lens?!t.state.lens:t.state.level<2&&o.value!=='light';
  }
  if(select.selectedOptions[0]?.hidden)session.view=select.value='light';
  select.parentElement.hidden=t.state.level<2;
  $('camera').hidden=t.state.level<2||mode==='lens'||future||mode==='estuary';
  $('stage').classList.toggle('lenses',t.state.level>=2);
}

export function viewStamp(t) {
  const r=t.state.forecast,g=t.state.estuary;
  return [t.params.blind,t.params.look,r?.start,r?.due,r?.withdrawn,!!r?.truth,
    g?.day,g?.cue,g?.choice,g?.revealed,g?.dawn<REST,g?.polarity,t.params.freezePorts,t.params.fixed].join();
}

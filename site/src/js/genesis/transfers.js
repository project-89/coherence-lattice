import {labs} from './atlas.js';
import {esc,btn,icon} from './ui.js';

// The branch holding the original experiment remains in the notebook. These
// are deliberately limited inputs to another model, never entire worlds.
export function offers(s) {
  const outputs=s.outputs();
  return labs.flatMap(lab=>lab.items.flatMap(target=>
    outputs.filter(c=>target!==s.instrument&&target.accepts?.includes(c.family))
      .map(carry=>({target,lab,carry}))));
}
export function originName(s) {
  const arm=s.ref?' · '+(s.active===s.ref?'A':'B'):'';
  return s.active.instrument.title+arm+' · tick '+s.tick;
}
export function explainTransfer(t,carry) {
  if(carry.family==='garden') {
    if(t.instrument.id==='origin'&&t.state.estuary)
      return 'The 32 hands turn into the receiving frame. All 32 ring links, both valve banks, present flow and the count of revealed lessons cross. Compare Garden pressure at arrival. The receiving body uses its own motion, threshold and probe. The weather, ocean and future outcomes stay here.';
    if(t.instrument.id==='origin')
      return 'This carries 32 listener phases and all 32 ring links. The new body supplies its own motion rule and neutral motor connections. It starts with zero lessons. The ocean and its spokes stay here.';
    return 'This carries the 32 ring angles, internal and motor links, lesson count and motor trace. It leaves the external world and the history of individual inputs behind.';
  }
  return 'Only a profile of 32 angles and an order reading travel. The new instrument supplies its own coupling strengths, boundaries and rules.';
}
export function transferList(s) {
  const list=offers(s);
  const group=(family,label)=> {
    const options=list.filter(row=>row.carry.family===family);
    if(!options.length)return '';
    return `<section class="part"><h3>${label}</h3>
      <p>${esc(explainTransfer(s.active,options[0].carry))}</p>
      ${options.map(({target:i,lab:l})=>`<button class="station" data-cmd="port" data-id="${i.id}" data-input="${family}" style="--tint:${l.tint}">
        <span><b>${esc(i.title)}</b><small>${esc(l.label)}</small><em>${esc(i.question)}</em></span>${icon('forward')}</button>`).join('')}</section>`;
  };
  return `<p class="eyebrow">${esc(originName(s))}</p>
    <h3 class="large">Where should this signal go?</h3>
    <p>Choose a destination to inspect what it can receive. Taking the signal saves this moment in your notebook first.</p>
    ${group('garden','Ring and links')+group('pulse','Phase samples')}
    <div class="buttons">${btn('atlas','All instruments')}</div>`;
}
export function offerButton(s) {
  return s.instrument.contact?btn('ports','Take a signal','','outline','path'):'';
}

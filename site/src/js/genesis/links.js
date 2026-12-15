// Interpret the same address in the observatory, offline camera and local
// runner. Parse only. A link never authorizes fetching a resource.
import {byId} from './atlas.js';
import {DEFAULT_SEED,tapeFor,TRIAL_BUNDLE} from './engine.js';
import {comparison} from './pairs.js';
import {walks,walkAt,makeRecipe} from './walks.js';

export function sceneRecipe(q){
  const id=q.get('scene')||'origin',ins=byId.get(id);
  if(!ins)throw Error('Unknown instrument. Open Explore to find a laboratory.');
  const cursor=Number(q.get('tick')||0),view=q.get('view');
  if(!Number.isInteger(cursor)||cursor<0||cursor>Math.min(ins.end??50000,50000))
    throw Error('Invalid tick in link.');
  if(view&&!(ins.views||[['main']]).some(([key])=>key===view))
    throw Error('Unknown view for '+id+'.');
  if(q.get('pair')==='1'){
    const pair=comparison(ins,Number(q.get('seed')??DEFAULT_SEED),cursor);
    if(view)pair.view=view;
    return pair;
  }
  const preset=q.has('preset')?ins.presets?.[Number(q.get('preset'))]:{};
  if(!preset)throw Error('Unknown preset for '+id+'.');
  const initial={...preset.params};
  for(const c of ins.controls||[]){
    if(!q.has(c.id))continue;
    const v=q.get(c.id);
    if(typeof c.value==='boolean'&&v!=='true'&&v!=='false')
      throw Error('Choose true or false for '+c.label+'.');
    initial[c.id]=typeof c.value==='number'?Number(v):typeof c.value==='boolean'?v==='true':v;
  }
  const trial=tapeFor(ins,{seed:Number(q.get('seed')??preset.seed??DEFAULT_SEED),
    cursor,initial,events:preset.events});
  return {format:TRIAL_BUNDLE,trial,view:view||preset.view};
}

export function readLink(input,{home=false}={}){
  const {search,hash,pathname}=new URL(input,'https://genesis.invalid/genesis/');
  const q=new URLSearchParams(hash.startsWith('#scene=')||hash.startsWith('#path=')?hash.slice(1):search);
  const panel=q.get('panel');
  if(hash.startsWith('#trial=')){
    const encoded=hash.slice(7).replaceAll('-','+').replaceAll('_','/');
    const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
    const row=JSON.parse(new TextDecoder().decode(bytes));
    return {row,panel,shared:true,pause:true};
  }
  // Reaction paths and the path-skill control also use "path". Only a
  // field trip name takes precedence over a valid instrument control.
  const id=q.get('scene'),path=q.get('path');
  if(path&&(walks.some(x=>x.id===path)||!byId.get(id)?.controls?.some(c=>c.id==='path'))){
    const trip=walkAt(path,Number(q.get('stop')||1)-1);
    return {row:makeRecipe(trip.stop),trip,pause:true};
  }
  if(!home&&!id&&!/^\/genesis\/(index\.html)?$/.test(pathname))
    throw Error('Use a Genesis scene, field trip or shared trial URL.');
  const row=sceneRecipe(q);
  const preset=q.has('preset')&&!row.reference&&byId.get(row.trial.scene).presets[Number(q.get('preset'))];
  const pause=q.has('tick')||q.get('play')==='0'||!!(preset?.pause&&q.get('play')!=='1');
  return {row,panel,pause};
}

// Shots can start from a previous trial, jump over ticks or hold still.
// At a cut, the first frame of the next shot owns the boundary.
export function atFilmTime(film,seconds){
  if(!Number.isFinite(seconds)||seconds<0||seconds>film.duration)throw Error('Time outside this film.');
  const frame=Math.floor(seconds*film.fps+1e-5);
  const cue=film.cues.findLast(c=>c.firstFrame<=frame);
  const tick=cue.ticks[Math.min(cue.frames-1,frame-cue.firstFrame)];
  return readLink(cue.url.replace(/\btick=\d+/,'tick='+tick));
}

// The worker and the command-line runner share the same numerical path.
import {Trial,series,control,valueOf,clone} from './engine.js';

export function* grid(instrument,spec,{key,values,repeats=1,steps=120}) {
  const c=control(instrument,key);
  if(!(Array.isArray(values)&&values.length))throw Error('Choose at least one control value.');
  if(new Set(values).size!==values.length)throw Error('Each setting must be distinct. Use repeats for more seeds.');
  for(const v of values)valueOf(c,v);
  if(!Number.isSafeInteger(repeats)||repeats<1)throw Error('A repeat count must be a positive integer.');
  if(!Number.isSafeInteger(steps)||steps<0||steps>(instrument.end??Infinity))throw Error('Invalid end tick.');
  if(spec.events?.some(e=>e.tick<=steps&&e.id==='param'&&e.key===key))
    throw Error('This trial changes the chosen control during the run. Start a clean trial or choose a different control.');
  const initial=clone(spec.initial);
  // A seed is common across the control settings of one replicate. The next
  // replicate gets the next seed. A replay's fixed archive is still one source.
  for(let n=0;n<repeats;n++)for(const value of values){
    const seed=(spec.seed+n)>>>0;
    const run=new Trial(instrument,{...spec,seed,initial:{...initial,[key]:valueOf(c,value)},
      cursor:steps,horizon:Math.max(steps,spec.horizon||0)}, {bytes:0});
    yield {seed,setting:value,tick:run.tick,...run.read()};
  }
}

export function* repeat(instrument,job) {
  if(job.sweep)yield* grid(instrument,job.trial,job.sweep);
  else{
    const every=job.every??1;
    const other=job.reference&&series(instrument,job.reference,every);
    const primary=series(instrument,job.trial,every);
    if(!other){yield* primary;return;}
    // Keep intervention instants even when A and B have different event lists.
    let a=other.next(),b=primary.next();
    while(!a.done||!b.done) {
      if(!a.done&&(b.done||a.value.tick<=b.value.tick)){
        yield {side:'A',...a.value};a=other.next();
      } else {
        yield {side:'B',...b.value};b=primary.next();
      }
    }
  }
}
export function summarise(rows,key) {
  const sets=new Map();
  for(const r of rows){
    if(!sets.has(r.setting))sets.set(r.setting,[]);
    if(r[key]!=null)sets.get(r.setting).push(r[key]);
  }
  return [...sets].map(([setting,x])=>({setting,n:x.length,
    mean:x.length?x.reduce((a,b)=>a+b,0)/x.length:null,
    min:x.length?Math.min(...x):null,max:x.length?Math.max(...x):null}));
}

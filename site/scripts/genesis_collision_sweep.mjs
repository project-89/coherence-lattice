// Optional, exhaustive resolution check of distinct launch settings. Redirect
// stdout to a fresh external CSV. No empirical weighting or rate inference.
import {Trial} from '../src/js/genesis/engine.js';
import collision,{prepareFlight} from '../src/js/genesis/collision/index.js';

const [scene]=collision;
await prepareFlight();
function shot(p,fine) {
  const t=new Trial(scene,{initial:{...p,fine}},{bytes:0}).seek(scene.end);
  const {time,drift,passes}=t.read();
  return [t.state.exit,time,drift,passes];
}

const stats={launches:0,nominal:{},fine:{},maxDrift:[0,0],differentChannels:0,differentCrossings:0};
console.log('incident,isotope,vibration,phase,exit,time,drift,crossings,fineExit,fineTime,fineDrift,fineCrossings');
for(let incident=6;incident<=26;incident+=.5)
  for(const isotope of ['H','D']) for(let vibration=0;vibration<=4;vibration+=.5)
    for(let phase=0;phase<(vibration?360:1);phase+=15) {
      const p={incident,isotope,vibration,phase};
      const a=shot(p,false), b=shot(p,true);
      console.log([incident,isotope,vibration,phase,...a,...b].join(','));
      stats.launches++;
      stats.nominal[a[0]]=(stats.nominal[a[0]]||0)+1;
      stats.fine[b[0]]=(stats.fine[b[0]]||0)+1;
      stats.maxDrift[0]=Math.max(stats.maxDrift[0],a[2]);
      stats.maxDrift[1]=Math.max(stats.maxDrift[1],b[2]);
      if(a[0]!==b[0]) stats.differentChannels++;
      if(a[3]!==b[3]) stats.differentCrossings++;
    }
console.error(stats);

import {ready} from './atlas.js';
import {repeat} from './repeat.js';

self.onmessage=async({data:job})=>{
  try{
    const instrument=await ready(job.trial.scene);
    const rows=[];
    for(const row of repeat(instrument,job)){
      rows.push(row);
      if(job.sweep||!(rows.length%200))self.postMessage({progress:rows.length});
    }
    self.postMessage({rows});
  }catch(error){self.postMessage({error:error.message});}
};

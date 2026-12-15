#!/usr/bin/env node
// The same synchronous numerical modules as the browser, without a DOM or GPU.
import {readFileSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {deepStrictEqual} from 'node:assert';
import {labs,ready} from '../src/js/genesis/atlas.js';
import {Trial,DEFAULT_SEED,csv} from '../src/js/genesis/engine.js';
import {repeat} from '../src/js/genesis/repeat.js';
import {comparison,comparisons,preparedPair} from '../src/js/genesis/pairs.js';
import {readLink,atFilmTime} from '../src/js/genesis/links.js';
import {unpackCard} from '../src/js/genesis/postcard.js';
import {walkAt,walkingGuide,makeRecipe,observation} from '../src/js/genesis/walks.js';

const usage=`From site/ run node scripts/genesis_run.mjs followed by one of

  list
  walk [PATH STOP]
  describe SCENE
  run SCENE [--tick N] [--seed N] [--set id=value ...] [--preset N]
  pair SCENE [--tick N] [--seed N] [--every N] [--csv]
  url 'GENESIS_LINK' [--every N] [--csv]
  frame SECONDS [--every N] [--csv]
  replay FILE.json [--every N] [--csv]
  replay FILE.webp [--every N] [--csv]
  sweep FILE.json [--csv]

Links are parsed locally. A field trip opens at its first tick. The walk
command visits its last tick. Frame uses seconds in the released film.
An unqualified run emits the endpoint. Add --every or --csv for a time series.
Presets use the zero-based index in the experiment guide. Sweep compares any
saved rows with a fresh run. A different JS engine can change floating point
round-off. Keep the original and record which engine you used.`;
const print=data=>process.stdout.write(JSON.stringify(data,null,2)+'\n');

async function main() {
  const {values:opts,positionals:[op,file,stop]}=parseArgs({allowPositionals:true,options:{
    csv:{type:'boolean'},seed:{type:'string'},every:{type:'string'},tick:{type:'string'},
    set:{type:'string',multiple:true},preset:{type:'string'},help:{type:'boolean'}
  }});
  if(!op||opts.help)return console.log(usage);
  if(op==='walk'){
    if(!file)return print(walkingGuide().map(({id,title,stops})=>({id,title,stops:stops.map(s=>s.title)})));
    const item=walkAt(file,Number(stop??1)-1);
    const recipe=makeRecipe(item.stop,true);
    const i=await ready(item.stop.scene);
    const trials=[recipe.reference,recipe.trial].filter(Boolean).map(t=>new Trial(i,t,{bytes:0}));
    return print({title:item.stop.title,question:item.stop.ask,observation:observation(item.stop,trials),
      mode:i.kind,limits:i.science.limits,recipe,readings:trials.map(t=>t.read())});
  }
  if(op==='list')return print(labs.map(({label,items})=>({label,items:items.map(({id,title,kind})=>({id,title,kind}))})));
  if(!['describe','run','pair','replay','sweep','url','frame'].includes(op)||!file)throw Error(usage);
  let job;
  if(op==='url'||op==='frame'){
    if(opts.tick||opts.set||opts.preset||opts.seed)throw Error('A link or frame supplies its own settings.');
    const {row}=op==='url'?readLink(file):atFilmTime(JSON.parse(
      readFileSync(new URL('../public/media/genesis/film.json',import.meta.url),'utf8')),Number(file));
    job=row.trial?row:{trial:row};
  }else if(op==='pair'){
    const ins=await ready(file);
    if(opts.set||opts.preset)throw Error('Use run for custom initial settings.');
    job=comparison(ins,Number(opts.seed??DEFAULT_SEED),Number(opts.tick??ins.end??120));
  }else if(op==='run'||op==='describe') {
    const ins=await ready(file);
    if(op==='describe')return print(ins);
    const sample=opts.preset==null?{}:ins.presets?.[Number(opts.preset)];
    if(!sample)throw Error('No such preset for '+file);
    const initial={...sample.params};
    for(const part of opts.set||[]) {
      const k=part.indexOf('='),name=part.slice(0,k),v=part.slice(k+1);
      const c=ins.controls.find(p=>p.id===name);
      if(!c||k<1||!v)throw Error('Unknown setting '+part);
      initial[name]=typeof c.value==='string'?v:JSON.parse(v);
    }
    job={trial:{scene:file,seed:Number(opts.seed??sample.seed??DEFAULT_SEED),initial,
      events:sample.events||[],cursor:Number(opts.tick??ins.end??120)}};
  }else{
    const data=readFileSync(file);
    const card=/\.webp$/i.test(file)?unpackCard(data):null;
    const raw=card?card.recipe:JSON.parse(data.toString('utf8'));
    if(card)for(const t of [raw.reference,raw.trial])if(t)t.cursor=card.ticks.at(-1);
    job=raw.trial?raw:{trial:raw};
    if(op==='sweep'&&!job.sweep)throw Error('Choose a sweep recipe.');
    if(op==='replay'&&job.sweep)throw Error('Use sweep for a sweep recipe.');
  }
  const i=await ready(job.trial.scene);
  job.pair=preparedPair(i,job);
  if(!opts.csv&&!opts.every&&!job.sweep){
    const endpoint=t=>{
      const run=new Trial(i,t,{bytes:0});
      return {tick:run.tick,seed:run.tape.seed,params:run.params,readings:run.read(),probe:i.probe?.(run.state,run.params)};
    };
    return print({scene:i.id,kind:i.kind,arms:job.pair?comparisons[job.pair]?.labels:undefined,trial:endpoint(job.trial),
      reference:job.reference?endpoint(job.reference):undefined,limits:i.science.limits});
  }
  job.every=Number(opts.every??1);
  const output=repeat(i,job);
  const rows=job.sweep?[...output]:output;
  if(job.sweep&&job.rows)deepStrictEqual(rows,job.rows,'Recomputed sweep differs from the saved rows.');
  if(!opts.csv)return print(Array.isArray(rows)?rows:[...rows]);
  let keys;
  for(const row of rows){
    const vals=Object.values(row);
    if(!keys){keys=Object.keys(row);process.stdout.write(csv(keys,[vals]));}
    else process.stdout.write(csv(vals,[]));
  }
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});

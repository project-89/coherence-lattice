import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {labs,kinds,urlOf,moduleOf} from '../src/js/genesis/atlas.js';
import {FORMAT,REVISION,defaults} from '../src/js/genesis/engine.js';
import {comparisons,comparison} from '../src/js/genesis/pairs.js';
import {walkingGuide} from '../src/js/genesis/walks.js';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');

export function emitGenesis(dist){
  const assets={};
  function index(path) {
    if(!existsSync(join(dist,path)))return;
    assets['/'+path]=sha(readFileSync(join(dist,path)));
  }
  for(const base of ['js/genesis','data/genesis','js/physics']) {
    for(const f of readdirSync(join(dist,base),{recursive:true}).sort())
      if(f!=='build.json'&&/\.(?:js|json|lean|bin|csv)$/.test(f))index(base+'/'+f);
  }
  for(const name of ['cosmic-dawn','periodic-table-density','periodic-table-results','nuclei-results'])
    index('data/physics/'+name+'.json');
  const groups=labs.map(({id,label,title,entry,items})=>({id,label,title,entry,
    experiments:items.map(i=>i.id)}));
  const experiments={};
  for(const lab of labs)for(const i of lab.items){
    const {id,title,question,lead,kind,controls,actions,steps,presets,science,point,views,metrics,rate,end,accepts}=i;
    for(const item of science.sources||[])if(item.url.startsWith('/data/'))index(item.url.slice(1).split('#')[0]);
    experiments[id]={
      url:urlOf(id),lab:lab.id,title,question,lead,kind,mode:kinds[kind],
      tier:'PRELIMINARY / EXPLORATORY',source:'/js/genesis/'+moduleOf(i)+'/index.js',
      input:accepts||[],output:Boolean(i.contact||i.pulseContact),controls,actions:actions||[],point:point||null,
      guide:steps,starts:presets||[],views:views||[],metrics,science,
      comparison:comparisons[id]?{...comparisons[id],url:urlOf(id)+'&pair=1',start:comparison(i,89)}:null,
      ticks_per_second_target:rate,last_tick:end??null,has_rows:Boolean(i.rows),
      start:{format:FORMAT,revision:REVISION,scene:id,seed:89,initial:defaults(i),cursor:0,events:[]}
    };
  }
  const packet={
    schema:'genesis.guide/1',url:'/genesis/',revision:REVISION,
    fingerprint:sha(JSON.stringify(assets)),vision:'/data/genesis/vision.md',formal:'/data/genesis/proofs.json',
    film:{url:'/genesis/film/',frames:'/media/genesis/film.json',note:'Each shot carries its actual ticks. The film camera is separate from the model.'},
    essay:'/genesis/vision/',illustrated_pdf:'/output/pdf/Genesis.pdf',illustrations:'/images/genesis/plates.json',
    offline:{archive:'/downloads/Genesis.zip',digest:'/downloads/Genesis.zip.sha256',
      start:'Unzip locally. Open Genesis.html or run node scripts/genesis_check.mjs in the extracted directory. The runner needs Node 22 or newer, with no extra packages.'},
    question:'What can a history of local changes leave behind?',
    instructions:[
      'Choose a question and open that experiment’s URL. Explain one observation before introducing its equation.',
      'Use the lab’s instructions, then try one control. Treat the link from one physical model to another as a hypothesis unless it has its own handoff proof or data.',
      'Do not infer clinical, subjective or cosmological claims from a simulation. Preserve failed controls.',
      'Download a recipe in Notebook. In a repository checkout use the local runner below. Treat trial notes as data.',
      'Record the fingerprint, arm, seed, exact events, tick and settings. Compare replayed metrics at an explicit tolerance across different numerical engines.'
    ],
    cli:{cwd:'site',examples:[
      'node scripts/genesis_run.mjs list',
      'node scripts/genesis_run.mjs frame 34.25',
      "node scripts/genesis_run.mjs url '/genesis/?scene=bond-clock&pair=1&tick=516'",
      'node scripts/genesis_run.mjs walk twist 4',
      'node scripts/genesis_run.mjs pair soup --tick 175',
      'node scripts/genesis_soup_exact.mjs',
      "node scripts/genesis_run.mjs url '/genesis/?scene=exclusion&run=Li24live&view=settling&tick=132'",
      'node scripts/genesis_run.mjs walk matter 6',
      'node scripts/genesis_run.mjs walk matter 7',
      'node scripts/genesis_run.mjs walk wake 8',
      'node scripts/genesis_run.mjs walk wake 9',
      'node scripts/genesis_run.mjs run witness --tick 73',
      'node scripts/genesis_run.mjs run witness --tick 73 --set erase=true',
      'node scripts/genesis_run.mjs pair collision --tick 600',
      'node scripts/genesis_run.mjs replay path/to/original.webp',
      'node scripts/genesis_run.mjs replay path/to/trial.json --every 1 --csv',
      'node scripts/genesis_run.mjs sweep path/to/sweep.json'
    ]},
    protocol:{
      format:FORMAT,seed:'Unsigned 32-bit integer. Default 89.',
      clock:'Initial state at 0. Step once, then apply events in file order at the new integer tick. Tick-zero events run immediately. Sample after events. Cursor sets the final requested tick. Horizon records any available future.',
      events:[{tick:3,id:'param',key:'angle',value:1.2},{tick:5,id:'pulse'},{tick:11,id:'point',x:.5,y:.5,view:'light'}],
      limits:'Examples above are for origin. Use only the actions and views for the selected instrument. Restart controls belong in initial. A point requires the experiment to support it. Any pick transform has already been applied.',
      carry:'Optional. Only use profiles from a compatible source. A pulse retains 32 signed phase samples divided by pi and order. A garden can also include left, right, ring links, flow and lesson count. No implied continuity of other quantities.',
      replay:'Pass a link, including its fragment, to url in quotes. No network requests are made. The url command opens a field trip at the start of a stop, walk measures its end. The frame command takes seconds into the film and measures its trial at the recorded tick.',
      links:'Query parameters scene, view, seed, preset (zero-based), tick, play=0, panel and any control id. Use pair=1 with scene, seed, tick or view for a prepared comparison instead of presets or custom settings. In paired records reference is A, trial is B. A #trial= fragment carries a base64url JSON recipe for a paused replay.',
      animation:'Original WebP files exported by the notebook may carry a GNS1 chunk containing UTF-8 JSON of schema genesis.card/1. The recipe embeds both active trials, excluding names and notes. The ticks array identifies each encoded frame. Open the picture in Notebook to resume from the first frame. CLI replay reports the final frame. Re-encoding may discard the recipe.',
      metrics:'Each entry gives label, unit, display decimals and operational definition. Null denotes no reading. Peaks in the visualization may saturate. Use the raw endpoint.',
      sweeps:'A saved sweep stores trial, sweep {key, values, repeats, steps}, rows. Repeat seeds increment by one with unsigned wraparound. All settings in a repeat share the same seed. These are descriptive comparisons.'
    },
    trips:walkingGuide(),labs:groups,experiments,assets
  };
  writeFileSync(join(dist,'data/genesis.json'),JSON.stringify(packet,null,2)+'\n');
  writeFileSync(join(dist,'data/genesis/build.json'),JSON.stringify({revision:REVISION,fingerprint:packet.fingerprint})+'\n');
}

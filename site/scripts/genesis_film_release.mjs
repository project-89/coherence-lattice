// Make the small, accessible site edition from a finished Genesis trailer.
// No browser or build is required for this step. See docs/GENESIS_FILM.md.
import fs from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {parseArgs} from 'node:util';
import assert from 'node:assert/strict';
import {byId} from '../src/js/genesis/atlas.js';
import {tapeFor} from '../src/js/genesis/engine.js';

const site=fileURLToPath(new URL('../',import.meta.url));
const usage='node scripts/genesis_film_release.mjs MASTER.mp4 [--out DIRECTORY] [--replace]';
const {values,positionals}=parseArgs({allowPositionals:true,options:{
  out:{type:'string'},replace:{type:'boolean'},help:{type:'boolean',short:'h'}
}});
if(values.help){console.log(usage);process.exit(0);}
assert(positionals.length===1&&/\.mp4$/i.test(positionals[0]),usage);
const master=resolve(positionals[0]),out=resolve(values.out||join(site,'public/media/genesis'));
const files=['film.mp4','film.vtt','film.json'];
assert(!files.some(name=>join(out,name)===master),'Keep the master separate from the release.');
if(!values.replace)assert(!files.some(name=>fs.existsSync(join(out,name))),'Choose a fresh output directory or pass --replace.');

// Each transcript entry follows a real cut. The valve decision and
// the later reveal each get a separate caption at their actual tick.
const story=[
  ['origin',4,'One light',
    'A gold point circles a single clock. The height of the wave beside it follows the same turning hand.',
    ['Genesis. One light keeps time.','[Soft chimes over a low chord]']],
  ['origin',4,'Two clocks',
    'A blue clock joins the gold one. The hands turn at different rates and each pulls on the other.',
    ['Two can change each other.','Gold and blue hands turn.']],
  ['origin',4,'An ocean of clocks',
    'The same trial now holds a sea of moving lights. Each point rises and falls with the angle of a clock.',
    ['The first two are still here.','[Rising notes] Lights swell in waves.']],
  ['frontier',0,'An expanding boundary',
    'Gold marks the effect of a touch on a repeating grid. A widening square shows the area the model calculates separately.',
    ['How far can one touch travel?','Gold spreads on a teal grid.']],
  ['horizon',1,'A black hole',
    'Light paths bend around a nonspinning black hole in the Schwarzschild reference model. The glowing disk and stars are illustrative.',
    ['Light bends around a black hole.','[Deep chord] A bright disk arcs over it.']],
  ['collision',2,'Hydrogen exchange',
    'A deuterium atom approaches a hydrogen molecule and leaves with one of its atoms. Blue shells show interpolated electron density from calculated data.',
    ['Which atoms leave together?','Blue clouds meet and trade a partner.']],
  ['tidepool',0,'A swimmer’s wake',
    'Small model swimmers leave trails of light. Each senses the water through two feelers as it steers.',
    ['Can a wake steer a swimmer?','[Quick chimes] Fins dart through ripples.']],
  ['histories',1,'Two histories',
    'Two rings meet the same cue after different histories. The experiment swaps their learned links and the two readings switch sides.',
    ['One cue meets two histories.','The rings trade their links.']],
  ['origin',4,'A listening ring',
    'Back in the original ocean, a ring of clocks connects to the moving field. Bright spokes trace the pulls between them.',
    ['A ring listens to the ocean.','[Notes climb] Spokes pulse.']],
  ['origin',4,'The Estuary',
    'Sun and rain turn the hands of the ring in a watering task we add to the ocean. Water arcs right before gold reveals which flower needs it.',
    ['Which flower gets the water?','[Notes fall] Sun, then rain.'],
    ['Water arcs right.'],
    ['Gold marks the need.']],
  ['bells',0,'Phase bells',
    'A separate ring of green lights responds to fading signals from the phase bells. The film invites us to change one thing and run it again.',
    ['Genesis. Change one thing. Run it again.','[The last chimes fade]']]
];

function chapter(shot,index){
  const [scene,preset,title,description]=story[index],ins=byId.get(scene);
  const {row:{trial,view},from,to,firstFrame,frames,ticks}=shot;
  assert.equal(scene,trial.scene,'The film has a different shot order.');
  assert(ins.views.some(([id])=>id===view),'View unavailable.');
  const def=ins.presets[preset];
  const initial=tapeFor(ins,{initial:def.params}).initial;
  const query=new URLSearchParams({scene,preset,seed:trial.seed,tick:from,view});
  for(const c of ins.controls||[]){
    if(initial[c.id]===trial.initial[c.id])continue;
    query.set(c.id,trial.initial[c.id]);
    initial[c.id]=trial.initial[c.id];
  }
  // A URL can replay preset events and control changes, but cannot encode
  // an arbitrary notebook history in these short chapter links.
  assert.deepEqual(trial,tapeFor(ins,{seed:trial.seed,initial,events:def.events}));
  assert(ticks.length===frames&&ticks[0]===from&&ticks.at(-1)===to);
  return {start:firstFrame/30,end:(firstFrame+frames)/30,title,description,
    scene,view,from,to,firstFrame,frames,ticks,url:'/genesis/?'+query};
}
function captions(cues){
  const stamp=t=>new Date(Math.ceil(t*1000)).toISOString().slice(11,23);
  const lines=['WEBVTT',''];
  for(const [i,{start,end,view}] of cues.entries()){
    const parts=story[i].slice(4),shot=sheet.shots[i];
    const at=tick=>{
      const n=shot.ticks.findIndex(t=>t>=tick);
      assert(n>0,'Expected both garden events.');
      return (shot.firstFrame+n)/sheet.settings.fps;
    };
    const times=view==='estuary'?[start,at(776),at(792),end]:[start,end];
    const placement=view==='estuary'||shot.layout==='opening'
      ?' line:7% position:4% size:43% align:start':' line:7% align:center';
    parts.forEach((text,j)=>lines.push(
      stamp(times[j])+' --> '+stamp(times[j+1])+placement,...text,''));
  }
  return lines.join('\n');
}
const sha=path=>createHash('sha256').update(fs.readFileSync(path)).digest('hex');
const sheet=JSON.parse(fs.readFileSync(master.slice(0,-4)+'.cues.json','utf8'));
assert.equal(sheet.format,'genesis.film/1');
assert.equal(sheet.mode,'trailer');
assert.equal(sheet.shots.length,story.length);
assert.deepEqual(sheet.settings,{width:1920,height:1080,fps:30,clean:false,audio:'score + tones'});
assert.equal(sheet.videoSha256,sha(master),'Master differs from its cue sheet.');
const cues=sheet.shots.map(chapter);
assert.equal(cues.at(-1).end,39);

const scratch=join(site,'qa/artifacts/genesis-film');
fs.mkdirSync(scratch,{recursive:true});
const stage=fs.mkdtempSync(join(scratch,'release-'));
const mp4=join(stage,'film.mp4'),vtt=join(stage,'film.vtt');
const args=['-v','error','-n','-i',master,'-vf','scale=1280:720:flags=lanczos,setsar=1',
  '-c:v','libx264','-profile:v','high','-preset','slower','-threads','6','-b:v','1060k',
  '-pix_fmt','yuv420p','-g','90','-keyint_min','15','-force_key_frames',cues.map(c=>c.start).join(','),
  '-x264-params','aq-mode=3:aq-strength=0.84:deblock=-1,-1','-passlogfile',join(stage,'stats')];
for(const pass of [1,2]){
  console.log('Encoding 720p · pass',pass);
  const tail=pass===1?['-an','-f','null','-']:['-c:a','aac','-b:a','112k','-ar','48000',
    '-ac','2','-movflags','+faststart','-metadata','title=Genesis',mp4];
  execFileSync('ffmpeg',[...args,'-pass',String(pass),...tail],{stdio:['ignore','ignore','inherit']});
}
const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries',
  'stream=codec_name,pix_fmt,avg_frame_rate,width,height,duration,channels,nb_frames:packet=stream_index,pts_time,flags',
  '-of','json',mp4],{maxBuffer:4*1024**2}));
const [video,audio]=probe.streams;
assert(video.codec_name==='h264'&&video.width===1280&&video.height===720&&video.pix_fmt==='yuv420p'
  &&video.avg_frame_rate==='30/1'&&+video.nb_frames===sheet.frames&&+video.duration===sheet.seconds);
assert(audio.codec_name==='aac'&&audio.channels===2&&Math.abs(+audio.duration-sheet.seconds)<.03);
const keys=new Set(probe.packets.filter(p=>p.stream_index===0&&p.flags.includes('K')).map(p=>+p.pts_time));
assert(cues.every(c=>keys.has(c.start)),'Each scene needs a video keyframe.');
const bytes=fs.statSync(mp4).size;
assert(bytes<=6*1024**2,'The release exceeds the size budget.');
fs.writeFileSync(vtt,captions(cues));
const film={
  format:'genesis.release/1',title:'Genesis',
  summary:'Follow a clock into an ocean and a garden. Along the way, separate experiments bend light, exchange atoms and test the effect of a memory.',
  duration:sheet.seconds,src:'/media/genesis/film.mp4',captions:'/media/genesis/film.vtt',
  width:video.width,height:video.height,fps:sheet.settings.fps,bytes,sha256:sha(mp4),
  masterSha256:sheet.videoSha256,captionsSha256:sha(vtt),
  audio:'Original score for Project 89, synthesized in JavaScript. The laboratory instruments add sine tones driven by the trials.',
  reproduction:'From site/ run node scripts/genesis_film.mjs trailer then node scripts/genesis_film_release.mjs qa/artifacts/genesis-film/Genesis.mp4 --out qa/artifacts/genesis-film/web. See docs/GENESIS_FILM.md for inputs, camera moves and timing.',
  cues
};
fs.writeFileSync(join(stage,'film.json'),JSON.stringify(film,null,2)+'\n');
fs.mkdirSync(out,{recursive:true});
for(const file of files)fs.copyFileSync(join(stage,file),join(out,file),values.replace?0:fs.constants.COPYFILE_EXCL);
console.log('Verified',film.duration,'seconds ·',bytes,'bytes · SHA-256',film.sha256);

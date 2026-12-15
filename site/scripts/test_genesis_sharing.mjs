import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {byId} from '../src/js/genesis/atlas.js';
import {comparison} from '../src/js/genesis/pairs.js';
import {readLink,atFilmTime} from '../src/js/genesis/links.js';
import {walks,walkURL,makeRecipe} from '../src/js/genesis/walks.js';
import {schedule,unpackCard,publicTrial} from '../src/js/genesis/postcard.js';

const run=(...args)=>JSON.parse(execFileSync(process.execPath,['scripts/genesis_run.mjs',...args],{encoding:'utf8'}));
const sheet=JSON.parse(readFileSync('public/media/genesis/film.json'));
const hash=path=>createHash('sha256').update(readFileSync('public'+path)).digest('hex');

test('A cue leads to the same trial throughout each shot, including cuts and holds',()=>{
  assert.equal(hash(sheet.src),sheet.sha256);
  assert.equal(hash(sheet.captions),sheet.captionsSha256);
  let n=0;
  for(const shot of sheet.cues){
    const {row}=readLink(shot.url);
    assert.equal(row.trial.scene,shot.scene);
    assert.equal(row.view,shot.view);
    assert.equal(n,shot.firstFrame);
    assert.equal(n/sheet.fps,shot.start);
    assert.equal(shot.frames,shot.ticks.length);
    assert.equal(shot.ticks[0],shot.from);
    assert.equal(shot.ticks.at(-1),shot.to);
    for(const tick of shot.ticks){
      const link=atFilmTime(sheet,n++/sheet.fps);
      assert.equal(link.row.trial.cursor,tick);
      assert.equal(link.row.trial.scene,shot.scene);
      assert.equal(link.row.view,shot.view);
      assert.deepEqual(link.row.trial.initial,row.trial.initial);
      assert.deepEqual(link.row.trial.events,row.trial.events);
      assert.equal(link.pause,true);
    }
    assert.equal(n/sheet.fps,shot.end);
  }
  assert.equal(n/sheet.fps,sheet.duration);
  assert.equal(atFilmTime(sheet,sheet.duration).row.trial.cursor,sheet.cues.at(-1).to);
  assert.throws(()=>atFilmTime(sheet,-1));
});

test('An agent can take a reading inside the film without opening a browser',()=>{
  const world=run('frame','34.25');
  assert.equal(world.scene,'origin');
  assert.equal(world.trial.tick,790);
  assert.equal(world.trial.params.journey,true);
  assert.equal(world.trial.params.reply,true);
});

test('Field trips agree between web, file links and the experiment book',()=>{
  for(const path of walks)path.items.forEach((stop,index)=>{
    const url=walkURL({path,stop,index});
    for(const link of [url,'file:///Genesis.html#'+url.split('?')[1]]){
      const result=readLink(link);
      assert.equal(result.trip.index,index);
      assert.equal(result.trip.path.id,path.id);
      assert.deepEqual(result.row,makeRecipe(stop));
    }
  });
  assert.equal(readLink('?scene=reactions&path=R2').row.trial.initial.path,'R2');
  assert.equal(readLink('?scene=decoys&path=true').row.trial.initial.path,true);
  assert.equal(readLink('?scene=origin&preset=4&tick=0').pause,true);
  assert.equal(readLink('?scene=origin').pause,false);
  assert.throws(()=>readLink('?scene=origin&tick=-2'));
  assert.throws(()=>readLink('?scene=origin&preset=100'));
  assert.throws(()=>readLink('?scene=witness&erase=maybe'));
  assert.throws(()=>readLink('?scene=witness&view=unlisted'));
});

test('Replay fragments and prepared comparisons agree locally, even with a different host',()=>{
  const expected=comparison(byId.get('witness'),89,73);
  const addr='https://unreachable.invalid/genesis/?scene=witness&pair=1&tick=73';
  const fragment='#trial='+Buffer.from(JSON.stringify(expected)).toString('base64url');
  assert.deepEqual(readLink(addr).row,expected);
  assert.deepEqual(readLink(fragment).row,expected);
  const result=run('url',fragment);
  assert.deepEqual(result,run('url',addr));
  assert.deepEqual(result,run('pair','witness','--tick','73'));
  assert.ok(result.reference.readings.phase>.01);
  assert.equal(result.trial.readings.phase,0);
});

test('A postcard keeps the interval endpoints and excludes the notebook identity',()=>{
  assert.deepEqual(schedule(17,29,4),[17,21,25,29]);
  assert.deepEqual(schedule(17,19,100),[17,18,19]);
  assert.throws(()=>schedule(10,10,4));
  assert.throws(()=>schedule(0,20,121));
  assert.throws(()=>unpackCard(new Uint8Array(8)),/WebP/);
  assert.throws(()=>unpackCard(Buffer.from('RIFF0000WEBP')),/No replay/);
  const example=comparison(byId.get('witness'),89,73);
  const row=publicTrial({instrument:byId.get('witness'),record(){
    return {...example,title:'Private',parent:'Private',key:'Private',notes:'Private'};
  }});
  assert.ok(!JSON.stringify(row).includes('Private'));
  assert.deepEqual(row.trial,example.trial);
  assert.deepEqual(row.reference,example.reference);
});

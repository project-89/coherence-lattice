#!/usr/bin/env node
// Runs in an extracted Genesis kit, with just Node. No network or npm install.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {ready} from '../src/js/genesis/atlas.js';
import {Trial} from '../src/js/genesis/engine.js';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const read=file=>readFileSync(new URL('../'+file,import.meta.url));
for(const line of String(read('SHA256SUMS')).trim().split('\n')){
  const [hash,file]=line.split('  ');
  assert.equal(sha(read(file)),hash,file);
}
const pack=JSON.parse(read('public/data/genesis.json'));
assert.equal(sha(JSON.stringify(pack.assets)),pack.fingerprint);
for(const [url,digest] of Object.entries(pack.assets))
  assert.equal(sha(read((url.startsWith('/js/')?'src':'public')+url)),digest,url);
let checked=0;
for(const [id,entry] of Object.entries(pack.experiments)){
  const i=await ready(id);
  const t=new Trial(i,entry.start);
  t.advance();
  t.read();
  checked++;
}
const pair=async(id,cursor)=>{
  const i=await ready(id),arms=pack.experiments[id].comparison.start;
  return [arms.reference,arms.trial].map(x=>new Trial(i,x).seek(cursor).read());
};
const [a,b]=await pair('witness',73);
assert.ok(a.phase>.01&&b.phase===0);
const [c,d]=await pair('collision',600);
assert.equal(c.exchange,1);
assert.equal(d.exchange,0);
const [held,energy]=await pair('bond-clock',516);
assert.equal(held.misses,0);
assert.equal(held.checks,481);
assert.equal(energy.misses,481);
const [front,shut]=await pair('frontier',64);
assert.equal(front.misses,0);
assert.ok(shut.misses>0);
console.log('Genesis · '+pack.fingerprint);
console.log('Checked all listed files. Started '+checked+' instruments. Matched the memory, collision, force and folding controls.');

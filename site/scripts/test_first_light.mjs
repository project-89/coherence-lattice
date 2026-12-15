import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DT, TAU, exactResponse, ETA} from '../src/js/genesis/world/field.js';
import {blinkingLights, moves, north, period, pose, sites, stepPair, timing, traceTrial, waveTrain} from '../src/js/learn/first-light.js';
import {scenes, previewFrame} from '../src/js/learn/lanterns.js';

const read = file => readFileSync(new URL('../dist'+file.replace(/\/$/,'/index.html'),import.meta.url),'utf8');
const guide=JSON.parse(read('/data/curriculum.json'));
const chapters=guide.courses.find(c=>c.id==='first-light').lessons;
const near=(x,y,eps=1e-10)=>assert.ok(Math.abs(x-y)<eps,`${x} differs from ${y}`);

test('Before coupling, a common pace keeps a gap. After coupling both hands correct it.',()=>{
  const frames=blinkingLights();
  const gap=t=>frames[t].a-frames[t].b;
  for(let i=0;i<3*period;i++) {
    near(gap(i),TAU/3);
    assert.equal(frames[i].k,0);
  }
  for (const {start,end} of scenes[1].slice(2)) {
    assert.ok(gap(start)>2);
    for (let t=start;t<end;t++) {
      const p=frames[t], q=frames[t+1];
      assert.ok(gap(t+1)<gap(t) && gap(t+1)>=0);
      near((q.a-p.a)+(q.b-p.b),2*TAU/period);
      assert.ok(p.k>0 && p.k<=4);
      near(q.k,p.k+DT*ETA*(exactResponse(p.k)*Math.cos(gap(t))-p.k/4),1e-9);
    }
    assert.ok(gap(end)<.001);
  }
  const {a,b}=stepPair({a:0,b:TAU/3,k:.65},0);
  assert.ok(a>0 && b<TAU/3);
});

test('One marked point gives away a tip and spin, while the two flat codes collide',()=>{
  const end=(reversed,flat)=>pose(north,moves(reversed,flat),2);
  const same=(a,b)=>a.forEach((v,i)=>near(v,b[i]));
  same(end(false,false),[1,0,0]);
  same(end(true,false),[0,0,-1]);
  same(end(false,true),[Math.SQRT1_2,-Math.SQRT1_2,0]);
  same(end(true,true),end(false,true));
  for (const flat of [false,true]) for (const reversed of [false,true]) {
    for (let i=0;i<=20;i++) near(Math.hypot(...pose(north,moves(reversed,flat),i/10)),1);
  }
});

test('A pulse passes the fixed light. The delayed region changes time of arrival for the same drive.',()=>{
  const base=waveTrain().frames;
  const arrival=(frames,i)=>frames.findIndex(row=>row[i]>.16);
  assert.ok(arrival(base,8)>0 && arrival(base,8)<arrival(base,sites-1));
  const last=scenes[4][0].end;
  assert.ok(arrival(base,sites-1)<last && base[last][8]<.16);
  for (const site of [4,8,11]) {
    const {frames,inertia,bonds}=waveTrain(site);
    assert.equal(inertia.filter(x=>x===4).length,4);
    assert.ok(bonds.every(k=>k!==1 && k>0 && k<=4));
    frames.forEach((row,i)=>{
      assert.equal(row[0],base[i][0]);
      assert.ok(row.every(Number.isFinite));
    });
    assert.ok(Math.abs(arrival(frames,site-1)-arrival(base,site-1))<=3);
    assert.ok(arrival(frames,site+3)>arrival(base,site+3)+45);
    assert.ok(arrival(frames,sites-1)>last);
  }
});

test('Match hands and wait. The first response reads the old link. The longer response follows a swap and vanishes as a contrast on matching.',()=>{
  const {match,probe,end}=timing;
  const live=traceTrial(), swapped=traceTrial('swap'), matched=traceTrial('match');
  for(const comparison of [swapped,matched]) {
    assert.deepEqual(comparison.slice(0,probe),live.slice(0,probe));
  }
  assert.equal(live[0][0].k,live[0][1].k);
  assert.ok(live[match][0].k>live[0][0].k && live[match][1].k<live[0][1].k);
  const delta=(t,key)=>live[t][0][key]-live[t][1][key];
  for(let t=match;t<probe;t++) {
    const [a,b]=live[t];
    assert.equal(a.a,a.b);
    assert.equal(a.a,b.a);
    assert.equal(a.a,b.b);
    assert.ok(0<b.k && b.k<a.k && a.k<4);
    assert.notEqual(live[t+1][0].k,a.k);
  }
  near(delta(probe+1,'b'),DT*delta(probe,'k'));
  assert.equal(Math.round(delta(probe+1,'b')*3600/TAU),21);
  assert.deepEqual(live[end].map(row=>Math.round(row.b*360/TAU)),[39,17]);
  for(let t=probe;t<=end;t++) {
    assert.deepEqual(swapped[t],live[t].slice().reverse());
    assert.deepEqual(matched[t][0],matched[t][1]);
  }
  const afterLongerWait=traceTrial('wait');
  assert.deepEqual(afterLongerWait.slice(0,probe),live.slice(0,probe));
  const later=afterLongerWait[end].map(row=>row.b*360/TAU);
  assert.ok(later[0]>later[1] && later[0]-later[1]<.02);
  assert.deepEqual(later.map(Math.round),[45,45]);
  assert.deepEqual(traceTrial('keep',0), live.map(row=>row.slice().reverse()));
  const untouched=traceTrial('keep',-1);
  for(const [a,b] of untouched) assert.deepEqual(a,b);
});

const heading=html=>html.replace(/<[^>]*>/g,'').trim();
const urlOf=(href,from)=>new URL(href,'https://study.example'+from);
function sidebar(html,url) {
  const map=html.split('<div class="learn-index">')[1]?.split('</nav>')[0].split('<div class="study-map-panel">')[0];
  assert.ok(map,`Missing Learn navigation on ${url}`);
  return [...map.matchAll(/<a ([^>]*?)href="([^"]+)">[\s\S]*?<span class="nav-title">([^<]*)<\/span><\/a>/g)]
    .map(([,attr,href,label])=>({
      path:urlOf(href,url).pathname,label,here:attr.includes('aria-current="page"'),
      shared:attr.includes('data-course-page='),search:urlOf(href,url).search
    }));
}
test('Every Learn destination and every course chapter carry the same map, including the chapters shared with Research or Proofs',()=>{
  const home=sidebar(read('/learn/'),'/learn/');
  const flat=menu=>menu.map(({path,label})=>[path,label]);
  const routes=new Set(home.map(row=>row.path));
  assert.equal(routes.size,home.length);
  for(const url of Object.keys(guide.lessons)) assert.ok(routes.has(url),url);
  for(const {path,shared,search} of home) {
    assert.equal(search,shared?'?guide=learn':'',path);
    const html=read(path);
    // Immersive laboratories have their own full-screen workspaces.
    if(path==='/genesis/') continue;
    const menu=sidebar(html,path);
    assert.deepEqual(flat(menu),flat(home),path);
    assert.deepEqual(menu.filter(row=>row.here).map(row=>row.path),[path]);
    assert.equal(html.includes('class="study-map-switch"'),shared,path);
    assert.ok(!html.includes('Full course 1 of '),path);
  }
});

test('Landing page, trail, navigation, page titles, adjacent questions, prerequisites and tutor guides agree',()=>{
  assert.equal(chapters.length,scenes.length-1);
  const hub=read('/learn/'), menu=sidebar(hub,'/learn/');
  for (const [i,{url,subject}] of chapters.entries()) {
    const num=String(i+1).padStart(2,'0'), html=read(url);
    const metadata=JSON.parse(read(guide.lessons[url].file));
    assert.equal(metadata.question,subject);
    assert.equal(metadata.title,subject);
    assert.equal(metadata.walkthrough.length,scenes[i+1].length);
    assert.equal(metadata.walkthrough[0].action,null);
    for (const step of metadata.walkthrough) {
      assert.ok(step.title && step.notice);
      assert.doesNotMatch(step.notice,/<[^>]+>/);
    }
    for (const feed of ['/llms.txt','/llms-full.txt']) {
      assert.ok(read(feed).includes(subject),feed+' must include '+subject);
    }
    assert.deepEqual(metadata.prerequisites.map(p=>p.href),i ? [chapters[i-1].url] : []);
    assert.equal(menu[i+1].path,url);
    assert.equal(menu[i+1].label,subject);
    assert.equal(heading(html.match(/<h1>(.*?)<\/h1>/s)[1]),subject);
    for (const origin of [hub,read('/')]) {
      const card=origin.split('data-journey-lesson="learn-'+num+'"')[1].split('</a>')[0];
      assert.equal(heading(card.match(/<h3>(.*?)<\/h3>/s)[1]),subject);
      assert.ok(card.includes(`data-story-preview="${num}"`));
    }
    for(const [rel,index] of [['prev',i-1],['next',i+1]]) {
      if (!chapters[index]) continue;
      const link=html.match(new RegExp('<a class="'+rel+'" href="([^"]+)">([^<]+)</a>'));
      assert.equal(urlOf(link[1],url).pathname,chapters[index].url);
      assert.equal(link[2],chapters[index].subject);
    }
    assert.equal(html.match(/<li data-title=/g).length,scenes[i+1].length);
    const [stage,t]=previewFrame[i+1], clip=scenes[i+1][stage];
    assert.ok(t>=clip.start && t<=clip.end);
    assert.ok(!html.includes('intelligence flux'));
  }
});

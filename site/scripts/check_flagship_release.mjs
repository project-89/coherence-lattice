// Exercise discovery as an anonymous HTTP reader, with no DOM or local paper lookup.
// Default to the local static build. Pass --public only after release.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { startServer } from '../qa/lib/server.mjs';

const live = process.argv.includes('--public');
const server = live ? null : await startServer(fileURLToPath(new URL('../dist/',import.meta.url)));
const origin = live ? new URL(process.env.SITE_URL || 'https://coherence.greenloom.org').origin : server.baseUrl;
let checks = 0;
async function get(route, type, digest) {
  const url = new URL(route,origin);
  assert.equal(url.origin, origin);
  const res = await fetch(url, {signal:AbortSignal.timeout(30000)});
  assert.equal(res.status,200,route+' returned '+res.status);
  assert.equal(new URL(res.url).origin,origin);
  const content = res.headers.get('content-type') || '';
  if(type) assert.ok(content.startsWith(type),route+' served '+content);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (digest) assert.equal(createHash('sha256').update(bytes).digest('hex'),digest,route);
  checks++;
  if(type==='application/json') return JSON.parse(bytes);
  if(type?.startsWith('text')) return bytes.toString();
  return bytes;
}
try {
  const home = await get('/','text/html');
  const links = [...home.matchAll(/<link\b[^>]*href="([^"]+)"/g)].map(m=>new URL(m[1],origin).pathname);
  const entry = links.find(s=>s.endsWith('/.well-known/agent.json'));
  assert.ok(entry,'Homepage does not advertise its agent manifest');
  const manifest = await get(entry,'application/json');
  const guideRoute = manifest.endpoints.platonic_manifold_json;
  assert.ok(links.includes(guideRoute) && (await get('/llms.txt','text/plain')).includes(guideRoute));
  const {links:nav,evidence,geometry,insertion,steering,visuals,version,title} = await get(guideRoute,'application/json');
  for (const route of [nav.essay,nav.scaling,nav.word_clocks,nav.phase_lesson,nav.sphere_lesson,nav.paper,nav.verification_prompt,nav.introduction,nav.contribute,nav.research]) {
    const html = await get(route,'text/html');
    const hash = new URL(route,origin).hash;
    if(hash)assert.ok(html.includes('id="'+hash.slice(1)+'"'),route);
    if(route===nav.essay||route===nav.paper){
      const card = html.match(/property="og:image" content="([^"]+)"/)?.[1];
      assert.ok(card?.endsWith('/press/platonic-manifold/cover.png'),route);
      await get(live?card:new URL(card).pathname,'image/png');
    }
  }
  assert.equal(nav.research_programme,manifest.endpoints.platonic_manifold_research);
  assert.equal(nav.research_guide,manifest.endpoints.platonic_manifold_research_json);
  const research = await get(nav.research_guide,'application/json');
  assert.equal(research.url,nav.research_programme);
  assert.equal(research.links.guide,guideRoute);
  const programme = await get(research.url,'text/html');
  assert.ok(research.investigations.length && programme.includes('datetime="'+research.edition+'"'));
  for (const study of research.investigations) {
    assert.ok(programme.includes('id="'+study.id+'"'),study.url);
  }
  const pdf=await get(nav.pdf,'application/pdf',evidence.pdf_sha256);
  for (const route of [nav.study,nav.source_license,nav.exporter,nav.notebook]) {
    const file=await get(route);
    assert.ok(file.length>1000 && !/<!doctype html/i.test(file.subarray(0,100).toString()),route);
    if(route===nav.notebook)assert.equal(file.subarray(0,2).toString(),'PK');
  }
  assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
  const scale = await get(geometry.data,'application/json',geometry.sha256);
  const timing = await get(insertion.data,'application/json',insertion.sha256);
  const actual = scale.by_scale['300M'].cc_dirjw_zero_svd['512'].gpt2_wte;
  for (const rank of ['top1','top10']) assert.equal(actual[rank],geometry.gpt2_wte[rank]);
  assert.equal(timing.regime_a_inductive_cc.settle_ms_per_sentence,insertion.batch_mean_ms);
  const {pooled,meta} = await get(evidence.data,'application/json',evidence.sha256);
  const arm = steering.first_comparison;
  assert.equal(arm.target,pooled[arm.key].mean_acc);
  assert.equal(arm.wrong_name,pooled[arm.key].mean_null_b);
  assert.equal(steering.interventions_per_arm,meta.n_fresh_pairs*meta.recipients.length);
  for (const {asset,data,sha256} of visuals) {
    const bytes=await get(asset,asset.endsWith('.mp4')?'video/mp4':'image/png');
    if(asset.endsWith('.mp4'))assert.equal(bytes.subarray(4,8).toString(),'ftyp');
    if(data) await get(data,'application/json',sha256);
  }
  const catalogue=await get(nav.catalogue,'application/json');
  assert.ok(catalogue.papers.some(p=>p.title===title && p.version===version && p.pdf_url===nav.pdf));
  assert.deepEqual(research.library.map(p=>p.slug).sort(),
    catalogue.papers.filter(p=>p.repo===research.repository).map(p=>p.slug).sort());
  console.log(origin,title,version,checks+' GETs passed.');
  console.log(geometry.tier,'GPT-2 top 1, top 10 (%)',actual.top1,actual.top10);
  console.log(insertion.tier,'Batch insertion mean (ms)',insertion.batch_mean_ms);
  console.log(steering.tier,arm.key,arm.target,'vs',arm.wrong_name,'on',steering.interventions_per_arm,'swaps per condition');
  console.log('Site content only. Check the external code links separately while signed out.');
}finally{
  await server?.close();
}

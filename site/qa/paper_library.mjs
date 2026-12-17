// Exercise each generated entry, with a phone-width layout and no
// clipboard permission. These are reading checks. No reproducer is run.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {launchBrowser} from './lib/browser.mjs';
import {startServer} from './lib/server.mjs';

const dist=new URL('../dist/',import.meta.url);
const {papers}=JSON.parse(readFileSync(new URL('data/papers_catalog.json',dist)));
const server=await startServer(fileURLToPath(dist));
const issues=[];
let browser, copies=0, prompts=0, equations=0;
try {
  ({browser}=await launchBrowser());
  const page=await browser.newPage();
  page.setDefaultTimeout(10000);
  await page.setViewport({width:375,height:800});
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  await page.evaluateOnNewDocument(()=>{
    Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true});
  });
  page.on('pageerror',err=>issues.push(err.message));
  page.on('response',res=>{if (res.status()>=400) issues.push(res.status()+' '+res.url());});
  page.on('request',req=>{
    if(/^https?:/.test(req.url()) && new URL(req.url()).origin!==new URL(server.baseUrl).origin) issues.push(req.url());
  });
  async function visit(url) {
    const reply=await page.goto(server.baseUrl+url);
    assert.equal(reply.status(),200,url);
    await page.evaluate(()=>document.fonts.ready);
    const result=await page.evaluate(()=>{
      const article=document.querySelector('.paper-reader') || document.querySelector('main');
      for (const d of article.querySelectorAll('details')) d.open=true;
      return {
        overflow:document.documentElement.scrollWidth-innerWidth,
        errors:article.querySelectorAll('.katex-error').length,
        source:article.querySelector('a[download]')?.pathname,
        links:[...article.querySelectorAll('a[href^="#section-"]')].filter(a=>!document.getElementById(a.hash.slice(1))).length,
      };
    });
    if(result.overflow>1||result.errors||result.links) issues.push([url,result]);
    const count=await page.evaluate(()=>{
      const controls=[...document.querySelectorAll('main .math-block .eq-symbol[data-symbol]')];
      if(controls.length) {
        const el=controls[0];
        el.click();
        if(!el.closest('.math-block').querySelector('.eq-detail.visible')?.textContent.trim()) return -1;
      }
      return controls.length;
    });
    if(count<0) issues.push(url+' lacks an explanation for the first operator');
    if(count>0) equations++;
    return result;
  }
  for(const p of papers) {
    const url='/papers/'+p.slug+'/';
    await visit(url);
    const briefs=await page.evaluate(()=>{
      const section=document.querySelector('#participate');
      for(const btn of section.querySelectorAll('[data-brief]')) btn.click();
      return [...section.querySelectorAll('textarea')].map(box=>box.value);
    });
    assert.equal(briefs.length,4,url+' should offer four agent briefs');
    for (const brief of briefs) {
      assert.ok(brief.includes(p.revision) && brief.includes(server.baseUrl+p.reading.source)
        && brief.includes(server.baseUrl+p.reading.record),url+' incorrect prompt');
      prompts++;
    }
    assert.ok(await page.$eval('.edition-panel', (panel,destination)=>
      [...panel.querySelectorAll('a')].some(a=>a.pathname===destination),p.reading.read),url+' missing reading copy');
    if (p.reading.reader) {
      const result=await visit(p.reading.reader);
      assert.equal(result.source,p.reading.source,p.slug+' source download');
      copies++;
    }
  }
  assert.deepEqual(issues,[]);
  assert(equations>0,'No interactive equations found');
  console.log('Pass · '+papers.length+' entries, '+copies+' manuscript readers, '+prompts+' local prompts, '+equations+' pages with clickable math');
} finally {
  if(browser)await browser.close();
  await server.close();
}

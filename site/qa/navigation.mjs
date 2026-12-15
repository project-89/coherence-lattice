// Use actual link activations across essays, the pinned sidebar and both
// canvas shells. A destination check alone cannot see a vanished control.
import assert from 'node:assert/strict';
import path from 'node:path';
import {startServer} from './lib/server.mjs';
import {launchBrowser} from './lib/browser.mjs';

const server=await startServer(path.resolve('dist'));
const {browser}=await launchBrowser();
const errors=[];
try {
  const p=await browser.newPage();
  p.setDefaultTimeout(10000);
  await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  const size=(width,height)=>p.setViewport({width,height});
  const toggle='.sidebar-toggle';
  const expanded=()=>p.$eval(toggle,b=>b.getAttribute('aria-expanded')==='true');
  const wait=async()=>{
    await p.waitForSelector(toggle,{visible:true});
    await p.evaluate(()=>document.fonts.ready);
    if(await p.$('.skybar'))await p.waitForSelector('#primary canvas');
    const okay=await p.evaluate(()=>{
      const nodes=[...document.querySelectorAll('.topbar > *, .skybar > *, .site-corner, .sidebar-toggle')];
      return document.documentElement.scrollWidth<=innerWidth+1 && nodes.every(node=>{
        const r=node.getBoundingClientRect();
        return !r.width || (r.left>=-1 && r.right<=innerWidth+1);
      });
    });
    assert.ok(okay,'Header overflow at '+p.url()+' width '+p.viewport().width);
    assert.deepEqual(errors,[]);
  };
  const visit=async url=>{await p.goto(server.baseUrl+url);await wait();};
  const follow=async selector=>{
    const dest=await p.$eval(selector,a=>a.pathname);
    await Promise.all([p.waitForNavigation({waitUntil:'load'}),p.click(selector)]);
    await wait();
    assert.equal(new URL(p.url()).pathname,dest);
  };
  const show=async()=>{
    if(!await expanded())await p.click(toggle);
    await p.waitForFunction(()=>{
      const r=document.querySelector('#site-sidebar').getBoundingClientRect();
      return r.width>0&&r.left>=-1&&r.right<=innerWidth+1;
    });
    assert.ok(await expanded());
  };
  const close=async()=>{
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>document.querySelector('.sidebar-toggle').getAttribute('aria-expanded')==='false');
    assert.equal(await p.$eval(toggle,b=>b===document.activeElement),true);
  };
  const project=route=>'#site-sidebar .sidebar-tree a[href$="/'+route+'"]';
  await size(1440,882);await visit('/mission/');
  assert.equal(await p.$eval('.topbar-nav a[href$="/ecosystem/"]',a=>a.textContent),'Projects');
  const chain=['manifesto/','vision/','ecosystem/','genesis/','genesis/film/','genesis/vision/',
    'demos/','glossary.html','contribute/','agents/','mission/'];
  for(const dest of chain){
    await show();
    await follow(project(dest));
    const workspace=dest==='genesis/'||dest==='genesis/film/';
    assert.equal(await expanded(),!workspace,dest);
    if(workspace) {await show();await close();await show();}
    assert.equal(await p.$eval('#site-sidebar .sidebar-tree [aria-current=page]',a=>a.pathname),'/'+dest);
  }
  await p.click(toggle);assert.equal(await expanded(),false);
  await p.reload();await wait();assert.equal(await expanded(),false);
  await p.click(toggle);await follow(project('vision/'));
  assert.equal(await expanded(),true);

  // A wide lesson uses a drawer on desktop without rewriting the sticky preference.
  await visit('/learn/');assert.equal(await expanded(),false);await show();await close();
  await visit('/mission/');assert.equal(await expanded(),true);
  await size(390,844);await show();await size(1160,760);
  await p.waitForFunction(()=>document.querySelector('.sidebar-backdrop').hidden);
  assert.ok(await expanded());assert.equal(await p.$eval('.main-wrap',m=>m.inert),false);
  await size(390,844);await show();await close();await show();
  await follow(project('manifesto/'));assert.equal(await expanded(),false);await show();
  await follow(project('genesis/'));await show();await follow(project('genesis/film/'));
  await show();await follow(project('mission/'));await show();await close();
  for(const [w,h] of [[320,640],[375,780],[667,375],[1024,768],[1080,810],[1280,760]]){
    await size(w,h);
    for(const dest of ['/','/mission/','/genesis/','/genesis/film/']){
      await visit(dest);await show();
      if(!await p.$('.app-shell:not(.no-sidebar)')||w<1024)await close();
    }
  }
  console.log('Project navigation · all '+chain.length+' destinations, keyboard, saved desktop preference, breakpoints and phone layouts passed.');
}finally{
  await browser.close();
  await server.close();
}

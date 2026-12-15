// Optional render check. Uses the existing QA Chrome and in-memory files only.
// Run node site/scripts/genesis_mind_qa.mjs [instrument] [view] [width] [height]
// Add --print to send a data URL for each rendered canvas to stdout.
import {readFileSync,readdirSync} from 'node:fs';
import {launchBrowser} from '../qa/lib/browser.mjs';
import assert from 'node:assert/strict';

const [id='all',view='all',width,height] = process.argv.slice(2).filter(x=>!x.startsWith('--'));
const dir=new URL('../src/js/genesis/mind/',import.meta.url);
const files=Object.fromEntries(readdirSync(dir).filter(n=>n.endsWith('.js')).map(n=>[n,readFileSync(new URL(n,dir),'utf8')]));
const aggregate=new URL('../public/data/genesis/mind.json',import.meta.url);
const data=files['return.js']?JSON.parse(readFileSync(aggregate,'utf8')):null;
const {browser}=await launchBrowser();
const errors=[];
try {
  const page=await browser.newPage();
  page.on('pageerror',err=>errors.push(err.message));
  page.on('request',req=>{if(!req.url().startsWith('blob:')) errors.push('Unexpected request');});
  const names=await page.evaluate(async({files,data,id})=>{
    const urls={};
    const url=n=>urls[n] ||= URL.createObjectURL(new Blob([files[n].replace(/from '\.\/([\w-]+\.js)'/g,(_,f)=>"from '"+url(f)+"'")],{type:'text/javascript'}));
    const instruments=files['index.js']?(await import(url('index.js'))).default:[(await import(url(id+'.js'))).default];
    window.lab={};
    const out=[];
    for(const model of instruments.filter(m=>id==='all'||m.id===id)){
      if(model.prepare)await model.prepare(data);
      window.lab[model.id]=model;
      for(const [v] of model.views)out.push([model.id,v]);
    }
    return out;
  },{files,data,id});
  const sizes=width&&height?[[+width,+height,1]]:[[320,240,2],[375,470,1.5],[950,490,1],[1700,910,1],[1450,255,1]];
  const selected=names.filter(([,v])=>view==='all'||view===v);
  assert(selected.length);
  for(const [name,v] of selected)for(const [w,h,dpr] of sizes){
    const result=await page.evaluate(({name,v,w,h,dpr,send})=>{
      const m=window.lab[name],canvas=document.createElement('canvas'),renderer=m.renderer(canvas);
      const p=Object.fromEntries(m.controls.map(c=>[c.id,c.value])),s=m.init(p,89);
      const paint=(tick,yaw=0)=>{
        const before=JSON.stringify(s);
        renderer.draw(s,p,{view:v,tick,width:w,height:h,dpr,playing:true,reduce:false,now:tick*30,zoom:1,yaw,pitch:0});
        if(JSON.stringify(s)!==before)throw Error('Renderer changed the model');
      };
      paint(0);
      const fresh=send&&canvas.toDataURL('image/jpeg',.93);
      for(let i=1;i<=Math.min(m.end??36,36);i++){
        m.step(s,p);
        if(name==='organism'&&i===2)m.event(s,p,{id:'left'});
        if(name==='organism'&&i===18)m.event(s,p,{id:'probe'});
      }
      paint(36,.4);
      const acted=send&&canvas.toDataURL('image/jpeg',.93);
      const c=canvas.getContext('2d'), sample=c.getImageData(0,0,canvas.width,canvas.height).data;
      let bright=0;
      for(let i=0;i<sample.length;i+=36)if(sample[i]+sample[i+1]+sample[i+2]>275)bright++;
      if(name==='bells'&&v==='field'){
        for(let i=0;i<4;i++)m.event(s,p,{id:'long'});
        paint(36);
      }
      renderer.destroy?.();
      return {bright,fresh,acted};
    },{name,v,w,h,dpr,send:process.argv.includes('--print')});
    assert(result.bright>10,name+' '+v+' empty frame');
    if(result.fresh)console.log(result.fresh+'\n'+result.acted);
    else console.log(name,v,w,h,dpr,result.bright);
  }
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }

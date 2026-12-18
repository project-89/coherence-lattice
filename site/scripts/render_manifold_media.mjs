// Run from site/ after npm run build and npm ci --prefix qa.
// Offline export with the same local fonts, illustration and data as the essay.
import fs from 'node:fs';
import path from 'node:path';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { launchBrowser } from '../qa/lib/browser.mjs';

const dir = process.argv.find(x => x.startsWith('--out='))?.slice(6) || 'public/press/platonic-manifold';
const doc = 'src/labs/the-platonic-manifold';
const json = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const data = json(doc + '/data/manifold_demo_data.json');
const test = json('public/data/platonic-manifold-steering.json').pooled.CTRL_SubjOnly_300M_D256;
const shuffle = json('public/data/platonic-manifold-shuffle.json').arms;
const scaling = json('public/data/platonic-manifold-oscillators.json');
const runs = scaling.meta.scale_labels.flatMap(key => {
  const {tokens,cc_dirjw_zero_svd} = scaling.by_scale[key];
  return Object.entries(cc_dirjw_zero_svd).map(([d,rec]) =>
    ({width:Number(d), millions:tokens/1e6, score:rec.gpt2_wte.top1}));
});
const scores = ['intact','within_doc_scramble','global_scramble'].map(k=>shuffle[k].spectral['768'].gpt2_wte);
if (scores.some(x=>x.n_test!==2000)) throw Error('Review 80×25 count grid');
if (!data.points_meta.texts[0].includes('dips in starlight') ||
    !data.points_meta.texts[36].includes('dips in brightness')) throw Error('Check highlighted sentences');
fs.mkdirSync(dir,{recursive:true});
const font = (name,file) => `@font-face{font-family:"${name}";font-weight:200 800;src:url(data:font/woff2;base64,${fs.readFileSync('dist/vendor/fonts/'+file+'.woff2').toString('base64')})}`;
const {browser} = await launchBrowser();
try {
  const page = await browser.newPage();
  await page.setContent(`<style>${font('Newsreader Variable','newsreader-latin-opsz-normal')}${font('Inter','inter-latin-wght-normal')}</style><canvas></canvas>`);
  await page.addScriptTag({path:doc+'/cue.js'});
  await page.addScriptTag({path:doc+'/formation.js'});
  await page.evaluate(async ({hero,points_meta,test,scores,runs})=>{
    const {scene,night,stage,steps,label,line,glow,dot,serif,sans,warm,mint,quiet,ink,ease} = window.ManifoldArt;
    for (const family of [sans,serif]) await document.fonts.load('460 48px '+family);
    const canvas = document.querySelector('canvas');
    const c = canvas.getContext('2d', {alpha:false});
    const text = (s,y,px,col=ink,face=serif) => label(c,s,540,y,px,col,445,face);
    const row = (s,x,y,px,col=ink,align='left') => label(c,s,x,y,px,col,490,sans,align);
    const brand = 'COHERENCE LATTICE';
    const strap = s=>{
      row(brand,64,70,25,mint);
      row(s,1016,70,25,quiet,'right');
      line(c,[[64,113],[1016,113]],'#395160',1.5);
    };

    const black='#11292c', teal='#06746f', grey='#526169';
    function atlas(t,centre,y,scale) {
      c.save();
      c.translate(centre-360*scale,y);c.scale(scale,scale);
      window.ManifoldFormation.draw(c,{hero,points_meta},t);
      c.restore();
    }
    function cover(){
      label(c,'What does Plato’s Key open?',600,73,39,grey,445,serif);
      label(c,'The Platonic Manifold',600,157,83,black,480,serif);
      atlas(10.65,600,201,1.115);
      row('Coupled oscillators',395,586,30,teal,'center');
      row('Trained model',805,586,30,black,'center');
    }
    function growth() {
      row('THE PLATONIC MANIFOLD',64,59,25,teal);
      row('COHERENCE LATTICE',1016,59,25,grey,'right');
      line(c,[[64,101],[1016,101]],'#d9e2e1',2);
      text('Can oscillators find GPT-2’s map?',178,62,black);
      row('Correct first choices on the same 2,000 test tokens',540,240,33,grey,'center');
      for(const [i,axis,title,fixed,colour] of [
        [0,'millions','More text','256 dimensions',teal],
        [1,'width','More dimensions','300 million tokens','#425ab1']
      ]){
        const slice=runs.filter(r=>i?r.millions===300:r.width===256);
        const min=Math.log(slice[0][axis]), span=Math.log(slice.at(-1)[axis])-min;
        const base=566+i*355;
        label(c,title,64,base-234,45,black,500,serif,'left');
        row(fixed,1016,base-234,29,grey,'right');
        for(const tick of [0,50,100]){
          const y=base-1.63*tick;
          row(tick+'%',140,y,24,grey,'right');
          line(c,[[158,y],[985,y]],'#d8e3e2',2);
        }
        const points=slice.map(r=>[158+827*(Math.log(r[axis])-min)/span,base-1.63*r.score]);
        line(c,points,colour,6);
        points.forEach(([x,y],j)=>{
          dot(c,x,y,10,colour);
          dot(c,x,y,4.6,'white');
          row(slice[j][axis]+(i?'':'M'),x,base+36,26,grey,'center');
          if(j===0||j===points.length-1) {
            const offset = j===0?49:37;
            c.fillStyle='white';
            c.fillRect(j===0?x-5:x-117,y-offset-17,151,34);
            label(c,slice[j].score+'%',j===0?x-3:x+30,y-offset,34,colour,620,sans,j===0?'left':'right');
          }
        });
      }
      row('Coherence Capital  ·  8,000 pairs for alignment  ·  Logarithmic x-axes',540,1034,25,grey,'center');
    }
    function manifold(t) {
      text('What does Plato’s Key open?',81,47,grey);
      text('The Platonic Manifold',173,89,black);
      const m=window.ManifoldFormation.mergeOf(t);
      if (m<0.95) {
        c.save(); c.globalAlpha=1-m;
        for(const [x,name] of [[286,'Coupled oscillators'],[794,'Trained model']])
          row(name,x,285,37,black,'center');
        c.restore();
      }
      if (m>0.05) {
        c.save(); c.globalAlpha=m;
        dot(c,292,285,8,black); row('Coupled oscillators',312,285,33,black,'left');
        c.beginPath(); c.arc(656,285,9,0,2*Math.PI); c.strokeStyle=black; c.lineWidth=2.6; c.stroke();
        row('Trained model',678,285,33,black,'left');
        c.restore();
      }
      atlas(t,540,315,1.37);
      for(const [id,x,name] of [[0,234,'Astronomy'],[1,538,'Cells'],[7,730,'Code']]){
        dot(c,x,798,11,window.ManifoldFormation.colours[id]);
        row(name,x+24,798,32,grey);
      }
      const selected=t<2.2?0:t<8.0?1:t<10.7?2:t<13.5?3:4;
      const [title,sub]=[
        ['400 sentences. Two maps.', 'On the left, each dot starts at random.'],
        ['Physics settles the map.', 'Shared words pull sentences into neighbourhoods.'],
        ['One rigid rotation lines them up.', 'Zero neural nets · Zero training · CPU only'],
        ['Slide them together — they overlap.', 'Solid dots = coupled oscillators · Open rings = OpenAI'],
        ['117 of 120 matched in the top ten.', '128 dimensions   /   280 pairs used for alignment']
      ][selected];
      text(title,917,59,teal);
      text(sub,989,34,grey,sans);
    }

    function swap(t){
      strap('THE PLATONIC MANIFOLD');
      if(t<10){
        c.save(); c.translate(0,133);c.scale(1.08,1.08);scene(c,t);c.restore();
        text(t<2.1?'Can a word map change the answer?':steps[stage(t)],955,53,warm);
        return;
      }
      text('How often did the answer',238,72);
      text('switch to the target?',316,72,warm);
      text('A map built from word counts. Only a name for the cue.',407,32,quiet,sans);
      for(const [index,[name,val,col]] of [
        ['Target name',test.mean_acc,warm],['Wrong name',test.mean_null_b,mint]
      ].entries()){
        const y=525+index*160;
        row(name,85,y,45,ink);
        row((val*100).toFixed(1)+'%',995,y,57,col,'right');
        c.fillStyle='#213b49';c.fillRect(85,y+46,910,32);
        c.fillStyle=col;c.fillRect(85,y+46,910*val,32);
      }
      const {n_pairs,n_recipients} = test.vs_null_b_boot;
      text(n_pairs+' known pairs × '+n_recipients+' language models',865,45);
      text('Weights fixed. Both facts already known.',927,33,quiet,sans);
      text('PRELIMINARY    /    TABLE 7    /    256 DIMENSIONS',1005,25,mint,sans);
    }

    // A fixed orthonormal camera chosen from the first two highlighted points.
    // Time is stretched for the early steps. No force or attraction is added.
    const unit = a=>a.map(v=>v/Math.hypot(...a));
    const inner = (a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
    const a=hero.frames[0].pts[0], b=hero.frames[0].pts[36];
    const X=unit(b.map((v,i)=>v-a[i]));
    const Y=unit([a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]);
    const Z=unit(a.map((v,i)=>v-inner(a,X)*X[i]));
    function sentences(t){
      strap('SIMULATION REPLAY    /    3D VIEW');
      text('400 sentences. Watch two.',213,73);
      const last=hero.frames.length-1;
      const f=t<6 ? 4*ease((t-1.85)/4.15) : 4+(last-4)*ease((t-6)/3.7);
      const k=Math.floor(f), r=f-k, next=hero.frames[Math.min(k+1,last)].pts;
      const pts=hero.frames[k].pts.map((p,i)=>{
        const v=p.map((s,j)=>s+(next[i][j]-s)*r);
        return [540+300*inner(v,X),591+300*inner(v,Y),inner(v,Z)];
      });
      glow(c,540,591,439,'15,153,163',.23);
      for(let i=-3;i<=3;i++){
        c.beginPath();c.ellipse(540,591,300,300*(i+.99+3)/7,-.35,0,2*Math.PI);
        c.strokeStyle='#91e4ed34';c.lineWidth=1.2;c.stroke();
      }
      for(const [i,j] of hero.edges)line(c,[pts[i],pts[j]],'#70ecdf45',1.5);
      for(const [x,y,z] of pts){
        c.globalAlpha=.66+z*.31;dot(c,x,y,4.6+2*z,mint);
      }
      c.globalAlpha=1;
      const mark=i=>{
        const [x,y]=pts[i];
        glow(c,x,y,66,'255,166,34',.82);
        dot(c,x,y,12,warm);dot(c,x,y,6,'#fff8db');
        c.beginPath();c.arc(x,y,23,0,2*Math.PI);c.strokeStyle=warm;c.lineWidth=2.5;c.stroke();
      };
      if(t<4.6){
        for(const [i,x,fragment] of [[0,264,'“dips in starlight”'],[36,811,'“dips in brightness”']]){
          line(c,[[x,390],[x,431],pts[i]],warm,2);
          c.fillStyle='#102a37'; c.fillRect(x-237,311,474,79);
          label(c,fragment,x,360,50,warm,470,serif);
        }
      }
      mark(0);mark(36);
      text(t<4.6?'Both describe a planet crossing a star.':t<7.7?'Shared words draw them together.':'Two descriptions. One neighbourhood.',982,51,warm);
    }

    function scramble(){
      strap('WORD MATCHING    /    50M TOKENS');
      text('Keep every word.',229,85);
      text('Shuffle its neighbours.',319,85,warm);
      text('How many words still find their match in GPT-2?',427,39,ink,sans);
      for(const [i,score] of scores.entries()){
        const y=535+i*147;
        const n = Math.round(score.top1*score.n_test/100);
        row(['Original text','Shuffle inside each document','Shuffle across all documents'][i],64,y,36);
        row(n.toLocaleString('en-US')+' / '+score.n_test.toLocaleString('en-US'),1016,y,40,i===0?warm:mint,'right');
        c.fillStyle='#284554';c.fillRect(64,y+44,952,29);
        c.fillStyle=i===0?warm:mint;c.fillRect(64,y+44,952*score.top1/100,29);
      }
      text('FIRST CHOICE AFTER ALIGNMENT    /    EXPLORATORY',1001,26,quiet,sans);
    }

    // The words are illustrative. The grid encodes counts sorted by outcome.
    // Fade the whole grid between measurements so no intermediate result is implied.
    function neighbours(t){
      strap('WORD MATCHING    /    EXPLORATORY');
      text('Keep every word.',201,72);
      text('How many still find their match in GPT-2?',284,40,mint,sans);
      const prev=t<7.2?0:1;
      const u=ease((t-3.1-prev*4.1)/1.15);
      const index=prev+Number(u>=.5);
      const labels=['Original text','Shuffled within documents','Shuffled across documents'];
      const words=['a','planet','dims','the','light','of','a','star'];
      const orders=[[0,1,2,3,4,5,6,7],[4,2,0,6,1,3,7,5],[5,3,7,4,0,2,1,6]];
      c.font='500 46px '+sans;
      const widths=words.map(w=>c.measureText(w).width+28);
      const start=540-widths.reduce((x,v)=>x+v,0)/2;
      function wordX(order,i) {
        return order.slice(0,order.indexOf(i)).reduce((x,j)=>x+widths[j],start)+widths[i]/2;
      }
      words.forEach((w,i)=>{
        const x=wordX(orders[prev],i),dx=wordX(orders[prev+1],i)-x;
        label(c,w,x+dx*u,385+Math.sin(Math.PI*u)*Math.sign(dx)*(39+i*3),46,
          i===1||i===7?warm:ink,500);
      });
      const score=scores[index], n=Math.round(score.top1*score.n_test/100);
      c.save();
      c.globalAlpha=ease((Math.abs(u-.5)-.03)*2.5);
      text(labels[index],497,38,quiet,sans);
      for(let i=0;i<2000;i++){
        const x=540+(i%80-39.5)*11.7, y=551+Math.floor(i/80)*10.5;
        dot(c,x,y,i<n?4.1:3.5,i<n?warm:'#345363');
      }
      text(n.toLocaleString('en-US')+' of 2,000',905,88,warm);
      c.restore();
      text('SAMPLE PHRASE    /    RECORDED FIRST-CHOICE TOTALS',1004,24,quiet,sans);
    }

    window.paint=(kind,t,jpeg)=>{
      canvas.width=kind==='cover'?1200:1080;
      canvas.height=kind==='cover'?630:1080;
      if(kind==='cover'||kind==='manifold'||kind==='growth') {
        c.fillStyle='white';
        c.fillRect(0,0,canvas.width,canvas.height);
      }else night(c,canvas.width,canvas.height);
      ({cover,growth,manifold,swap,sentences,scramble,neighbours})[kind](t);
      return canvas.toDataURL(jpeg?'image/jpeg':'image/png',.97).split(',')[1];
    };
  },{hero:data.hero,points_meta:data.points_meta,test,scores,runs});
  const draw = async (...args)=>Buffer.from(await page.evaluate(args=>window.paint(...args),args),'base64');
  const leadOnly=process.argv.includes('--lead-only');
  const growthOnly=process.argv.includes('--growth-only');
  for(const kind of growthOnly?['growth']:leadOnly?['cover']:['cover','scramble','growth']) fs.writeFileSync(path.join(dir,kind+'.png'),await draw(kind,0,false));
  for(const [kind,name,duration] of [['manifold','the-manifold',15],['swap','the-swap',15],['sentences','two-sentences',11],['neighbours','every-word',12]]){
    if(growthOnly || (leadOnly&&kind!=='manifold'))continue;
    if(process.argv.includes('--stills')){
      for (const t of kind==='manifold'?[0,4,6.5,9,12]:kind==='swap'?[0,5.7,8,12]:[0,4,10])
        fs.writeFileSync(path.join(dir,name+'-'+t+'.png'),await draw(kind,t,false));
      continue;
    }
    const fps=24;
    const enc = spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),
      '-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','16',
      '-pix_fmt','yuv420p','-movflags','+faststart',path.join(dir,name+'.mp4')],{stdio:['pipe','ignore','inherit']});
    const exit=once(enc,'close');
    for(let i=0;i<duration*fps;i++){
      if(!enc.stdin.write(await draw(kind,i/fps,true))) await once(enc.stdin,'drain');
    }
    enc.stdin.end();
    if((await exit)[0]!==0) throw Error('Encoding failed for '+name);
    console.log(name+'.mp4',duration+'s');
  }
}finally{
  await browser.close();
}

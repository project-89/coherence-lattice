// Build an editorial review pack outside dist. Nothing here uploads the files.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {addReader} from './manifold_reader.mjs';

const out = path.resolve('qa/artifacts');
const name = 'The-Platonic-Manifold';
const folder = path.join(out,name);
fs.mkdirSync(folder,{recursive:true});
const read = f=>fs.readFileSync(f,'utf8');
const guide = JSON.parse(read('dist/data/platonic-manifold.json'));
const source = 'dist'+guide.links.essay;
const media = '/press/platonic-manifold/';
const local = new Set([guide.links.pdf, guide.evidence.data,guide.geometry.data,guide.insertion.data,'/data/platonic-manifold.json', media+'cover.png']);
for (const key of ['study','exporter','notebook','source_license','author_guide']) local.add(guide.links[key]);
for (const {data,asset} of guide.visuals) {
  if(data) local.add(data);
  local.add(asset);
}
const files = [];
function write(filename,content){
  fs.mkdirSync(path.join(folder,path.dirname(filename)),{recursive:true});
  files.push(filename);
  fs.writeFileSync(path.join(folder,filename),content);
}
for(const item of local)write(path.basename(item),fs.readFileSync('dist'+item));
const dataURI = (src,type)=>'data:'+type+';base64,'+fs.readFileSync(src).toString('base64');
const favicon = dataURI('dist/favicon.svg','image/svg+xml');
const fonts = ['@fontsource-variable/newsreader','@fontsource-variable/inter','@fontsource/ibm-plex-mono']
  .map(pkg=>read('node_modules/'+pkg+'/LICENSE')).join('\n\n');
const story = read(source+'index.html');
const origin = new URL(story.match(/rel="canonical" href="([^"]+)"/)[1]);
const destinations = addReader({guide,origin,local,write});
for (const file of local) destinations.set(file,path.basename(file));
destinations.set(guide.links.essay,'index.html');
const offline = url => destinations.has(url.pathname)
  ? destinations.get(url.pathname)+url.search+url.hash : url.href;
const html = story
  .replaceAll('../../favicon.svg',favicon)
  .replace(/url\("\.\.\/\.\.\/(vendor\/fonts\/[^"]+)"\)/g,
    (_,file)=>'url("'+dataURI('dist/'+file,'font/woff2')+'")')
  .replace(/<link rel="stylesheet" href="([\w-]+\.css)">/g,(_,f)=>'<style>'+read(source+f)+'</style>')
  .replace(/href="((?:\.\.\/\.\.\/|data\/)[^"]*)"/g,(_,raw)=>{
    const url = new URL(raw,origin);
    return 'href="'+offline(url)+'"';
  })
  .replace(/<script src="([\w-]+\.js)"><\/script>/g,(_,f)=>{
    const js = read(source+f).replace(/fetch\(["']([^"']+\.json)["']\)/g,(_,file)=>
      'fetch("'+dataURI(path.join(source,file),'application/json')+'")');
    return '<script>'+js+'</script>';
  })
  .replace('</body>',()=>'<script type="text/plain" id="font-licences">'+fonts+'</script></body>');
assert.ok(!html.includes('src="app.js"') && html.includes('data:application/json;base64,'));
const article = html.slice(html.indexOf('<body'),html.indexOf('</body>')).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'');
for (const [,url] of article.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
  if (!/^(?:https?:|mailto:|#)/.test(url)) {
    assert.ok(files.includes(url.split(/[?#]/)[0]),'Missing file in review pack: '+url);
  }
}
write('index.html',html);
const draft = read('docs/PLATONIC_MANIFOLD_LAUNCH.md');
const posts = [...draft.matchAll(/```text\n([\s\S]+?)\n```/g)].map(m=>m[1]);
assert.equal(posts.length,11);
for (const post of posts.slice(0,10)) assert.ok([...post].length<=280,post);
write('X-thread.txt',posts.slice(0,7).join('\n\n--------------------\n\n')+'\n');
write('Follow-ups.txt',posts.slice(7,10).join('\n\n--------------------\n\n')+'\n');
write('Agent-prompt.txt',posts.at(-1)+'\n');
write('paper-manifest.json',read('content/papers/the-platonic-manifold.json'));
write('flagship_guide.mjs',read('scripts/flagship_guide.mjs'));
for(const doc of ['BOLD_VISUAL_PRESENTATION_PLAYBOOK.md','PLATONIC_MANIFOLD_LAUNCH.md','RESEARCH_LAUNCH_GUIDE.md']){
  const markdown = read('docs/'+doc).replace(/\]\(((?:\.\.?\/|https:\/\/)[^)]+)\)/g,(_,href)=>{
    if (href.endsWith('/results/FINDINGS_E6_v4.md')) return '](FINDINGS_E6_v4.md)';
    if (href.startsWith('https://')) {
      const url = new URL(href);
      return ']('+(url.origin===origin.origin || url.hostname==='coherence.greenloom.org' || url.hostname==='lattice.project89.org' ? offline(url) : href)+')';
    }
    if (href.endsWith('/papers/the-platonic-manifold.json')) return '](paper-manifest.json)';
    if (href.endsWith('the-platonic-manifold/index.html'))return '](index.html)';
    const file = path.basename(href);
    if(files.includes(file))return ']('+file+')';
    const repoPath = path.relative('..',path.resolve('docs',href));
    return '](https://github.com/project-89/'+(repoPath.startsWith('platonic-manifolds/')?
      'platonic-manifolds/blob/'+guide.evidence.revision+'/'+repoPath.slice('platonic-manifolds/'.length)
      :'coherence-lattice/blob/main/'+repoPath)+')';
  });
  write(doc,markdown);
}
write('README.txt',`THE PLATONIC MANIFOLD  ·  AUTHOR REVIEW COPY
Michael Sharpe, Project 89  ·  ${guide.version}

Unzip the whole folder and open index.html in a browser. The interactive
essay, PDF, comparison data, films, linked lessons, research programme,
paper catalogue and cited Lean proof work offline in a current browser.
Keep the reader directory beside index.html. Open the research programme
at reader/research/platonic-manifold/index.html or give your agent
reader/data/platonic-manifold-research.json. Research checkout references
in that guide identify additional sources outside this folder.
The rest of the portal and external sites require a network connection.
The CPU notebook ZIP includes the code. Its dependencies and model may
require downloads. See LICENSE.txt for the accompanying research files.
The public URLs in the drafts are release targets. Check them before posting.

Read PLATONIC_MANIFOLD_LAUNCH.md for the story, posting order, captions
and caveats. X-thread.txt contains seven posts separated by rules.
Attach the-manifold.mp4 to post 1, growth.png to post 3 and the-swap.mp4 to post 5.
Use every-word.mp4 or scramble.png for the first follow-up.
RESEARCH_LAUNCH_GUIDE.md outlines the process for future papers.

The JSON guide uses paths relative to the public origin. In this folder
use the last component of each path for an included source file.
${guide.evidence.credit}
${guide.evidence.license}
The original paper carries its own notices. Font licences are embedded
in index.html. Keep this review pack separate from the public site.
`);
write('SHA256SUMS',files.map(file=>createHash('sha256').update(fs.readFileSync(path.join(folder,file))).digest('hex')+'  '+file).join('\n')+'\n');
// Include only the selected source files even when reusing an artefacts folder.
const archive = execFileSync('zip',['-q','-X','-',...files.map(f=>name+'/'+f)],{cwd:out,maxBuffer:100*1024*1024});
fs.writeFileSync(folder+'.zip',archive);
console.log('Review pack ready in qa/artifacts/'+name+'.zip');

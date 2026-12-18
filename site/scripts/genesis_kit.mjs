// Produce a self-contained edition for file:// and an unbundled CLI in the
// same archive. No service worker, cache installation, local server or CDN.
import {readFileSync, readdirSync, writeFileSync, mkdirSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {buildSync} from 'esbuild';
import {zipSync} from 'fflate';

const site=fileURLToPath(new URL('..',import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const read=path=>readFileSync(join(site,path));
const text=s=>Buffer.from(s,'utf8');
const safeScript=s=>s.replace(/<\/script/gi,'<\\/script');
const web='https://coherence.greenloom.org';

// The package has its own compiled-in loader. Only local byte tables are
// visible to it. There is no fallback to a real request.
function embeddedFetch(path) {
  const key=new URL(path,'https://genesis.invalid').pathname;
  const data=embeddedBytes[key];
  if(data==null)throw Error('The offline edition is missing '+key);
  const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
  return Promise.resolve(new Response(bytes));
}

function bundle(entry,isWorker=false){
  // All instrument data live at /data/. The virtual base supplies only a
  // path for new URL(), never an origin contacted by the browser.
  return buildSync({
    entryPoints:[join(site,'src/js/genesis',entry)],bundle:true,minify:true,
    write:false,format:'iife',target:'es2022',platform:'browser',external:['node:*'],
    define:{'import.meta.url':'"https://genesis.invalid/js/genesis/'+entry+'"',
      fetch:'embeddedFetch',...(!isWorker&&{Worker:'EmbeddedWorker'})}
  }).outputFiles[0].text;
}
function fontSheet(base,css) {
  const path=join(base,css);
  // All included fonts have a WOFF2 variant.
  return readFileSync(path,'utf8')
    .replace(/,url\([^)]+\.(?:ttf|woff)\) format\("[^"]+"\)/g,'')
    .replace(/url\(([^)]*\.woff2)\)/g,(_,file)=>{
      const encoded=readFileSync(resolve(dirname(path),file)).toString('base64');
      return 'url(data:font/woff2;base64,'+encoded+')';
    });
}

// The three packaged destinations work directly on disk. Mark the other
// guide links as web links so they never resolve against a local directory.
function localMenu(page,route) {
  const local = {'/genesis/':'Genesis.html','/genesis/vision/':'Vision.html','/genesis/film/':'Film.html'};
  return page.replace(/<dialog id="site-sidebar"[\s\S]*?<\/dialog>/, menu =>
    menu.replace(/href="([^"]+)"/g, (_,href) => {
      const url = new URL(href,web+route);
      const file = local[url.pathname];
      return file ? 'href="'+file+'"' : 'href="'+url.href+'" data-web title="Needs an internet connection"';
    }));
}

function application(dist,data) {
  const page=readFileSync(join(dist,'genesis/index.html'),'utf8');
  const start=localMenu(page.slice(page.indexOf('<body>'),page.indexOf('<script type="module"')), '/genesis/')
    .replace('class="brand" href="../"','class="brand" href="'+web+'/"');
  const loader='const embeddedBytes='+JSON.stringify(data)+';\n'+embeddedFetch.toString()+'\n';
  const worker=bundle('research-worker.js',true);
  const boot=`let workerURL;
class EmbeddedWorker extends Worker {
  constructor(){
    workerURL??=URL.createObjectURL(new Blob([
      'const embeddedBytes=',JSON.stringify(embeddedBytes),';\\n',embeddedFetch.toString(),'\\n',${JSON.stringify(worker)}
    ],{type:'text/javascript'}));
    // Already one classic script. Module workers reject opaque file origins.
    super(workerURL);
  }
}
`;
  const script=loader+boot+bundle('app.js');
  const fonts=fontSheet(dist,'vendor/katex/katex.min.css')+'\n'+fontSheet(dist,'styles/genesis.css')+'\n'+fontSheet(dist,'styles/genesis-menu.css');
  const katex=readFileSync(join(dist,'vendor/katex/katex.min.js'),'utf8');
  return text(`<!doctype html><html lang="en" data-theme="dark"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="canonical" href="${web}/genesis/"><title>Genesis · Coherence Lattice</title>
<style>${fonts}</style><script>${safeScript(katex)}</script></head>
${start}<script type="module">${safeScript(script)}</script></body></html>`);
}
function vision(dist) {
  const source=readFileSync(join(dist,'genesis/vision/index.html'),'utf8');
  const article=source.match(/<article class="essay genesis-essay">[\s\S]*?<\/article>/)[0]
    .replaceAll('../../genesis/film/','Film.html')
    .replaceAll('../../genesis/?','Genesis.html#').replaceAll('../../genesis/','Genesis.html')
    .replaceAll('../../vision/',web+'/vision/').replaceAll('../../','public/');
  return text(`<!doctype html><html lang="en"><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Genesis · A world you can question</title>
<style>
body{max-width:42em;margin:auto;padding:4vh 6vw;font:clamp(18px,3vw,22px)/1.6 Georgia,serif;background:#fcf9f1;color:#0b1c28}
h1,h2{font-weight:400;line-height:1.1;text-wrap:balance}
h1{font-size:clamp(44px,7vw,86px)}h2{margin-top:2em;font-size:1.8em}
figure{margin:2em 0}img{display:block;width:100%;height:auto;margin-bottom:.7em}
figcaption,.chapter-label,summary,a{font:500 .85em/1.6 system-ui,sans-serif}
figcaption{color:#4d646d}a{color:#006a66;text-underline-offset:.3em;margin-right:1.4em}
nav a{display:block}footer{margin:3em 0}
</style>${article}</html>`);
}

function cinema(dist){
  const captions=readFileSync(join(dist,'media/genesis/film.vtt')).toString('base64');
  const page=readFileSync(join(dist,'genesis/film/index.html'),'utf8');
  const body=localMenu(page.slice(page.indexOf('<body>'),page.indexOf('<script type="module"')), '/genesis/film/')
    .replaceAll('../../genesis/vision/','Vision.html')
    .replaceAll('../../genesis/?path=','Genesis.html#scene=origin&path=')
    .replaceAll('../../genesis/?','Genesis.html#')
    .replaceAll('../../genesis/','Genesis.html')
    .replaceAll('../../','public/')
    .replace('src="public/media/genesis/film.vtt"','src="data:text/vtt;base64,'+captions+'"');
  const js=buildSync({entryPoints:[join(dist,'js/genesis-film.js')],bundle:true,write:false,
    target:'es2022',platform:'browser',format:'iife'}).outputFiles[0].text;
  return text(`<!doctype html><html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Genesis · Walk into the film</title>
<style>${fontSheet(dist,'styles/genesis-film.css')}${fontSheet(dist,'styles/genesis-menu.css')}</style></head>
${body}<script type="module">${safeScript(js)}</script></body></html>`);
}

export function buildGenesisKit(dist) {
  const archive={},data={};
  const guide=JSON.parse(readFileSync(join(dist,'data/genesis.json')));
  const include=(source,target=source)=>{archive[target]=read(source);};
  function asset(key) {
    const bytes=readFileSync(join(dist,key));
    if(key.startsWith('/data/')&&/\.json$|\.bin$/.test(key))data[key]=bytes.toString('base64');
    archive[(key.startsWith('/js/')?'src':'public')+key]=bytes;
  }
  for(const url of Object.keys(guide.assets))asset(url);
  asset('/data/genesis/build.json');
  for(const f of readdirSync(join(dist,'data/genesis')).sort())
    if(f.endsWith('.sha256')||f.endsWith('.md'))asset('/data/genesis/'+f);
  for(const f of readdirSync(join(dist,'images/genesis')).sort())asset('/images/genesis/'+f);
  for(const name of ['equations','lab-symbols','maths-symbols'])asset('/js/'+name+'.js');
  for(const name of readdirSync(join(site,'scripts')).filter(f=>/^(?:genesis_|test_genesis).+\.(?:mjs|py|json)$/.test(f)).sort())
    include('scripts/'+name);
  include('src/styles/genesis.css');
  include('src/styles/genesis-menu.css');
  for(const name of readdirSync(join(site,'docs')).filter(f=>/^GENESIS.*\.md$/.test(f)).sort())
    archive['docs/'+name]=text(read('docs/'+name).toString('utf8').replaceAll('](/genesis/?','](../Genesis.html#'));
  include('docs/GENESIS_KIT.md','README.md');
  include('../LICENSE','LICENSE');
  for(const [name,path] of Object.entries({
    katex:'katex',newsreader:'@fontsource-variable/newsreader',inter:'@fontsource-variable/inter',
    'ibm-plex-mono':'@fontsource/ibm-plex-mono'
  }))include('node_modules/'+path+'/LICENSE','licenses/'+name+'.txt');
  archive['package.json']=text('{"name":"genesis-offline","type":"module","private":true}\n');
  archive['public/data/genesis.json']=readFileSync(join(dist,'data/genesis.json'));
  asset('/output/pdf/Genesis.pdf');
  archive['Genesis.html']=application(dist,data);
  archive['Vision.html']=vision(dist);
  archive['Film.html']=cinema(dist);
  for(const ext of ['mp4','vtt','json'])asset('/media/genesis/film.'+ext);
  include('src/js/genesis-film.js');
  include('src/styles/genesis-film.css');
  const manifest=Object.keys(archive).sort().map(f=>sha(archive[f])+'  '+f+'\n').join('');
  archive.SHA256SUMS=text(manifest);
  const entries={};
  for(const file of Object.keys(archive).sort())entries['Genesis/'+file]=
    /\.(?:pdf|jpg|mp4)$/.test(file)?[archive[file],{level:0}]:archive[file];
  // A fixed local wall date avoids embedding the machine's timezone or clock.
  const out=zipSync(entries,{level:6,mtime:new Date(2000,0,1,0,0,0)});
  mkdirSync(join(dist,'downloads'),{recursive:true});
  writeFileSync(join(dist,'downloads/Genesis.zip'),out);
  writeFileSync(join(dist,'downloads/Genesis.zip.sha256'),sha(out)+'  Genesis.zip\n');
  console.log('Genesis offline kit · '+(out.length/1024**2).toFixed(2)+' MiB · '+sha(out));
}

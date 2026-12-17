// Reading view of the original source, separate from the editorial summary.
// No HTML, scripts, remote images, executable notebooks or author-defined CSS.
import fs from 'node:fs';
import path from 'node:path';
import Markdown from 'markdown-it';
import katex from 'katex';
import { mindV4 } from '../content/research/archive.mjs';

const operations = new Map(Object.entries({
  '=':'Equals','≈':'Approx','≤':'AtMost','≥':'AtLeast','+':'Plus','−':'Minus',
  '→':'Arrow','⋅':'Product','∑':'Sum','∫':'Integral',
}));

// These glyphs refer to the five displays of one particular manuscript.
// In the coupling rule I is a Bessel function. In the last definition a
// different I denotes a proposed measure of capacity.
const mindDisplays = [
  { S:'struct Shape', Σ:'struct System', M:'struct Manifold', g:'struct Metric',
    '∇':'op Connection', χ:'param Response', W:'struct SelfModel' },
  { x:'state Unit', 'Π':'op Project', K:'param Bond', a:'state Amplitude', u:'state Input',
    ξ:'state Noise', v:'state Vector', i:'param Site', j:'param Neighbour', ij:'param Pair' },
  { K:'param Bond', ij:'param Pair', η:'param Pace', R:'op ResponseFactor', cos:'op Cos',
    Δ:'op Difference', θ:'state Phase', r:'param Cost', I:'op Bessel' },
  { ι:'struct Flux', t:'param Time', d:'op Rate', Φ:'struct Capital', γ:'state Path' },
  { I:'struct Capacity', Σ:'struct System', E:'op Mean', u:'state Inputs', D:'struct Sample',
    '∼':'op SampleFrom', Φ:'struct Capital', γ:'state Path', T:'param Duration' },
];

const mindSections = ['shape','motion','coupling','flux','capacity'];
function math(md,displays) {
  let displayIndex=0;
  md.inline.ruler.before('escape','paper_math',(state,silent) => {
    const {src,pos} = state;
    if (src[pos] !== '$' && src[pos] !== '\\') return false;
    const left = ['$$','\\[','\\(','$'].find(s=>src.startsWith(s,pos));
    if (!left) return false;
    const right = left === '\\[' ? '\\]' : left === '\\(' ? '\\)' : left;
    const start = pos + left.length;
    if (left==='$' && /\s/.test(src[start])) return false;
    let end = src.indexOf(right,start);
    while (end > 0 && src[end-1] === '\\') end = src.indexOf(right,end + right.length);
    if (end <= start || end + right.length > state.posMax || end-start>8192) return false;
    if (!silent) {
      const token = state.push('paper_math','',0);
      token.content = src.slice(start,end);
      token.block = left === '$$' || left === '\\[';
    }
    state.pos = end + right.length;
    return true;
  });
  md.renderer.rules.paper_math = (tokens,idx) => {
    const {content,block} = tokens[idx];
    let html;
    try {
      html = katex.renderToString(content,{trust:false,throwOnError:true,strict:'ignore',
        maxSize:12,maxExpand:500,displayMode:block});
    } catch {
      return '<code class="source-math">'+md.utils.escapeHtml(content)+'</code>';
    }
    if (!block) return html;
    // Only the visible KaTeX layer gets handlers. Preserve the entire
    // original TeX annotation and MathML for assistive technology.
    const anchor=displays[displayIndex] ? ` id="${mindSections[displayIndex]}"` : '';
    const symbols=displays[displayIndex++] ?? {};
    html=html.replace(/<span class="(mrel|mbin|mop|mord)([^"]*)"([^>]*)>([^<>]+)<\/span>/gu,
      (span,t,more,attrs,glyph) => {
        let role='op',key;
        if (operations.has(glyph)) key='read'+operations.get(glyph);
        else if (Object.hasOwn(symbols,glyph)) {
          const [kind,name]=symbols[glyph].split(' ');
          role=kind;
          key='mindRead'+name;
        } else return span;
        return `<span class="${t}${more} eq-symbol ${role}" data-symbol="${key}"${attrs}>${glyph}</span>`;
      });
    return '<span class="math-block reading-equation"'+anchor+'>'+html+
      '<a href="#reading-scope" class="reading-boundary" data-epistemic-status="boundary">Source equation · Check scope ↑</a></span>';
  };
  // A display can also occur in a paragraph on its own.
  md.renderer.rules.paragraph_open = (tokens,i) => {
    if (tokens[i].hidden) return '';
    if (tokens[i+1]?.children?.some(c=>c.type==='paper_math' && c.block)) {
      tokens[i+2].tag='div';
      return '<div class="reading-formula">';
    }
    return '<p>';
  };
}

// Markdown splits a table into cells before it interprets inline TeX or code.
// Protect a vertical bar inside either span and let the table parser unescape
// it again. Keep literal examples in fenced blocks byte for byte.
function protectTableCells(text) {
  let fence;
  return text.split('\n').map(line=>{
    const marker=/^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence) {
      if (marker?.startsWith(fence) && line.trim()===marker) fence=null;
      return line;
    }
    if (marker) fence=marker;
    if (!/^ {0,3}\|/.test(line)) return line;
    const span=/(`+).*?\1|\$\$.*?\$\$|\$[^\n$]+\$|\\\(.+?\\\)/g;
    return line.replace(span,s=>s.replace(/(?<!\\)\|/g,'\\|'));
  }).join('\n');
}

export function renderDocument(raw,files,esc,pageTitle='',sourceHash='') {
  const md = new Markdown({html:false,linkify:false,typographer:false,maxNesting:40});
  math(md,sourceHash===mindV4 ? mindDisplays : []);
  const toc = [];
  md.renderer.rules.heading_open = (tokens,i) => {
    const level = Math.min(6,Number(tokens[i].tag[1])+1);
    tokens[i+2].tag = 'h'+level;
    const title = tokens[i+1].content.replace(/[*\x60#]/g,'');
    const id = 'section-'+(i+1);
    if (level <= 3) toc.push({id,title});
    return `<h${level} id="${id}">`;
  };
  md.renderer.rules.image = (tokens,i) => {
    const token=tokens[i], name=token.attrGet('src')?.replace(/^\.\//,'');
    const alt=esc(token.content || 'Figure from the manuscript');
    return files.has(name) ? `<img loading="lazy" decoding="async" src="../files/${esc(name)}" alt="${alt}">`
      : `<span class="reading-note">${alt} (see original source)</span>`;
  };
  md.renderer.rules.link_open = (tokens,i) => {
    const href=tokens[i].attrGet('href') || '';
    if (/^https:\/\/[^/]/i.test(href)) return `<a href="${esc(href)}" rel="noreferrer noopener">`;
    const name=href.replace(/^\.\//,'');
    if (files.has(name)) return `<a href="../files/${esc(name)}">`;
    // Keep repository-relative citations readable, even before upstream access.
    const close=tokens.slice(i+1).find(t=>t.type==='link_close');
    if (close) close.tag='span';
    return `<span title="${esc(href)}">`;
  };
  md.renderer.rules.table_open = () => '<div class="reading-table" tabindex="0" role="region" aria-label="Scrollable table"><table>';
  md.renderer.rules.table_close = () => '</table></div>';
  const text = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/,'');
  // Use the portal heading once when the source begins with the same title.
  // Keep subtitles, different titles and the downloadable original intact.
  const heading=text.match(/^\s*#\s+([^\r\n]+)\r?\n/);
  const sameTitle=heading && heading[1].trim()===pageTitle;
  const html=md.render(protectTableCells(sameTitle ? text.slice(heading[0].length) : text));
  // The portal's own template pass and client-side math pass must never run
  // on an author's data. Keep literal braces and dollars in the source view.
  const safe=s=>s.replaceAll('{','&#123;').replaceAll('}','&#125;').replaceAll('$','&#36;');
  return {html:safe(html),toc:toc.map(({id,title})=>({id,title:safe(esc(title))}))};
}

export function manuscriptQuote(raw,files,pageTitle,sourceHash) {
  const {html,toc}=renderDocument(raw,files,Markdown().utils.escapeHtml,pageTitle,sourceHash);
  const contents=toc.length ? `<details class="reading-contents"><summary>In this document</summary><ol>${toc.map(h=>`<li><a href="#${h.id}">${h.title}</a></li>`).join('')}</ol></details>` : '';
  return `<div class="reading-quotation">${contents}<article class="reading-source" aria-label="Reading copy">${html}</article></div>`;
}

export function readingPages(papers,dist,esc) {
  return papers.filter(p=>p.reading.reader).map(p=>{
    const {reading:r}=p;
    const filePath=path.join(dist,r.source);
    const files=JSON.parse(fs.readFileSync(path.join(dist,r.record),'utf8')).files;
    const quote=manuscriptQuote(fs.readFileSync(filePath,'utf8'),new Set(files.map(f=>f.file)),p.title,r.source_sha256);
    const note=r.annotation;
    const back=`{{ROOT}}/papers/${p.slug}/`;
    const ledger=r.supplements.find(f=>f.role==='ledger');
    return {
      filePath,relPath:r.reader.slice(1)+'index.html',
      meta:{ title:p.title+' · Reading copy',track:'papers',trackLabel:'Papers',noAmbient:true,
        author:p.credit || p.authors?.map(a=>a.name).join(', '),description:p.archive.question,
        robots:'noindex,follow',wide:true,noSidebar:false,scripts:[] },
      body:`<div class="paper-reader" id="reading-start">
        <header class="reading-top">
          <a href="${back}">← Paper overview</a>
          <a href="{{ROOT}}${esc(r.source)}" download>Original Markdown ↓</a>
        </header>
        <p class="edition-overline">${esc(p.archive.kind)} · ${esc(p.version)} · ${esc(p.date)}</p>
        <h1>${esc(p.title)}</h1>
        <p class="edition-credit">${esc(p.credit || p.authors.map(a=>a.name).join(', '))} · ${esc(p.license)}</p>
        <aside class="reading-scope" id="reading-scope">
          <p><strong>How to read this edition</strong></p>
          <p>${esc(p.status_label)}</p>
          <p>${esc(p.honest_negatives?.[0] || p.archive.question)}</p>
          ${ledger?`<p>The <a href="{{ROOT}}${ledger.url}">later research ledger</a> records which tests failed after this preprint and which follow-ups used simulated data.</p>`:''}
          ${note?`<p class="reading-annotation">${esc(note)}</p>`:''}
          <p>The text and equations below use the authors’ original terms. The <a href="${back}#edition-heading">evidence guide</a> explains which claims the work supports.</p>
        </aside>
        ${quote}
        <footer class="reading-top"><a href="${back}#participate">Challenge or extend this paper →</a><a href="#reading-start">Back to top ↑</a></footer>
      </div>`,
    };
  });
}

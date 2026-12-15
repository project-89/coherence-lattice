import {SYMBOL_LEXICON} from '../equations.js';

// Equation keys are local. For example, "r" is a radius in one experiment
// and a rate in another. The global inspector must never confuse them.
export function parseMath(id,index,eq) {
  const lexicon={};
  const term=(key,tex)=>{
    const def=eq.terms[key];
    if(!def||!['param','state','struct','op'].includes(def[3]))throw Error('Missing equation term '+id+'/'+key);
    const name='genesis_'+id.replaceAll('-','_')+'_'+index+'_'+key;
    const [title,pronounce,description,role]=def;
    lexicon[name]={name:title,pronounce,description,role};
    return String.raw`\htmlData{symbol=${name}}{\htmlClass{eq-symbol ${role}}{${tex}}}`;
  };
  const tex=eq.tex.replace(/\[\[([a-zA-Z0-9_-]+)\|([\s\S]*?)\]\]/g,(_,key,tex)=>term(key,tex));
  if(tex.includes('[[')||tex.includes(']]'))throw Error('Unparsed equation term in '+id);
  return {tex,lexicon};
}

export const mathOptions={displayMode:true,throwOnError:true,
  trust:ctx=>['\\htmlData','\\htmlClass'].includes(ctx.command),
  strict:code=>code==='htmlExtension'?'ignore':'error'};

export function mountMath(node,i) {
  const equations=i.science.equations||[];
  for(const container of node.querySelectorAll('[data-eq]')){
    const j=Number(container.dataset.eq),eq=equations[j];
    mountEquation(container,i.id,j,eq);
  }
}

export function mountEquation(container,id,j,eq) {
  const {tex,lexicon}=parseMath(id,j,eq);
  Object.assign(SYMBOL_LEXICON,lexicon);
  const block=container.querySelector('.math-drawing');
  const target=container.querySelector('.explain-term');
  if(!window.katex){
    block.textContent=eq.tex.replace(/\[\[[^|]+\|(.+?)\]\]/g,'$1');
    return;
  }
  window.katex.render(tex,block,mathOptions);
  const terms=block.querySelectorAll('.katex-html [data-symbol]');
  function show(el){
    const def=lexicon[el.dataset.symbol];
    const text=(tag,s)=>{const x=document.createElement(tag);x.textContent=s;return x;};
    target.replaceChildren(text('strong',def.name),text('em','Say “'+def.pronounce+'”'),text('p',def.description));
    target.dataset.role=def.role;
    for(const t of terms)t.setAttribute('aria-pressed',String(el.dataset.symbol===t.dataset.symbol));
    const voice=window.speechSynthesis?.getVoices().find(v=>v.localService&&/^en(-|$)/i.test(v.lang));
    if(voice){
      const listen=text('button','Listen');
      listen.className='speak';
      listen.onclick=()=>{
        const words=new SpeechSynthesisUtterance(def.pronounce);
        words.voice=voice;words.rate=.9;
        window.speechSynthesis.cancel();window.speechSynthesis.speak(words);
      };
      target.insertBefore(listen,target.lastChild);
    }
  }
  // KaTeX's visible layer is usually hidden from AT. Keep the accessible
  // MathML intact and mirror each interactive part as a named button.
  const accessible=container.querySelector('.accessible-terms');
  const seen=new Set();
  for(const el of terms){
    const key=el.dataset.symbol,def=lexicon[key];
    el.title=def.name+' · '+def.pronounce;
    el.onclick=e=>{e.stopPropagation();show(el);};
    if(seen.has(key))continue;
    seen.add(key);
    const b=document.createElement('button');
    b.textContent=def.name;
    b.onclick=()=>show(el);
    b.addEventListener('focus',()=>show(el));
    accessible.appendChild(b);
  }
  if(terms[0])show(terms[0]);
}

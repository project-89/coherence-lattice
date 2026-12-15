import {Trial,clone,control,tapeFor,DEFAULT_SEED,TRIAL_BUNDLE} from './engine.js';
import {byId,ready} from './atlas.js';
import {preparedPair} from './pairs.js';

export {TRIAL_BUNDLE};
const defaultCamera=()=>({zoom:1,yaw:0,pitch:0});
const identity=()=>globalThis.crypto?.randomUUID?.() ?? String(Date.now())+'-'+String(++serial);
let serial=0;
export const freshTitle=ins=>ins.title+' · '+new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});

// The notebook holds recipes, not an array of large fields. Only the most
// recent resume point can have a binary acceleration snapshot (local only).
export class Notebook {
  constructor() {
    this.items=new Map();
    this.db=null;
    this.local=true;
  }
  async open() {
    try {
      this.db=await new Promise((resolve,reject)=>{
        const req=indexedDB.open('coherence.genesis',1);
        req.onupgradeneeded=()=>{
          req.result.createObjectStore('books',{keyPath:'key'});
          req.result.createObjectStore('resume');
        };
        req.onsuccess=()=>resolve(req.result);
        req.onerror=()=>reject(req.error);
      });
      const all=await this.request('books','getAll');
      for(const row of all) if(byId.has(row.trial?.scene)) this.items.set(row.key,row);
    } catch {this.local=false;}
    return this;
  }
  request(store,op,...args) {
    if(!this.db) return Promise.resolve(null);
    return new Promise((resolve,reject)=>{
      const tx=this.db.transaction(store,op.startsWith('get')?'readonly':'readwrite');
      const req=tx.objectStore(store)[op](...args);
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=()=>reject(tx.error||Error('Could not save to this browser.'));
    });
  }
  async save(row) {
    this.items.set(row.key,row);
    try {await this.request('books','put',row);}
    catch {this.local=false;}
    return this.local;
  }
  async autosave(session,build) {
    if(!session.run||!this.local||!this.db) return;
    const row=session.record('Resume this world');
    this.resume=row;
    const large=session.runs().some(t=>t.tick>300||t.state?.f?.count>=90000);
    const fast=large&&build?session.runs().map(t=>({state:t.state,params:t.params,index:t.index})):null;
    try{await this.request('resume','put',{row,build,fast},'last');}
    catch {
      try{await this.request('resume','put',{row,build},'last');}
      catch {this.local=false;}
    }
  }
  async last() {
    return this.request('resume','get','last');
  }
  async forget(key) {
    await this.request('books','delete',key);
    this.items.delete(key);
  }
  sorted() {return [...this.items.values()].sort((a,b)=>b.created-a.created);}
}

export class Session {
  constructor(book){
    this.book=book;
    this.run=null;      // B when comparing, the live world otherwise
    this.ref=null;      // A
    this.selection='B';
    this.pair=null;
    this.build=null;
    this.parent=null;
    this.transfer='';
    this.camera=defaultCamera();
    this.history=new Map();
  }
  get instrument(){return this.run?.instrument;}
  get view(){return this.style ?? this.instrument?.views?.[0]?.[0] ?? 'main';}
  set view(v){this.style=this.instrument?.views?.some(([k])=>k===v)?v:null;}
  // Some setups have both a full ring and a deliberately lossy phase port.
  sendTo(target) {
    return this.outputs().find(x=>target.accepts?.includes(x.family))||null;
  }
  outputs(){
    const t=this.active,primary=t.transfer();
    if(!primary)return [];
    const pulse=primary.family!=='pulse'&&t.instrument.pulseContact?.(t.state);
    return pulse?[primary,pulse]:[primary];
  }
  controlsForSelection(){
    return this.ref&&this.selection==='both'?this.runs():[this.active];
  }
  get active(){return this.ref&&this.selection==='A'?this.ref:this.run;}
  runs(){return this.ref?[this.ref,this.run]:[this.run];}
  get tick(){return this.run.tick;}
  remember() {
    if(this.run) this.history.set(this.instrument.id,this.record(this.instrument.title));
  }
  record(title,notes='') {
    return {format:TRIAL_BUNDLE,key:identity(),created:Date.now(),parent:this.parent,
      title:String(title).trim().slice(0,120)||this.instrument.title,notes:String(notes).slice(0,12000),
      view:this.view, camera:{...this.camera}, transfer:this.transfer, pair:this.pair, fingerprint:this.build,
      trial:this.run.snapshot(),reference:this.ref?.snapshot()||null};
  }
  checkpoint(label,notes) {
    const row=this.record(label,notes);
    this.parent={key:row.key,tick:this.tick};
    return this.book.save(row);
  }
  setRun(run,ref=null) {
    this.run=run;this.ref=ref;
    this.pair=null;
    this.selection='B';
    this.parent=null;
    this.protectFuture=true;
    this.camera=defaultCamera();
    this.view=null;
    this.transfer='';
  }
  async open(item,{progress,signal,fast=null}={}) {
    const data=item.trial||item;
    const ins=await ready(data.scene);
    if(item.trial&&item.format!==TRIAL_BUNDLE) throw Error('Unknown notebook format.');
    const out=[];
    for(const [idx,spec] of (item.reference?[item.reference,data]:[data]).entries()){
      const tape=tapeFor(ins,spec);
      if(tape.cursor!==data.cursor && item.reference) throw Error('Both clocks must start at the same tick.');
      const run=new Trial(ins,tape,{defer:true});
      if(fast?.[idx]){
        // Only a structured clone from the same local build is trusted as
        // a shortcut. File/URL imports always replay from the original seed.
        Object.assign(run,clone(fast[idx]));run.tape.cursor=tape.cursor;
      }else if(!await run.travel(tape.cursor,{signal,progress}))return false;
      run.read();
      out.push(run);
    }
    if(signal?.aborted)return false;
    this.remember();
    this.setRun(out.at(-1),out.length===2?out[0]:null);
    this.pair=preparedPair(ins,item);
    this.transfer=String(item.transfer||'').slice(0,220);
    this.view=item.view;
    if(item.key && this.book.items.has(item.key)) this.parent={key:item.key,tick:this.tick};
    else if(item.parent && typeof item.parent.key==='string' && Number.isInteger(item.parent.tick))
      this.parent={key:item.parent.key,tick:item.parent.tick};
    if(item.camera && Object.keys(this.camera).every(k=>Number.isFinite(item.camera[k])) &&
      item.camera.zoom>=.5 && item.camera.zoom<=64){
      this.camera={zoom:item.camera.zoom,pitch:item.camera.pitch,yaw:item.camera.yaw};
    }
    return true;
  }
  async enter(id,{seed=DEFAULT_SEED,initial={},carry=null,transfer='',events=[],cursor=0,progress,signal}={}) {
    const ins=await ready(id);
    if(signal?.aborted)return false;
    const run=new Trial(ins,{seed,initial,carry,events,cursor},{defer:true});
    if(!await run.travel(cursor,{progress,signal}))return false;
    this.remember();
    this.setRun(run);this.transfer=transfer;
    return true;
  }
  start({seed=this.run.tape.seed,initial={},events=[],carry=this.run.tape.carry}={}) {
    const run=new Trial(this.instrument,{seed,initial,events,carry});
    const transfer=carry?this.transfer:'';
    if(this.tick || this.run.tape.events.length || this.ref) this.checkpoint('Before restart · '+this.instrument.title);
    const parent=this.parent;
    this.setRun(run);
    this.parent=parent;this.transfer=transfer;
  }
  compare() {
    if(this.ref)return;
    this.checkpoint('Fork · '+this.instrument.title);
    const a=this.run.fork(true),b=this.run.fork(true);
    this.run=b;this.ref=a;this.selection='B';this.protectFuture=false;
  }
  keep(side='B') {
    if(!this.ref)return;
    this.checkpoint('Comparison · '+this.instrument.title);
    if(side==='A')this.run=this.ref;
    this.ref=null;this.selection='B';this.pair=null;
  }
  branchPast(retain) {
    if(!this.runs().some(t=>t.past))return false;
    // A fork starts with a saved parent. Editing A or B may add a new event
    // without losing the scheduled stimuli that make a paired run comparable.
    if(retain&&!this.protectFuture)return false;
    this.checkpoint('Original future · '+this.instrument.title);
    this.run=this.run.fork(retain);
    if(this.ref)this.ref=this.ref.fork(retain);
    this.protectFuture=false;
    return true;
  }
  apply(e) {
    if(e.id==='param' && control(this.instrument,e.key).restart){
      // Start at zero with precisely the same recorded stimuli. Replaying
      // today's settings instead would leak the end of a trial into its past.
      const changed=this.controlsForSelection();
      const runs=this.runs().map(t=>{
        const {seed,initial,carry,events}=t.tape;
        const p=changed.includes(t)?{...initial,[e.key]:e.value}:initial;
        return new Trial(this.instrument,{seed,initial:p,carry,events});
      });
      if(this.ref||this.tick||this.run.tape.events.length)
        this.checkpoint('Before preparation · '+this.instrument.title);
      this.run=runs.at(-1);
      this.ref=runs.length===2?runs[0]:null;
      this.pair=null;
      return 'restart';
    }
    const retain=!!this.ref||e.id==='param';
    const forked=this.branchPast(retain);
    for(const t of this.controlsForSelection())t.apply(e,retain);
    this.pair=null;
    return forked?'fork':null;
  }
  advance(){
    if(this.run.finished)return false;
    this.ref?.advance();
    this.run.advance();
    return true;
  }
  async seek(t,options){
    // Interruptible travel is transactional. Cancelling or rapidly moving
    // the playhead never publishes two arms at different model times.
    const next=this.runs().map(r=>r.staged());
    if(!(await Promise.all(next.map(r=>r.travel(t,options)))).every(Boolean)
        || options?.signal?.aborted)return false;
    this.protectFuture=true;
    this.run=next.at(-1);
    this.ref=next.length>1?next[0]:null;
    return true;
  }
}

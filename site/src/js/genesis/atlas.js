// Instrument descriptions can be read in Node without starting any solver.
import world from './world/index.js';
import spin from './spin/index.js';
import scale from './scale/index.js';
import microscope from './microscope/index.js';
import spacetime from './spacetime/index.js';
import soup from './soup/index.js';
import matter from './matter/index.js';
import collision from './collision/index.js';
import bond from './bond/index.js';
import molecule from './molecule/index.js';
import compass from './compass/index.js';
import atomic from './atomic/index.js';
import life from './life/index.js';
import mind from './mind/index.js';
import awareness from './awareness/index.js';

export const labs=[
  {id:'world',label:'Origins',title:'A world that can change',items:world,tint:'#f2c686',
    entry:'One clock, a neighbour, a field. Find a trace of something that happened before.'},
  {id:'scale',label:'Scale',title:'Inside a single point',items:[...scale,...microscope,...spin],tint:'#89e3cb',
    entry:'Fold many clocks into one. See where the shortcut holds and where a seam must open.'},
  {id:'spacetime',label:'Spacetime',title:'Measuring the invisible',items:spacetime,tint:'#acc7fe',
    entry:'Measure distance with a pulse. Compare models with the sky. Follow light past a black hole.'},
  {id:'matter',label:'Matter',title:'The shape of a bond',items:[...soup,matter[0],...atomic,...matter.slice(1),...collision,...molecule,...bond,...compass],tint:'#ffc6a5',
    entry:'Explore the shape of atoms. Aim one at a molecule and see which atoms leave together.'},
  {id:'life',label:'Life',title:'Rhythms that hold together',items:life,tint:'#90eab5',
    entry:'Disturb a patch of cells. Follow tiny swimmers as they change the waves that steer them.'},
  {id:'mind',label:'Intelligence',title:'What the past can do',items:mind,tint:'#87d5ef',
    entry:'Give a small body a history. Test recall, refusal and the cost of a shortcut.'},
  {id:'awareness',label:'Consciousness',title:'What can a test tell us?',items:awareness,tint:'#ddbdff',
    entry:'Disturb a ring. Try to fool a proposed test. Ask which questions about experience remain open.'}
];
export const kinds={model:'Live model',replay:'Recorded run',hybrid:'Model + data',reference:'Reference model'};
export const instruments=labs.flatMap(l=>l.items);
const modules={spin,soup,collision,molecule,bond,compass,atomic,microscope};
export const moduleOf=i=>Object.keys(modules).find(name=>modules[name].includes(i))||labOf(i).id;
export const byId=new Map(instruments.map(i=>[i.id,i]));
export const labOf=instrument=>labs.find(l=>l.items.includes(instrument));
export const urlOf=id=>'/genesis/?scene='+id;
const prepared=new Map();
export async function ready(id) {
  const scene=byId.get(id);
  if(!scene) throw Error('Unknown instrument “'+id+'”.');
  if(!prepared.has(id)) prepared.set(id, Promise.resolve(scene.prepare?.()));
  try{await prepared.get(id);}
  catch(e){prepared.delete(id);throw e;}
  return scene;
}

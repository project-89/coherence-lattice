/**
 * Entry points to controlled comparisons. The two tapes have the same clock,
 * seed, event order and dimensions. A pair is just a normal A/B notebook.
 * Labels describe the prepared starts only and drop away on the first edit.
 */
import {tapeFor,TRIAL_BUNDLE} from './engine.js';

const pair=(button,lead,labels,metric,change,options={})=>({
  button,lead,labels,metric,change,...options
});
export const comparisons={
  origin:pair('Try the reset','A touch lands at tick 42. Both tests put the hands back in step. In B we also match their links.',
    ['Keep links','Match links'],'trace',{equalize:true},{preset:5,view:'trace'}),
  witness:pair('Compare resets','At tick 72 every hand matches. Step forward once. Which copy can still tell that a wave passed?',
    ['Keep links','Reset links'],'phase',{erase:true},{view:'diff'}),
  fibres:pair('Leave a clock hidden','Both branches get the same tap at tick 24. Only A opens the family that no longer moves as one.',
    ['Open the family','Keep it folded'],'phase',{split:false},{preset:0}),
  frontier:pair('Hold the edge shut','Both see one touch. A makes room for its consequences. B keeps the edge closed. Pink marks disagreement with the full check.',
    ['Make room','Hold shut'],'misses',{boundary:'shut'},{view:'difference'}),
  handoff:pair('Trust the mean','Rewind to the first instant. In Measure, check the number of wrong decisions when a narrow seam hides inside the average.',
    ['Check the margin','Mean alone'],'maxError',{policy:'blind'},{preset:0}),
  healing:pair('Overload the link','Keep the starting error and direction fixed. Can the link still recover when the incoming disturbance grows?',
    ['Gentle drive','Overload'],'gap',{strain:1.8},{base:{drive:'constant',strain:.3,r:'7'}}),
  microscope:pair('Fold twice as far','Group the same fine wave into larger blocks. Can the series correction still preserve the decay rate?',
    ['4 across','8 across'],'seriesRatio',{block:'8'},{view:'decay'}),
  spin:pair('Cross the axes','Make two turns of the same size. Do they still commute when the axes meet at a right angle?',
    ['Parallel','Perpendicular'],'gap',{axes:90},{base:{axes:0},view:'routes'}),
  ranging:pair('Compare arrival times','Send a pulse between the same two sites. Look for a delay after disturbing the medium.',
    ['Quiet','Driven'],'live',{drive:14},{base:{drive:0}}),
  simplices:pair('Hold the couplings','Compare two recorded runs from the same start. Inspect the whole volume profile before judging the fit.',
    ['Adaptive','Fixed control'],'score',{arm:'frozen'}),
  afterglow:pair('Change the cooling','Keep the starting temperature. How far apart are the predictions after expansion?',
    ['Exponent 1','Exponent 1.0001'],'rms',{beta:1.0001},{view:'residuals'}),
  expansion:pair('Try a new ruler','Change the ruler in the prediction and leave every observed distance alone. Look for the cost across the entire sample.',
    ['147 Mpc','157 Mpc'],'chi',{ruler:157},{view:'pulls'}),
  horizon:pair('Split two light rays','Two incoming rays differ by just 0.002 horizon radii in offset. Follow one all the way out.',
    ['Offset 2.597','Offset 2.599'],'closest',{impact:2.599},{base:{impact:2.597},view:'paths'}),
  echoes:pair('Filter the echo','Give two hypothetical echoes the same starting amplitude. How much of each waveform survives?',
    ['Flat mirror','Thermal filter'],'surviving',{filter:'thermal'},{base:{filter:'flat'},view:'filter'}),
  soup:pair('Protect both windings','Both copies settle from the same disorder. Each suggests a fold. Pink marks every clock face whose winding would change.',
    ['Both checks','Spin alone'],'changes',{mask:'spin'},{view:'vortices'}),
  nuclei:pair('Change the walls','The same angular map sits over two recorded calculations. Which binding reading depends on the box?',
    ['Periodic','Fixed wall'],'saved',{boundary:'Dirichlet'},{base:{charge:'fine'}}),
  exclusion:pair('Let them share','Keep the lithium nucleus and grid. What happens to the outer orbital when both like-spin electrons may share a state?',
    ['Exclusion','Shared state'],'radius',{run:'Li32shared'}),
  flux:pair('Break one link','Can a cheap path still carry the required charge? Remove a single segment and check the endpoints.',
    ['Complete path','Broken path'],'mismatch',{broken:true}),
  atoms:pair('Compare screening','Look at the same element with and without the dielectric response. Compare each prediction with the reference value.',
    ['Adaptive','No screening'],'difference',{arm:'unscreened'},{view:'series'}),
  bonding:pair('Change the spin','Same nuclei, same distance. How does changing the spin state redistribute charge between them?',
    ['Singlet','Triplet'],'mid',{species:'triplet'}),
  reactions:pair('Freeze the links','The nuclei follow the same recorded path. Can a frozen observer locate the handover?',
    ['Adaptive','Fixed control'],'flux',{mode:'frozen'},{view:'links'}),
  torsion:pair('Reverse the scan','Read the constrained geometries from opposite ends. Compare the same angle when the two scans meet.',
    ['Flat to twisted','Twisted to flat'],'cost',{direction:'backward'}),
  'bond-clock':pair('Test the force','How close is close enough? Both hands settle until the energy looks right. A also checks the force before the nuclei move.',
    ['Both checks','Energy only'],'misses',{rule:'energy'},{preset:0,view:'audit'}),
  compass:pair('Test the force','Same aim, same energy. A checks the force as well. We chose this sensitive shot to see whether a shortcut could change the outgoing pair.',
    ['Energy + force','Energy only'],'exchange',{rule:'energy'},{preset:1,view:'flight'}),
  molecule:pair('Change the aim','Give the incoming atom the same energy twice. Shift its path a fifth of a Bohr radius in B. Can that decide who leaves together?',
    ['Offset 0.8 a₀','Offset 1.0 a₀'],'exchange',{impact:1},{preset:0}),
  collision:pair('Change the timing','The incoming atom and vibration have the same energy in both trials. The bond starts half a cycle apart. Who leaves together?',
    ['Phase 60°','Phase 240°'],'exchange',{phase:240},{preset:2}),
  tissue:pair('Remove the preference','Both sheets receive a turn at tick 350. Do the two regions survive without a pull toward opposite angles?',
    ['Two angles','No preference'],'contrast',{preference:false},{preset:0}),
  tidepool:pair('Silence the wake','Swimmers sense the same kind of water. In B they leave no wake. Can you predict when the paths will part?',
    ['With wakes','No wakes'],'distance',{wake:0},{preset:0}),
  organism:pair('Hold the links','Teach both bodies the same lesson. We withhold the outcome at the second encounter. Do both gates pull the same way?',
    ['Adaptive','Fixed control'],'pull',{frozen:true},{preset:0}),
  bells:pair('Strike together','Play the same two notes. Give their order room to matter in A and play both at once in B.',
    ['Separated','Together'],'echo',{gap:0}),
  histories:pair('Match the past','In each trial we probe two bodies. In B they experienced the same history. What response difference is left?',
    ['Opposite order','Same order'],'contrast',{twin:'matched'},{events:[{tick:12,id:'probe'}]}),
  fold:pair('Break the reflection','Change coordinates during a memory transfer. In B leave the stored operators behind. How far does recall move?',
    ['Full reflection','Input alone'],'residual',{frame:'partial'},{events:[{tick:8,id:'eight'},{tick:30,id:'wake'}]}),
  return:pair('Hold the readout','Use the same return window. Compare the cost of two controls for a body that retains its history.',
    ['Filter','Fixed control'],'gap',{control:'frozen'}),
  response:pair('Hold the links','Apply the same pulse to both rings. What changes when their links can no longer adapt?',
    ['Adaptive','Fixed control'],'rms',{fixed:true}),
  sequence:pair('Try a linear ring','Reverse two pulses in each experiment. Subtract the responses to single pulses. Does the difference survive?',
    ['Adaptive','Linear control'],'contrast',{rule:'linear'}),
  passive:pair('Swap the control','Read the same recordings against two different baselines. Can you still distinguish the states after subtraction?',
    ['Burst matched','Spectrum matched'],'wake',{control:'0'}),
  decoys:pair('Trust loops alone','Apply two decision rules to the same synthetic cases. How often does each mistake a decoy for a hit?',
    ['Full rule','Loops only'],'wrong',{complex:false,steering:false,order:false})
};
export function comparison(ins,seed,cursor=0) {
  const c=comparisons[ins.id];
  if(!c)throw Error('No prepared pair for this experiment.');
  const preset=ins.presets?.[c.preset];
  const initial={...preset?.params,...c.base};
  const spec={seed,cursor,initial,events:c.events||preset?.events||[]};
  return {format:TRIAL_BUNDLE,pair:ins.id,view:c.view||preset?.view,
    reference:tapeFor(ins,spec),
    trial:tapeFor(ins,{...spec,initial:{...initial,...c.change}})};
}
// Avoid claiming that arbitrary edited notebooks still have the same controls.
export function preparedPair(ins,row) {
  if(!row.reference||!row.trial||row.pair!==ins.id||!comparisons[ins.id])return null;
  const example=comparison(ins,row.trial.seed,row.trial.cursor);
  return ['reference','trial'].every(key=>{
    const actual=row[key], expected=example[key];
    return actual.seed===expected.seed&&!actual.carry
      &&Object.keys(expected.initial).every(k=>actual.initial?.[k]===expected.initial[k])
      &&JSON.stringify(actual.events)===JSON.stringify(expected.events);
  })?row.pair:null;
}

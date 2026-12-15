import {prepare} from '../scale/recovery.js';
import {init,step,event,measure,rows,end,contact,focus,phase} from './model.js';
import {renderer} from './renderer.js';
import {science} from './science.js';

function probe(s,p) {
  const {a,x,y,z}=focus(s,p);
  const block='Block '+[x,y,z].join(', ')+' · ';
  const note=s.out.d2!=null?'D2 ratio difference at tick '+s.archive.tick+' ≈ '+s.check.toExponential(2):
    s.mixed?'Mixed input. Inspect reconstruction loss.':s.alias?'Too few blocks per wave to fit its decay.':
    s.archive?'D2 comparison at tick '+s.archive.tick+'.':'Compare both rates to one for perfect agreement.';
  const show=g=>phase(g,a).toFixed(4);
  const mean=s.ref.r[a]>1e-15?show(s.ref):'undefined';
  return block+'Fine mean '+mean+' · Rigid '+show(s.rigid)+' · Kirchhoff '+show(s.series)+' rad. '+note;
}

export const microscope={
  id:'microscope',title:'Wave microscope',kind:'hybrid',accent:'#81efdc',
  rate:30,end,prepare,init,step,event,measure,rows,probe,renderer,science,
  camera:true,accepts:['pulse'],contact,
  question:'How long does a folded wave last?',
  lead:'Watch the orange fold fade, then tap a slope to turn the block or zoom inside.',
  beat(s) {
    if(s.out.undefinedMeans)return {lead:'Some blocks cancel. Their mean has no direction. Compare the losses instead.'};
    if(s.mixed){
      const last=s.jumps.at(-1);
      if(!last)return {lead:'Your 32 angles repeat across the cube. Turn a block to break that symmetry.'};
      if(last[1]==='refold'&&s.tick-last[0]<45)
        return {lead:'Both folds borrowed the current fine state. Watch for a new gap as they move.'};
      return {lead:'Zoom into a block or compare reconstruction errors in Decay & loss. Each plot has its own scale.'};
    }
    if(s.alias)return {lead:'There are too few blocks to fit this wave. Look for detail hidden inside each mean.'};
    return {};
  },
  point:'Tap the wave to select a block. Zoom in or choose Inside a block to inspect its individual hands.',
  views:[['wave','Wave microscope'],['block','Inside a block'],['decay','Decay & loss']],
  controls:[
    {id:'block',label:'Block size',options:['2','4','8'].map(x=>[x,x+' × '+x+' × '+x]),value:'4',restart:true,
      help:'The fine cube stays 32 sites wide. Both folds get one hand per block.'},
    {id:'mode',label:'Waves across the cube',options:['1','2','3','4','8'].map(x=>[x,x]),value:'1',restart:true,
      help:'Add shorter waves. The rate fit needs more than two blocks per wave. A transferred signal replaces the cosine.'},
    {id:'layer',label:'Fine layer',min:0,max:31,step:1,value:15,
      help:'Move the visible slice through the cube. A turn affects the whole block crossing this layer.'},
    {id:'amplitude',label:'Initial bend',min:.02,max:1.5,step:.01,unit:' rad',value:.12,restart:true,
      help:'A larger angle tests where the small-wave prediction ceases to work. Only used for cosine launches.'},
    {id:'turn',label:'Turn by',min:-2.5,max:2.5,step:.05,unit:' rad',value:1,advanced:true,
      help:'The next turn adds this angle to all the fine hands in one block and to both representatives.'},
    {id:'group',label:'Link response',options:[['U1','U(1) · circle'],['SU2','SU(2) · great circle']],value:'U1',advanced:true,restart:true,
      help:'Switch the Bessel response. All motions remain on a single circle.'},
    {id:'frozen',label:'Freeze links · control',value:false,restart:true,advanced:true,
      help:'Keep stiffness at its initial value in all three runs. Hands can still turn.'}
  ],
  actions:[
    {id:'turn',label:'Turn block',help:'Rotate the selected block equally in the three cubes. This ends the single-wave fit.'},
    {id:'refold',label:'Refold',help:'Copy current fine means and stiffnesses into both folds, resetting their phase gaps and ending the wave fit.'},
    {id:'patch',label:'Turn 8³ patch',advanced:true,help:'Rotate the aligned cube of eight sites per side containing your selected hand. Keeps the same fine input across different block sizes.'}
  ],
  metrics:{
    rigidGap:['Rigid gap',' rad',5,'Root mean square angle from each rigid hand to the current fine block mean. Blank if a mean has no direction.'],
    seriesGap:['Kirchhoff gap',' rad',5,'The same phase error for the fold that shares a turn across the whole path.'],
    unresolved:['Hidden detail','',5,'Best possible RMS chord distance from fine hands to one unit hand per block. Even the exact mean loses this much.'],
    rigidLoss:['Rigid loss','',5,'RMS straight-line distance from fine hands to their rigid representative, including hidden detail.'],
    seriesLoss:['Kirchhoff loss','',5,'RMS straight-line distance from fine hands to their series representative, including hidden detail.'],
    fineFraction:['Fine wave left','',4,'Remaining fraction of the original cosine. The three fits require an uninterrupted resolved wave.'],
    rigidFraction:['Rigid wave left','',4,'Rigid cosine amplitude divided by its own initial amplitude.'],
    seriesFraction:['Kirchhoff wave left','',4,'Series cosine amplitude divided by its own initial amplitude.'],
    fineRate:['Fine decay rate','',6,'Negative log of the fine amplitude fraction divided by elapsed time.'],
    rigidRatio:['Rigid rate ÷ fine','×',4,'Above one means the rigid wave disappears faster. Blank when the fit is unavailable.'],
    seriesRatio:['Kirchhoff rate ÷ fine','×',4,'Below one means the series wave lasts longer. Blank when the fit is unavailable.'],
    rigidLinear:['Rigid prediction','×',4,'Small-wave rate ratio b times S, assuming uniform positive stiffness.'],
    seriesLinear:['Kirchhoff prediction','×',4,'Small-wave rate ratio S for the same uniform medium.'],
    d2:['D2 discrepancy','',14,'Larger absolute difference between the two fitted rate ratios and the archived D2 values at the designated tick.'],
    undefinedMeans:['Undefined means','',0,'Blocks with mean length at most 10⁻¹⁵. Their phase gaps are undefined. At folding, they receive the unit hand at zero angle.'],
    time:['Model time','',2,'Each tick integrates 0.02 model units.'],
    order:['Selected order','',6,'Length of the live fine mean inside the selected block.'],
    fineK:['Fine link','',6,'Stiffness of the fine bond along positive x at the selected point.'],
    inside:['Kirchhoff interior','',6,'Evolving interior stiffness of this representative.'],
    face:['Kirchhoff face','',6,'Evolving mean stiffness per crossing link on the positive x face.'],
    coarse:['Hands per fold','',0,'One representative per block. The reference still represents all 32³ sites.']
  },
  steps:[
    {title:'Follow a fading crest',try:'Watch the orange squares and mint rings against the fine line below the wave. Open Decay & loss.',notice:'Height shows phase. Percentages show how much of each launch wave remains. The rigid fold flattens early. The Kirchhoff fold lets the interior bend too.'},
    {title:'Go inside a point',try:'Tap a slope and zoom in. Turn the block. Move Fine layer through it.',notice:'The fan magnifies all the angles. A turn breaks the symmetry between layers. Links crossing all six faces pull the hands apart. Decay & loss now compares reconstruction errors.'},
    {title:'Disturb equal volumes',try:'Compare two block sizes. Select Both, then Turn 8³ patch in Controls.',notice:'Turning a single block reaches more sites at a larger block size. The 8³ patch always reaches the same 512 fine hands when both selections match.'},
    {title:'Borrow the answer',try:'Press Refold. Compare both phase gaps with Hidden detail.',notice:'Both folds start again from the current fine state. Copying removes the directional gap at that instant. A single hand still cannot express every angle inside.'},
    {title:'Hide a wave',try:'Choose The missing wave and rewind to tick zero.',notice:'The fine row bends back and forth inside every block. The folded hands agree on a flat line. An accurate mean can hide the whole wave.'}
  ],
  presets:[
    {title:'The D2 wave',params:{block:'4'},view:'decay',try:'Run to tick 299. Read D2 discrepancy in Measure.',notice:'A perfect rate ratio would be one. The rigid wave fades too fast. Kirchhoff removes most of the excess.'},
    {title:'Eight sites across',params:{block:'8'},try:'Watch the crest with just four blocks per wave.',notice:'The series wave lasts too long. The discrete spacing still matters.'},
    {title:'When rigid comes closer',params:{mode:'3',block:'4',amplitude:1.5},try:'Compare phase gaps at tick 80. Repeat with Initial bend at 0.12 radians.',notice:'At the larger bend, the rigid fold is closer at this instant. Reducing the bend reverses the ranking.'},
    {title:'The missing wave',params:{mode:'4',block:'8',amplitude:.9},try:'Pause or rewind to inspect the launch.',notice:'Each block covers one full wave. Its mean direction conceals the fine oscillation.'},
    {title:'A local turn',params:{block:'4',turn:1.5},events:[{id:'turn',tick:45}],view:'block',try:'Step across tick 45, then open the wave view.',notice:'All three models get the same turn. Only the fine cube can feel the initial difference between its centre and its surface.'},
    {title:'Frozen comparison',params:{block:'4',frozen:true},view:'decay',try:'Compare with The D2 wave at the same tick.',notice:'A small wave barely moves the links. The rigid overshoot persists in the frozen control.'}
  ]
};
export default [microscope];

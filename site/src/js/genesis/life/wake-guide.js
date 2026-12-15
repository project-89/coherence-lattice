import {forecastProofs} from '../world/cone.js';

const waterLaws=['field_projections','chart_step','link_envelope','bessel_envelope','chord_envelope'];

export const wakeProofs=[
  ['read_after_wait','Can a hidden difference reappear?','Take an edge that was stronger in one pool. After any finite aligned wait, a quarter turn at one end makes the other end advance farther in that pool. This uses the exact response.'],
  ['first_difference','Which part of the past matters?','When angles and free speeds agree, the first difference in motion is a sum of old link differences weighted by the sine of each angle gap. Opposing terms can cancel.'],
  ['flat_step','Level the clocks','With all hands at one angle, every pull is zero, whatever the link strengths. The clocks still turn.'],
  ['flat_wait','Wait in silence','With common free speed, the same angle convention and no new kicks, all hands stay together, even if the links change on every step.'],
  ['aligned_band','Keep each bond in range','The exact aligned update maps strengths between zero and four back into the same band.'],
  ['aligned_gap','Order survives one step','Foundation’s increasing circular response bounds how fast two different strengths can approach each other during an aligned tick.'],
  ['finite_wait','Wait longer','In real arithmetic the initial gap times 0.9935 raised to the number of silent ticks is a positive lower bound. It can be too small to detect on a computer.'],
  ['quarter_probe','Read just one edge','Turn one clock by a quarter. At a direct neighbour every other pull vanishes. The first contrast reads that edge before its update.'],
  ['quiet_neighbourhood','Check the rest of the pool','Away from the probe and its neighbours, there is no difference in the first step. Later the wave can travel.'],
  ['probe_margin','How large can the signal be?','At this time step an edge in the stated band gives a contrast no greater than 0.16 radians. This is strictly less than a half turn.'],
  ['unique_short_arc','Cross the angle seam','An angular difference smaller than half a turn has a unique representative in the principal interval.']
].map(([name,title,note])=>({repo:'genesis',file:'Wake.lean',decl:'Genesis.Wake.'+name,title,note,group:'After the swimmers'}))
  .concat(forecastProofs.filter(p=>waterLaws.includes(p.decl.split('.').at(-1))).map(p=>({...p,group:'The water rule'})));

export const wakeEquations=[
  {
    tex:String.raw`[[gap|\Delta K_n]] \ge [[shrink|0.9935]]^{[[wait|n]]}\,[[prior|\Delta K_0]]`,
    terms:{
      gap:['Remaining link gap','delta K sub n','The stronger link minus the weaker one after waiting, with all clocks in step.','state'],
      shrink:['Smallest retained fraction','zero point nine nine three five','One minus the step size times the learning speed divided by four. Alignment adds a response that increases with link strength.','param'],
      wait:['Silent steps','n','The number of updates since the angles and rates were made uniform. No new disturbances are allowed.','op'],
      prior:['Starting link gap','delta K sub zero','A positive difference on the same edge of two pools at the start of the wait.','struct']
    },
    note:'Equal angles hide the links. They still change. This lower bound uses the exact circular response in real arithmetic. It does not promise indefinite numerical memory.'
  },{
    tex:String.raw`[[signal|\Delta\theta_i^{+}]]=[[step|h]]\,[[edge|\Delta K_{iq}]]\,\sin([[poke|\pi/2]])`,
    terms:{
      signal:['First response','delta theta i plus','How far the live neighbour leads its twin one step after the turn. A negative value means it trails.','state'],
      step:['One tick','h','The step size is 0.04.','param'],
      edge:['Old link difference','delta K i q','Live minus twin strength on the bond to the turned site q, just before the step.','struct'],
      poke:['A quarter turn','pi over two','Tip just one hand forward this far in each pool. Its sine is one. All the other hands around this receiver agree.','op']
    },
    note:'Predict the four neighbours before advancing. The turned site feels all four pulls. Every more distant site should show zero difference on this tick.'
  },{
    tex:String.raw`[[charge|w]]=\frac{1}{[[turn|2\pi]]}[[walk|\sum_{\square}]] [[arc|\mathrm{wrap}(\theta_j-\theta_i)]]`,
    terms:{
      charge:['Phase winding','w','A signed count of full turns made going once around one square of clocks.','state'],
      turn:['One complete turn','two pi','Divide radians by a whole turn to count revolutions.','param'],
      walk:['Walk a square','sum around the square','Visit the four edges clockwise in grid coordinates, including across a wrap.','struct'],
      arc:['Short arc','wrap of theta j minus theta i','Take the signed shortest turn from one angle to the next. Half turns have ambiguous direction.','op']
    },
    note:'This diagnostic counts windings of phase, not spinning water or living bodies. Squares within 10⁻¹⁰ radians of an ambiguous edge are counted separately.'
  }
];

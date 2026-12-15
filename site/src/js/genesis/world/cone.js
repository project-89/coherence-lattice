/**
 * A forward question on the very same sheet as the folding lens.
 *
 * At issue time only, cover a square and its dependency neighbourhood by
 * one arc of phases and one interval of free speeds. With a convex Euler
 * step these intervals enclose the answer on a successively smaller square.
 * At expiry read the audit field. No fine value between these two moments
 * is available to the predictor. An intervention can withdraw an answer,
 * never replace it with a better one.
 */
import {DT,wrap} from './field.js';
import {side} from './optics.js';

const count=side*side, eps=1e-10;
const bytes=()=>new Uint8Array(count);
const floats=()=>new Float64Array(count);
const col=i=>i%side, row=i=>Math.floor(i/side);

// Square halos over-cover the diamond of a nearest-neighbour update. The
// smallest eligible sheet is 96 x 96, leaving 16 clocks around the window.
function enclosure(f,ox,oy,w,n) {
  const anchor=f.phase[ox+oy*f.w];
  let a=0,b=0,u=Infinity,v=-Infinity;
  for(let y=oy-n;y<oy+w+n;y++){
    for(let i=ox-n+y*f.w,end=i+w+n*2;i<end;i++){
      const d=wrap(f.phase[i]-anchor);
      a=Math.min(a,d);
      b=Math.max(b,d);
      u=Math.min(u,f.speed[i]);
      v=Math.max(v,f.speed[i]);
    }
  }
  const lo=a+n*DT*u,hi=b+n*DT*v;
  return {center:wrap(anchor+.5*(lo+hi)),radius:.5*(hi-lo),spread:b-a,slow:u,fast:v};
}

function guess(f,ox,oy,w,n) {
  let x=0,y=0,rate=0;
  for(let j=oy;j<oy+w;j++){
    for(let i=ox+j*f.w,end=i+w;i<end;i++){
      x+=Math.cos(f.phase[i]);
      y+=Math.sin(f.phase[i]);
      rate+=f.speed[i];
    }
  }
  // The deliberately naive baseline treats a vanishing resultant as angle
  // zero and extrapolates a single hand. It makes a call at every site.
  const phase=Math.hypot(x,y)<eps?0:Math.atan2(y,x);
  return Math.sin(phase+n*DT*rate/(w*w));
}

function formPrediction(f,lens,p) {
  const n=p.look,limit=+p.foldSize;
  if(lens.x<n||lens.y<n||lens.x+side+n>f.w||lens.y+side+n>f.h)
    throw Error('The sheet needs a wider border for this forecast.');
  const r={start:f.t,due:f.t+n,level:p.waterline,limit,look:n,
    offered:0,groups:0,withheld:bytes(),width:bytes(),height:floats(),radius:floats(),
    spread:floats(),slow:floats(),fast:floats(),blind:floats(),truth:null,
    withdrawn:0,failures:null,naiveFailures:null,
    // Copy this window for comparison. Only measured values at issue and
    // at expiry are retained. All time-dependent inputs have their own tape.
    before:lens.levels[0].y.slice()};
  function tile(x,y,w) {
    if(w===limit){
      const value=guess(f,lens.x+x,lens.y+y,w,n);
      for(let j=y;j<y+w;j++)r.blind.fill(value,j*side+x,j*side+x+w);
    }
    let bounds,pass=false;
    if(w<=limit){
      bounds=enclosure(f,lens.x+x,lens.y+y,w,n);
      pass=2*bounds.radius+eps<Math.PI &&
        Math.abs(Math.sin(bounds.center)-r.level)>bounds.radius+eps;
    }
    if(!pass&&w>1){
      const h=w>>1;
      tile(x,y,h);tile(x+h,y,h);tile(x,y+h,h);tile(x+h,y+h,h);
      return;
    }
    if(pass){r.offered+=w*w;r.groups++;}
    for(let j=y;j<y+w;j++){
      const i=j*side+x;
      r.width.fill(pass?w:0,i,i+w);
      r.height.fill(Math.sin(bounds.center),i,i+w);
      for(const key of ['radius','spread','slow','fast'])r[key].fill(bounds[key],i,i+w);
    }
  }
  tile(0,0,side);
  return r;
}

// Inputs apply after the step on their recorded tick. An intervention can
// reach at most one new neighbour on each subsequent Euler step. Remove the
// enclosing square rather than infer which effects will actually cancel.
export function interrupt(s,index,brush=0) {
  const r=s.forecast;
  if(!r||s.f.t>r.due)return;
  const d=r.due-s.f.t+Math.ceil(brush);
  const x=index%s.f.w-s.lens.x,y=Math.floor(index/s.f.w)-s.lens.y;
  for(let v=Math.max(0,y-d);v<=Math.min(side-1,y+d);v++){
    for(let u=Math.max(0,x-d);u<=Math.min(side-1,x+d);u++){
      const k=v*side+u;
      if(r.width[k]&&!r.withheld[k]){r.withheld[k]=1;r.withdrawn++;}
    }
  }
}

export function issue(s,p) {
  if(!s.lens)return;
  s.forecast=formPrediction(s.f,s.lens,p);
  // The ring couples distant sites. They are outside the four-neighbour
  // theorem, so its ports are potential inputs regardless of switch state.
  if(s.ear)for(const site of s.ear.ports)interrupt(s,site);
}

export function checkFuture(s) {
  const r=s.forecast;
  if(!r||s.f.t!==r.due)return;
  r.truth=s.lens.levels[0].y.slice();
  let failures=0,naive=0;
  for(let i=0;i<count;i++){
    const above=r.truth[i]>r.level;
    if(r.width[i]&&!r.withheld[i]&&above!==(r.height[i]>r.level))failures++;
    if(above!==(r.blind[i]>r.level))naive++;
  }
  r.failures=failures;
  r.naiveFailures=naive;
}

export function futureRows(s) {
  const r=s.forecast;
  const columns=['issued','target','window_x','window_y','waterline','height_at_issue','height_at_target',
    'tile_width','initial_arc_width','low_speed','high_speed','height_prediction','radius','issued_above',
    'withdrawn','wrong','blind_height','blind_wrong'];
  const rows=[];
  if(r)for(let i=0;i<count;i++){
    const actual=r.truth?.[i]??null;
    const above=r.height[i]>r.level;
    const correct=actual==null?null:(actual>r.level)===above;
    rows.push([r.start,r.due,col(i),row(i),r.level,r.before[i],actual,
      r.width[i],r.spread[i],r.slow[i],r.fast[i],r.height[i],r.radius[i],
      r.width[i]?+above:null,r.withheld[i],
      !r.width[i]||r.withheld[i]||correct==null?null:+!correct,r.blind[i],
      actual==null?null:+((actual>r.level)!==(r.blind[i]>r.level))]);
  }
  return {columns,rows};
}
export const futureMeasures={
  due:['Prediction due','tick',0,'At this tick the full calculation is compared with the stored forecast. Later motion leaves this reading intact.'],
  issued:['Forecasts made','',0,'Number of clock tips covered by a strict phase and height margin when this forecast was made.'],
  predictions:['Groups predicting','',0,'Each accepted square predicts a common sign. This includes successful single-site bounds.'],
  withdrawn:['Exposed to input','',0,'Issued answers withdrawn because a listener or a kick could have reached them by the deadline.'],
  covered:['Still covered','%',2,'Fraction of all 4,096 sites with an issued prediction that remains in force.'],
  missed:['Wrong forecasts','',0,'Disagreements among predictions still in force at expiry. Read the coverage too. At zero coverage no claim was tested.'],
  blindMissed:['Mean-only errors','',0,'Wrong height decisions out of 4,096 if each largest tile extrapolates just its mean direction at its mean free speed.']
};
export function futureRead(r){
  return {
    due:r?.due??null,issued:r?.offered??null,predictions:r?.groups??null,
    withdrawn:r?.withdrawn??null,covered:r?(r.offered-r.withdrawn)*100/count:null,
    missed:r?.failures??null,blindMissed:r?.naiveFailures??null
  };
}
export const forecastLaw={
  tex:String.raw`[[reach|\theta_i(n)]]\in \left[ [[base|a]]+[[t|nh]][[low|u]],\; [[top|b]]+[[t|nh]][[high|v]]\right]`,
  terms:{
    reach:['A future hand','theta sub i of n','An unwrapped angle of any clock inside the target square, after the chosen number of steps.','state'],
    base:['Earliest angle','a','Lowest starting angle across the square and all the neighbours that could reach it in time. Choose one continuous arc.','struct'],
    t:['Elapsed time','n times h','Number of steps ahead times the duration of one step. Here one step lasts 0.04 model units.','param'],
    low:['Slowest rate','u','Smallest free turning speed in the starting patch and its neighbourhood.','param'],
    top:['Latest angle','b','Highest starting angle in that same neighbourhood, using the same arc.','struct'],
    high:['Fastest rate','v','Largest free turning speed in the starting patch and its neighbourhood.','param']
  },
  note:'Inside a half turn, each neighbour pulls toward its own angle. For sufficiently small steps the pull keeps the group within the old arc before the free motion. Add the slowest and fastest free advances. Drop one ring of the border and repeat.'
};
export function forecastNote(s) {
  const r=s.forecast;
  if(!r)return 'Choose Predict to issue a new forecast. The sheet will keep all of its clocks.';
  const i=s.lens.focus, width=r.width[i];
  const status=r.withheld[i]?'Withdrawn. A new signal could reach this clock.':
    width?'A '+width+' × '+width+' group predicts '+(r.height[i]>r.level?'above.':'on or below.'):
      'Even the single clock needs a closer look.';
  return 'Tick '+r.start+' → '+r.due+' · line '+r.level+'. '+status+
    ' Radius '+r.radius[i].toFixed(3)+' rad. '+(r.truth?'The right-hand sample is held at the target tick.':'The forecast is fixed while the sheet evolves.');
}

const steps=[
  ['chart_forecast','The forecast','If the neighbourhood fits a safe arc and the middle height clears the line, every covered tip gives the predicted answer at the deadline. Stored phases may cross a full turn.'],
  ['phase_enclosure','Narrow the neighbourhood','Each step sheds one outer layer. Only the range of natural speeds needs to widen the enclosing arc.'],
  ['forecast_sign','Read the final square','Apply the enclosure at the target time and compare every remaining clock with the same predicted height.'],
  ['midpoint_sign','Check the margin','Moving one radian can change height by at most one. Half the arc width is therefore a safe height allowance.'],
  ['euler_bounds','Move one clock','Within a half turn, nonnegative pulls whose step weights sum to at most one keep a hand inside the old interval before adding its free motion.'],
  ['sine_bounds','Which way is the pull?','Within a half turn, sine pulls toward the neighbour and cannot move a hand farther than the angular gap.'],
  ['field_projections','Compute a difference','The two Cartesian components of each tip recover both the sine and cosine of the angle difference in exact arithmetic.'],
  ['chart_step','Move the cut','Adding a whole number of turns independently to each starting angle commutes with a single local update.'],
  ['chart_evolution','Keep the same cut','The complete evolution on the neighbourhood can use that choice of turns at every time.'],
  ['slice_subset','Keep the border','A future site in the calculation must also belong to every earlier slice of its neighbourhood.'],
  ['link_envelope','Bound one link','A link in the interval from zero through four stays in it after an adaptive step, subject to the response bounds.'],
  ['link_history','Keep it bounded','Apply the link bound through the required history. The alignments can change every time.'],
  ['square_budget','How strong is a pull?','At most four neighbours, links at most four, step size 0.04. Together their step weight is at most 0.64.'],
  ['square_evolution','Put the sheet together','Under the response envelope and local update, the shrinking neighbourhood has the required nonnegative, bounded link weights.']
];
const response=[
  ['bessel_envelope','The actual response law','Foundation proves that the circular Bessel ratio is between zero and the smaller of one and half the link strength for nonnegative links.'],
  ['chord_envelope','Between two samples','A straight line between two exact response samples stays within both bounds. Rounding and table evaluation need separate checks.'],
  ['exact_sampled','No interpolation needed','An exact value is also a valid chord with coincident endpoints.'],
  ['living_evolution','Use the living law','Exact Bessel samples or their linear interpolations supply the response condition for the adaptive sheet.']
];
export const forecastProofs=[...steps,...response].map(([name,title,note],i)=>({
  decl:'Genesis.Cone.'+name,title,note,group:'Predicting a wave',repo:'genesis',
  file:i<steps.length?'Cone.lean':'Response.lean'
}));
export const futureMethod='Freeze the chosen waterline. In each candidate tile, include a border one clock wide for every future step. Unwrap that patch around one hand. Enclose its initial angles and speeds, then predict an interval using the slowest and fastest free motion. Accept only an interval narrower than half a turn whose midpoint height clears the line by more than the angular half-width. A numerical buffer of 10⁻¹⁰ makes both tests stricter. Try smaller squares where a test fails. Leave a site open if even its own bound fails. A touch or listener port withdraws predictions within a square of possible influence. At the deadline the original grid supplies the comparison. The control advances the direction of each largest tile at its mean free rate, assigning zero angle to a resultant below 10⁻¹⁰. It always answers. Neither method reduces the number of clocks evolving in the reference world.';

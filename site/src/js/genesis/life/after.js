// One continuous tape. Every interruption has the same tick in the three
// tests, including the reintroduction of the two passive readers.
const set=(tick,key,value)=>({tick,id:'param',key,value});
function withdrawal({erase=false,blind=false}={}) {
  return [
    set(100,'sense',0),set(136,'steer',0),set(172,'propel',false),set(210,'wake',0),
    {tick:236,id:'lift'},{tick:270,id:'align'},
    ...(erase?[{tick:290,id:'match'}]:[]),
    {tick:310,id:'probe'},
    set(312,'sense',blind?0:1.2),set(312,'steer',1.6),set(312,'propel',true),
    {tick:312,id:'listen'}
  ];
}

export const afterStarts=[
  {title:'After the swimmers',events:withdrawal(),view:'tracks',
    try:'Take away sensing, steering, forward motion, wakes and finally every swimmer. Test what the water kept.',
    notice:'At tick 270 the hands and free speeds match. At 310 one hand turns in each pool. Inspect Four neighbours at 311 and Split paths after 312.'},
  {title:'Erase the link difference',events:withdrawal({erase:true}),view:'tracks',
    try:'Repeat the same test. During the quiet wait, copy all the links across too.',
    notice:'The response and the path gap should now vanish. Neither of the new swimmers sends a wake.'},
  {title:'Readers without sensing',events:withdrawal({blind:true}),view:'tracks',
    try:'Keep the old links. Cut the connection from the water to both newcomers.',
    notice:'Water can still differ after the test. Without sensing, the two new paths should agree.'},
  {title:'Nothing but clocks',params:{start:'noise'},view:'vortices',
    try:'Start without bodies, painted waves or a spread of speeds. Each clock points in a random direction.',
    notice:'Find a mint and a gold winding. How many remain after the hands have had time to pull on one another?'},
  {title:'A perfectly quiet pool',params:{start:'flat'},view:'water',
    try:'Give every clock the same angle and pace. Watch the water links change in Measure.',
    notice:'The common hand keeps turning. The exact symmetry gives no clock a reason to break away. Tap to break it yourself.'}
];

const fmt=x=>x===0?'0':Math.abs(x)<.0001?x.toExponential(2):String(+x.toPrecision(4));
export function afterReport(s){
  const test=s.test;
  if(s.readers!==null)return 'Two fresh readers since tick '+s.readers+'. Neither sends a wake. Their left tips started one grid step east of '+(s.test?'the test site.':'the centre.');
  if(test){
    const waiting=test.peak===null;
    return (waiting?'Predicted for tick ':'Measured at tick ')+(test.at+1)+' · '+
      test.readings.map(r=>r.name+' '+fmt(waiting?r.predicted:r.actual)).join(' · ')+
      ' rad'+(waiting?'. Advance one step to test.':'. Largest prediction error '+fmt(test.residual)+' rad.');
  }
  if(s.flat)return 'All phases and free speeds matched at tick '+s.flat.at+
    '. The starting link gap was '+fmt(s.flat.links)+'. Both pools continue to adapt.';
  return (s.removed?'Swimmers removed at tick '+s.removed+'.':'No swimmers in either pool.')+
    ' Tap the field to stir both pools. Level the clocks to isolate the links.';
}

export function afterBeat(s,p,view){
  if(s.readers!==null)return {
    question:'Can a newcomer feel the past?',
    lead:p.sense===0?'Both new swimmers are blind. Any separation of their paths would break the control.':
      'Two fresh swimmers start alike. They sense the water and leave no wakes. Split paths measures even a very small difference in position.'
  };
  if(s.test)return {
    ...(s.test.peak===null?{label:'Advance once',seek:s.t+1}:{label:'Send two readers',action:'listen'}),
    question:s.test.peak===null?'Which clock will answer?':'Did the water keep a trace?',
    lead:s.test.peak===null?'The four predictions use the old links. Take one step to compare them with the water.':
      s.test.peak===0?'No difference at these four edges. Try another site or put two identical readers into the water.':
      'Only the links differed when the hands were turned. Can that difference reach the path of a new swimmer?'
  };
  if(s.flat)return {
    question:'Can identical waves hide different histories?',
    lead:s.flat.links===0?'The links agree too. Test one clock. Its four neighbours should turn exactly like their twins.':
      'Every hand now agrees. The links keep changing. Tap a site or test the centre. Try Wake in the links to find a bright thread.'
  };
  if(s.removed===0&&!s.priorPulses)return {
    question:view==='vortices'?'Where do the hands make a full turn?':'What can clocks do on their own?',
    lead:(s.carried?'A pulse from the previous room sets one row. ':p.start==='flat'?'Every hand starts in step. ':p.start==='noise'?'Only the starting angles are random. ':'The water keeps its starting pattern. ')+
      (view==='vortices'?'Follow four hands around a square. Mint and gold mark opposite windings of phase.':'No bodies, steering or wakes. Stir the water, or let it turn undisturbed.')
  };
  return {
    question:'What stays when the swimmers leave?',
    lead:view==='echo'?'Each thread compares the same link in two pools. Clear the waves but keep these links. Will the water still respond differently?':
      'Both pools keep running without swimmers. Level their clocks to erase every difference in angle and free speed.'
  };
}

export const afterMetrics={
  bodies:['Swimmers','',0,'Number of swimmers in each pool now. A blank path gap means there is no pair to compare.'],
  linkGap:['Link gap','',7,'Root mean square difference between live and twin strengths across all east and south links, including both seams.'],
  flatGap:['At levelling','',7,'Link gap when the clocks were last levelled, or zero after a subsequent match during the wait.'],
  peak:['First reply',' rad',9,'Largest absolute live minus twin response at a direct neighbour on the first step after the quarter turn.'],
  residual:['Prediction error',' rad',12,'Largest absolute difference between the four first replies and their old-link predictions. Inspect Four neighbours for the individual readings.'],
  outside:['Beyond one link',' rad',12,'Largest absolute phase difference on the first step outside the turned clock and its four neighbours.'],
  positive:['Positive turns','',0,'Squares that gain one full turn of phase on a clockwise walk in live grid coordinates.'],
  negative:['Negative turns','',0,'Squares that lose one full turn of phase on the same walk.'],
  ambiguous:['Unresolved','',0,'Squares skipped because an edge lies within 10⁻¹⁰ radians of a half turn.']
};

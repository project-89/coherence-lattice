import {critical,beacon,traceRay,photonRadius,crossingTime} from '../../physics/black-holes-model.js';
import {clamp,tau,mix,proof,resize,ground,glow,line,light,dot,label,paper,ice,gold,rose,dim,grid,ink} from './shared.js';
import {camera,diskIntersection} from './lens.js';
import {cameraView} from './camera.js';

const coords=64,msPerSolar=2*4.925490948e-3;
function trajectory(b){
  if(b>0)return traceRay(b);
  // The angular chart degenerates for radial light. Parameterize by
  // radius so that the zero-offset path still has a moving marker.
  return {outcome:'capture',closest:1,deflection:null,
    points:Array.from({length:391},(_,i)=>{
      const r=40-i/10;
      return {x:-r,y:0,phi:0,u:1/r};
    })};
}
const aim=(s,x,y,mark=true)=>{
  let b=Math.hypot(x,y);
  if(Math.abs(b-critical)<1e-9)b=critical;
  const ray=trajectory(b);
  Object.assign(s,{x,y,b,mark,launch:s.t,outcome:ray.outcome,closest:ray.closest,bend:ray.deflection});
};
const packet=s=>beacon(s.fall);
function gas(s,p,tilt) {
  const hit=p.emission==='sky'?null:diskIntersection(s.x,s.y,tilt).hits[0];
  return {radius:hit?.r??null,shift:!hit?null:p.emission==='even'?1:hit.shift};
}
function annotate(c,s,p,opts){
  const {w,h,shift,tilt}=opts;
  if(!s.mark&&!shift)return;
  const hit=gas(s,p,tilt);
  const message=!s.mark&&p.emission==='shifted'?'Red · lower frequency      Blue · higher':
    !s.mark&&p.emission==='even'?'Uniform frequency   1.000 ×':
    p.emission==='sky'?'Sky only':hit.radius===null?'No disk crossing':
    'First hit   '+hit.radius.toFixed(2)+' rₛ     ·     Frequency   '+hit.shift.toFixed(3)+' ×';
  const grad=c.createLinearGradient(0,h-46,0,h);
  grad.addColorStop(0,'#02071500');grad.addColorStop(1,'#020715ea');
  c.fillStyle=grad;c.fillRect(0,h-46,w,46);
  c.save();c.shadowColor=ink;c.shadowBlur=3;
  label(c,w/2,h-17,message,paper,w<450?10:12);
  c.restore();
}
const origin=(w,h)=>[w*.5,h*.5];
function pathUnit(w,h,b,zoom) {
  return Math.min(w/10,h/(2.35*Math.max(3.4,b)))*zoom;
}

function paths(c,s,info,ray,family) {
  const {width:w,height:h,zoom=1}=info;
  const [x,y]=origin(w,h),u=pathUnit(w,h,s.b,zoom);
  const xy=p=>[x+p.x*u,y+(s.y>0?-1:1)*p.y*u];
  ground(c,w,h,s.seed);
  glow(c,x,y,3.65*u,'#3753a46b');
  for(let j=0;j<36;j++){
    const a=tau*j/36;
    line(c,[[x+u*Math.cos(a),y+u*Math.sin(a)],[x+u*6*Math.cos(a),y+u*6*Math.sin(a)]],'#82aeec12');
  }
  for(let j=2;j<10;j++)dot(c,x,y,u*j,'#89c7ff19',.9);
  for(const r of family) {
    line(c,r.points.map(xy),r.outcome==='escape'?'#68bfea66':'#f5976d59',.9);
  }
  c.setLineDash([2,4]);dot(c,x,y,u*photonRadius,ice,.9);c.setLineDash([]);
  glow(c,x,y,u*1.3,'#ff7b52cc');
  dot(c,x,y,u,'#010208');dot(c,x,y,u,gold,1.1);
  const points=ray.points.map(xy);
  const colour=s.outcome==='capture'?rose:s.outcome==='critical'?gold:ice;
  for(const [width,alpha] of [[15,'0c'],[6,'2f'],[1.8,'ff']])line(c,points,colour+alpha,width);
  const visible=points.filter(([px,py])=>px>=0&&px<=w&&py>=0&&py<=h);
  if(visible.length) {
    const i=Math.floor(((s.t-s.launch)%180)/180*visible.length);
    for(let k=Math.min(i,14);k>=0;k--){
      const [px,py]=visible[i-k];
      dot(c,px,py,3-.16*k,colour+'88');
    }
    light(c,...visible[i],3.5,colour);
  }
  if(u>33)label(c,x,y,'Horizon',dim,11);
  if(u>23)label(c,x,y+u*photonRadius+14,'Photon orbit',ice,11);
}

// Both rows have one common scale. The shading is interpolated only for
// reading. Dot positions are evaluations at equal emitter intervals.
function timeline(w,h) {
  return {start:w*.09,end:w*.91,scale:.82*w/21,sent:h*.49,arrived:h*.78};
}
// The two rows share an axis in r_s/c. Invert the selected clock so a
// tap on either member of a flash pair selects the same emission.
export function pickClock(x,y) {
  const {start,scale,sent,arrived}=timeline(1,1);
  const t=(x-start)/scale;
  if(y<(sent+arrived)/2)return t>=crossingTime-1e-12?1:clamp(t/crossingTime);
  if(t<=0)return 0;
  let a=0,b=1;
  for(let i=0;i<48;i++){
    const m=(a+b)*.5;
    if(beacon(m).arrival<t)a=m;
    else b=m;
  }
  return (a+b)*.5;
}
function clocks(c,s,p,{width:w,height:h}) {
  const {start,end,scale,sent,arrived}=timeline(w,h);
  ground(c,w,h,s.seed);
  const data=packet(s);
  const size=Math.min(.135*h,w*.075);
  const x=w*.835,y=.206*h;
  const ruler=Math.min((x-w*.12)/4,size);
  glow(c,x,y,ruler*1.75,'#f27b3edb');
  dot(c,x,y,ruler,'#000105');dot(c,x,y,ruler,gold,1.35);
  for(let j=0;j<=6;j++)dot(c,x,y,ruler*(1.12+.13*j),'#fcb27328',.8);
  line(c,[[x-4*ruler,y],[x-ruler,y]],grid);
  if(data.ratio>0){
    light(c,x-data.radius*ruler,y,Math.max(2,5*data.ratio+.8),gold);
    for(let j=0;j<6;j++){
      const offset=(j+((s.t%40)/40))*.032*w;
      dot(c,x-data.radius*ruler-offset,y,2.5,rose);
    }
  }
  const fs=w<445||h<320?11:13,unit=p.mass*msPerSolar;
  label(c,start,h*.133,'Frequency at infinity',dim,fs,'left');
  label(c,start,h*.222,(data.ratio*100).toFixed(2)+'%',gold,fs*1.75,'left');
  for(const yy of [sent,arrived])line(c,[[start,yy],[end,yy]],'#d2ebff6b',1);
  label(c,start,sent-20,'Sent on board',gold,fs,'left');
  label(c,end,arrived-20,'Heard far away',ice,fs,'right');
  for(let i=0;i<=20;i++){
    const pos=start+i*scale;
    const y=arrived+13;
    line(c,[[pos,y-5],[pos,y]],grid);
    if(i%5===0)label(c,pos,y+13,(unit*i).toFixed(2),dim,fs-1);
  }
  label(c,w*.5,h*.953,'Elapsed time (ms)',dim,fs);
  for(let j=0;j<=20;j++) {
    const f=j/20,q=beacon(f),x1=start+q.proper*scale,x2=start+q.arrival*scale;
    if(j!==20)line(c,[[x1,sent],[x2,arrived]],j%2?'#7ad5fa2f':'#7ad5fa4a');
    dot(c,x1,sent,2.35,f<=s.fall?gold:'#5c4943');
    if(j!==20)dot(c,x2,arrived,2.35,f<=s.fall?ice:'#365264');
  }
  const a=start+data.proper*scale,b=start+data.arrival*scale;
  if(data.ratio>0){
    line(c,[[a,sent],[Math.min(b,end),mix(sent,arrived,clamp((end-a)/(b-a||1)))]],ice,1.5);
    if(b<=end)light(c,b,arrived,4,ice);
  }
  light(c,a,sent,4,gold);
}

function renderer(canvas){
  const c=canvas.getContext('2d');
  let view,opts,image,ray,impact,unit,family;
  return {
    pick(x,y) {
      if(view==='clock')return {x:pickClock(x,y),y:.5};
      if(view==='paths')return {x:.5,y:clamp(.5-(.5-y)*opts.h/(unit*coords))};
      const a=(x-.5)*opts.w/opts.unit,b=(y-.5)*opts.h/opts.unit;
      if(Math.max(Math.abs(a),Math.abs(b))>coords/2||Math.hypot(a,b)>=39)return null;
      return {x:.5+a/coords,y:.5+b/coords};
    },
    draw(s,p,info) {
      const {width:w,height:h,zoom=1}=info;
      resize(c,info);
      view=info.view;
      opts=camera(p,info);
      if(view==='paths'){
        unit=pathUnit(w,h,s.b,zoom);
        if(impact!==s.b){
          impact=s.b;
          ray=trajectory(s.b);
        }
        family??=Array.from({length:32},(_,i)=>traceRay(.16+i*.174,.014));
        paths(c,s,info,ray,family);
      }else if(view==='clock'){
        clocks(c,s,p,info);
      }else{
        image??=cameraView();
        image.render(c,opts,.36*s.t,s.seed,info.dpr);
        if(s.mark){
          const x=.5*w+opts.unit*s.x,y=.5*h-opts.unit*s.y;
          c.save();
          c.setLineDash([4,6]);
          dot(c,w*.5,h*.5,opts.unit*critical,'#ecffff8f',1);
          c.setLineDash([]);
          dot(c,x,y,8,ink,3.7);dot(c,x,y,8,paper,1.5);
          c.restore();
        }
        annotate(c,s,p,opts);
      }
    },
    destroy(){image?.destroy();}
  };
}

export default {
  id:'horizon',title:'Black hole',kind:'reference',accent:'#ffbc74',rate:30,camera:true,
  question:'Which rays can escape?',
  lead:'Tilt the disk and tap the image to send a ray along that line of sight.',
  point:'Tap the camera to aim a ray. Tap a flash on either clock in Free fall to inspect its journey.',
  controls:[
    {id:'tilt',label:'Disk elevation',min:1,max:89,step:1,value:11,unit:'°',help:'View the disk close to edge on at 1° or from above at 89°. Camera drag adds a tilt.'},
    {id:'impact',label:'Ray offset',min:0,max:6,step:.001,value:2.612,unit:'rₛ',help:'Miss distance on the incoming straight asymptote. Moving this replaces the selected ray.'},
    {id:'emission',label:'Disk light',value:'shifted',options:[['shifted','Relativistic'],['even','Uniform shift control'],['sky','Sky only']],help:'Set the frequency ratio to one for the control. Hide the disk to reveal the shadow.'},
    {id:'exposure',label:'Exposure',min:.2,max:3,step:.1,value:1.5,advanced:true,help:'Brightness applied to the illustrated gas in Camera.'},
    {id:'mass',label:'Clock mass scale',min:1,max:100,step:1,value:30,unit:'M☉',advanced:true,help:'Changes the millisecond scale in Free fall. The image is in horizon radii.'}
  ],
  views:[['lens','Camera'],['shift','Frequency'],['paths','Ray paths'],['clock','Free fall']],
  actions:[
    {id:'edge',label:'Aim at threshold',help:'Launch at exactly 3√3/2 horizon radii. See the path in Ray paths.'},
    {id:'mirror',label:'Mirror ray',help:'Reflect the selected point across the vertical axis. Compare frequencies from opposite sides of the orbit.'},
    {id:'drop',label:'Drop beacon',help:'Start the free-fall clock at four horizon radii. See the pulses in Free fall.'},
    {id:'unmark',label:'Hide guide',help:'Hide the reticle and critical curve in Camera.'}
  ],
  presets:[
    {title:'Grazing light',params:{tilt:7,impact:2.599},try:'Open Ray paths and lower Ray offset to 2.598.',notice:'A tiny change sends the ray through the horizon.'},
    {title:'Two sides of the disk',params:{tilt:11,impact:5},try:'Open Frequency. Mirror the ray twice and compare the first hits.',notice:'The radius stays the same. The approaching side shifts the light to a higher frequency, while the receding side shifts it lower.'},
    {title:'Look down the axis',params:{tilt:89,impact:3.1},try:'Switch to Frequency and lower the disk elevation.',notice:'The approaching side turns blue. Restore the uniform shift control to remove the contrast.'},
    {title:'Bare shadow',params:{emission:'sky',impact:2.61},try:'Aim at threshold in Camera and look at Ray paths.',notice:'The shadow radius on the camera is about 2.598 horizon radii. The circular photon orbit lies at 1.5.'}
  ],
  steps:[
    {title:'Find the far side',try:'Set elevation near 8° and drag the camera up.',notice:'The upper arc is the far side of the disk. Gravity lets you see around the hole.'},
    {title:'Separate motion from shape',try:'Tap a bright arc and mirror the ray in Frequency.',notice:'Blue marks a received frequency above the emitted one. The image readout includes your camera tilt. The saved gas measurements use the elevation slider alone.'},
    {title:'Trace a single ray',try:'Tap near the shadow in Camera and switch to Ray paths. Then aim at threshold.',notice:'The highlighted curve follows your impact parameter in its own orbital plane. At the threshold it winds toward an unstable light orbit.'},
    {title:'Follow one last flash',try:'Open Free fall, turn on sound and drop the beacon. Tap the last gold dot on the top row.',notice:'The left tone keeps its pitch. The right tone follows the received frequency down, fading below the audio range. The horizon pulse never arrives at infinity.'}
  ],
  science:{
    principle:'A spherical mass bends light. A near miss can wrap around it before escaping. The camera looks backward along each ray to find glowing gas, and the separate clock tracks pulses from a falling beacon.',
    equations:[
      {tex:String.raw`[[acc|u'']] = \tfrac32 [[inv|u]]^2-[[inv|u]],\quad [[start|u'(0)]]=1/[[impact|b]]`,
        terms:{acc:['Radial curvature','u double prime','Second derivative with respect to angle in the ray plane.','op'],inv:['Inverse radius','u','Horizon radius divided by the radial coordinate.','state'],start:['Initial slope','u prime at zero','At infinity u starts at zero.','state'],impact:['Impact parameter','b','Perpendicular offset in horizon radii.','param']},
        note:'Schwarzschild null geodesic. At b = 3√3/2 the first integral has a double root at u = 2/3.'},
      {tex:String.raw`[[ratio|g]]=\frac{\sqrt{1-3/(2[[radius|r]])}}{1+[[offset|x]]\cos [[tilt|i]]/\sqrt{2[[radius|r]]^3}}`,
        terms:{ratio:['Frequency ratio','g','Received frequency divided by the emitted frequency.','state'],radius:['Disk radius','r','Circular orbit radius in horizon units.','state'],offset:['Horizontal offset','x','Signed image coordinate in horizon units.','state'],tilt:['Elevation','i','Angle above the equatorial plane.','param']},
        note:'Circular gas orbiting the positive vertical axis. Brightness uses g to the fourth power. Colour is illustrative.'},
      {tex:String.raw`\frac{[[heard|\nu_\infty]]}{[[sent|\nu_e]]}=1-1/\sqrt{[[fall|r_e]]}`,
        terms:{heard:['Received frequency','nu infinity','Rate of pulses seen far away.','state'],sent:['Emitted frequency','nu e','Constant pulse frequency aboard the beacon.','param'],fall:['Beacon radius','r e','Radius when this radial flash is emitted.','state']},
        note:'Free fall from rest at infinity. The Doppler and gravitational shifts both contribute.'}
    ],
    method:'General relativity reference. The camera sits at infinity. A Runge–Kutta table resolves three intersections with a thin disk from 3 to 15 horizon radii. The selected ray integrates separately to escape or capture. The exact critical path uses the double-root solution. Its dot marks path progress. The beacon starts recording at four radii. The received clock subtracts the common light travel time and uses 9.85098 microseconds per solar mass for one radius divided by light speed.',
    limits:'This is a nonspinning vacuum solution independent of the candidate lattice. The star field and orbiting gas are synthetic, with no fluid dynamics or retarded emission times. Fine rings have finite resolution. The selected ray passes through the disk even if gas obscures its background. Sound maps the beacon shift onto a 440 Hz tone. The Lean result below concerns thermodynamics only.',
    challenge:'Bracket the critical impact with escaping and captured rays. Halve the integration step. A shift of the boundary away from 3√3/2 beyond numerical error would expose a solver defect.',
    proofs:[proof('BlackHoleEntropySakharovAreaLawAndHorizonCoherence','schwarzschild_thermodynamics_and_simplicial_route_dprime_entropy','Includes the first law and Smarr relation under the stated Schwarzschild definitions. Ray tracing and free fall are separate calculations.')],
    sources:[{label:'Geodesic and clock solver',url:'/js/physics/black-holes-model.js'}],
    links:[{label:'Black holes and information',url:'/physics/black-holes/'}]
  },
  init(p,seed){const s={seed,t:0,fall:0,start:0,hold:false};aim(s,-p.impact,0,false);return s;},
  step(s){s.t++;if(!s.hold)s.fall=Math.min(1,(s.t-s.start)/300);},
  event(s,p,e){
    if(e.id==='param'&&e.key==='impact')aim(s,-p.impact,0);
    if(e.id==='point'){
      if(e.view==='clock'){s.fall=e.x;s.hold=true;}
      else aim(s,coords*(e.x-.5),coords*(.5-e.y));
    }
    if(e.id==='edge')aim(s,-critical,0);
    if(e.id==='mirror')aim(s,-s.x,s.y);
    if(e.id==='drop'){s.fall=0;s.start=s.t;s.hold=false;}
    if(e.id==='unmark')s.mark=false;
  },
  measure(s,p){
    const {proper,arrival,ratio}=packet(s);
    const hit=gas(s,p,p.tilt*Math.PI/180);
    const unit=p.mass*msPerSolar;
    return {offset:s.b,closest:s.closest,bend:s.bend===null?null:s.bend*360/tau,
      ratio:ratio*100,onboard:proper*unit,arrival:Number.isFinite(arrival)?arrival*unit:null,
      radius:hit.radius,shift:hit.shift};
  },
  metrics:{
    offset:['Selected ray','rₛ',5,'Perpendicular offset far from the hole. A tap overrides the slider until it moves again.'],
    closest:['Closest radius','rₛ',4,'Stops at the horizon for a captured ray. The critical value is asymptotic.'],
    bend:['Deflection','°',1,'Total excess angle for an escaping ray. Multiple turns count.'],
    ratio:['Beacon frequency','%',2,'Fraction of original frequency received at infinity.'],
    onboard:['Sent','ms',4,'Elapsed proper time on the free-falling beacon.'],
    arrival:['Received','ms',4,'Delay relative to the first flash at infinity. The horizon flash has no arrival.'],
    radius:['First gas hit','rₛ',3,'First thin-disk intersection at the slider elevation, before camera drag. Blank for a miss or hidden disk.'],
    shift:['Gas frequency','×',4,'Received over emitted frequency at that hit, using the slider elevation before camera drag.']
  },
  probe(s) {
    const outcome=s.outcome==='critical'?'Critical orbit':s.outcome==='capture'?'Captured by the horizon':'Escapes to infinity';
    return outcome+' at an offset of '+s.b.toFixed(5)+' rₛ. '+(s.fall>=1?'The last beacon pulse has no arrival.':'The beacon is at '+packet(s).radius.toFixed(2)+' rₛ.');
  },
  sound(s) {
    const {ratio}=packet(s);
    if(!ratio)return [];
    const hz=440*ratio;
    return [{hz:440,level:.28,pan:-.82},{hz:Math.max(60,hz),level:.76*clamp((hz-60)/48),pan:.82}];
  },
  rows(s) {
    const columns=['impact_rs','outcome','azimuth_radians','inverse_radius','x_rs','y_rs'];
    const points=trajectory(s.b).points;
    return {columns,rows:points.map(q=>[s.b,s.outcome,q.phi,q.u,q.x,s.y>0?-q.y:q.y])};
  },
  renderer
};

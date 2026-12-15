import {loadData,resize,ground,chart,errorBar,clamp,dot,light,label,line,ice,gold,ink,lilac} from './shared.js';
import {rulerView} from './ruler.js';
import {speed,shape,evaluate} from './distance.js';
import {launch,flight,drawFlight} from './flight.js';

let data;
async function prepare(){
  data??=await loadData('genesis/spacetime-desi.json');
}
const hue={DV:lilac,DM:ice,DH:gold};
const xmax=2.45;
function distanceChart(c,s,p,{width:w,height:h,view}) {
  const {fit,index}=s,bin=fit.bins[index];
  const pulls=view==='pulls';
  ground(c,w,h,s.seed);
  const curves=Array.from({length:181},(_,i)=>{
    const z=xmax*i/180;
    return {z,...shape(z,p)};
  });
  const max=pulls?Math.max(4,2*Math.ceil((1+Math.max(...fit.samples.map(q=>Math.abs(q.pull))))/2)):
    Math.max(45,10*Math.ceil(Math.max(...curves.map(q=>Math.max(q.DM,q.DH)*fit.scale))/10));
  const bounds=chart(c,w,h,{xMax:xmax,yMin:pulls?-max:0,yMax:max,
    xTicks:[0,.5,1,1.5,2],yTicks:pulls?[-max,-max/2,0,max/2,max]:[0,10,20,30,40,50,60,70,80,90,100].filter(q=>q<=max),
    xtitle:'Redshift',ytitle:pulls?'Difference (σ)':'Ruler lengths'});
  const {x,y,x1,y0,y1,fs}=bounds;
  const ly=y0-(fs===10?17:27);
  label(c,x1,ly,'Volume',lilac,fs,'right');
  label(c,x1-(fs===10?47:58),ly,'Along',gold,fs,'right');
  label(c,x1-(fs===10?87:109),ly,'Across',ice,fs,'right');
  const pos=x(bin.z);
  c.fillStyle='#dff4ff10';
  c.fillRect(pos-10,y0,20,y1-y0);
  if(!pulls){
    for(const kind of ['DV','DM','DH']){
      const colour=hue[kind];
      const visible=kind==='DV'?curves.filter(q=>q.z<.4):curves;
      const points=visible.map(q=>[x(q.z),y(q[kind]*fit.scale)]);
      line(c,points,colour+'1c',7);
      line(c,points,colour+'e6',1.5);
    }
  }
  for(const q of fit.samples) {
    const delta=pulls?1:q.sigma,point=pulls?q.pull:q.value;
    const offset=pulls?(q.kind==='DH'?3:q.kind==='DM'?-3:0):0;
    const px=x(q.z)+offset,py=y(point),col=hue[q.kind];
    errorBar(c,px,y(point+delta),y(point-delta),col);
    if(q.kind==='DV'){
      c.save();c.translate(px,py);c.rotate(Math.PI/4);
      c.fillStyle=ink;c.fillRect(-4.75,-4.75,9.5,9.5);
      c.fillStyle=col;c.fillRect(-3.5,-3.5,7,7);
      c.restore();
    }else{
      dot(c,px,py,3.8,ink);
      dot(c,px,py,2.5,col);
    }
    if(q.z===bin.z){
      light(c,px,py,3.2,col);
      dot(c,px,py,7.2,col,1.2);
    }
  }
  return bounds;
}
function renderer(canvas) {
  const c=canvas.getContext('2d'),ruler=rulerView();
  let bounds,w;
  return {
    draw(s,p,info){
      resize(c,info);w=info.width;
      if(info.view==='ruler'){bounds=null;ruler(c,s,p,info);}
      else if(info.view==='flight')bounds=drawFlight(c,s,p,info);
      else bounds=distanceChart(c,s,p,info);
    },
    pick(x){return bounds?{x:clamp((x*w-bounds.x0)/(bounds.x1-bounds.x0)),y:.5}:null;}
  };
}

export default {
  id:'expansion',title:'Cosmic ruler',kind:'hybrid',accent:'#f4bc7e',rate:25,camera:true,prepare,
  question:'Can one ruler fit seven distances?',
  lead:'Change the expansion history and check the acoustic scale measured by DESI.',
  controls:[
    {id:'matter',label:'Matter fraction',min:.15,max:.55,step:.001,value:.315,help:'Fraction of the present density in matter. The rest is dark energy in this flat model.'},
    {id:'w',label:'Pressure ratio today',min:-1.4,max:-.5,step:.01,value:-1,help:'Dark energy pressure divided by its energy density at the present epoch.'},
    {id:'sample',label:'Redshift bin',min:1,max:7,step:1,value:2,help:'Choose a distance. A tap on a chart or a button can also select a bin.'},
    {id:'wa',label:'Pressure evolution',min:-2.5,max:1,step:.05,value:0,advanced:true,help:'Coefficient of z divided by 1 + z in the assumed pressure ratio.'},
    {id:'hubble',label:'Hubble rate',min:60,max:80,step:.1,value:67.4,unit:'km/s/Mpc',advanced:true,help:'Present expansion rate, used in the fixed calibration.'},
    {id:'ruler',label:'Sound horizon',min:130,max:165,step:.1,value:147,unit:'Mpc',advanced:true,help:'Assumed comoving length of the acoustic ruler in the fixed calibration.'},
    {id:'profile',label:'Fit overall scale',value:false,advanced:true,help:'Choose the best common factor for these 13 numbers. This overrides the manual rate and ruler for the active view.'},
    {id:'gain',label:'Log stretch',min:1,max:6,step:1,value:3,unit:'×',advanced:true,help:'Magnify log distance ratios in Acoustic ruler for visibility. Choose one for physical proportions. All numbers stay unscaled.'}
  ],
  views:[['ruler','Acoustic ruler'],['distances','DESI'],['pulls','Differences'],['flight','Light travel']],
  actions:[
    {id:'next',label:'Next bin',help:'Select the next of seven redshift bins.'},
    {id:'largest',label:'Largest difference',help:'Find the largest absolute difference in units of marginal error.'},
    {id:'launch',label:'Emit photon',help:'Start a new passage from the selected redshift in Light travel.'},
    {id:'farthest',label:'Farthest point',help:'Hold the photon at maximum proper separation. For nearby sources this is the moment of emission.'}
  ],
  point:'Tap DESI or Differences to select a bin. In Light travel, tap to hold an instant. Drag the ruler to change the angle.',
  presets:[
    {title:'Fixed calibration',params:{matter:.315,w:-1,wa:0,profile:false},try:'Open DESI and compare the transverse and radial points.',notice:'A common scale sets both curves. At the lowest redshift only a volume average is reported.'},
    {title:'Fit the common scale',params:{matter:.3,w:-1,wa:0,profile:true},try:'Change the Hubble rate while fitting the scale.',notice:'The manual score moves. The fitted score cannot separate the Hubble rate from the ruler length.'},
    {title:'A distorted ruler',params:{matter:.42,w:-1,wa:0,sample:7,gain:1},try:'Look at the shell, then inspect Differences.',notice:'At this setting a large radial discrepancy survives without visual magnification.'},
    {title:'Incoming but farther away',params:{matter:.315,w:-1,wa:0,sample:7},try:'Open Light travel, emit a photon, then select Farthest point.',notice:'The light always moves inward locally. At first, expansion makes the separation grow. At the turn the two rates cancel.'}
  ],
  steps:[
    {title:'Read the shell',try:'Set Log stretch to one. Look across the shell and down its vertical axis.',notice:'Cyan is a unit sphere. Gold shows how the measured ruler looks in your trial coordinates. The galaxies are illustrative.'},
    {title:'Check the catalogue',try:'Open DESI. Select a bin and switch to Differences.',notice:'Points are real survey summaries. Curves are calculated here. In Differences nearby points are shifted a few pixels sideways so you can see both.'},
    {title:'Free the calibration',try:'Enable Fit overall scale and vary the matter fraction.',notice:'The model gets one overall adjustment. The remaining score tests the shape of the expansion history.'},
    {title:'Follow the light',try:'Open Light travel and compare bins one and seven.',notice:'Each passage ends here today. The little strokes show how inward light moves in these coordinates. Gold marks increasing proper separation. The dashed line marks zero drift.'},
    {title:'Try a degeneracy',try:'With fitting off, choose 70 and 150 for the rate and ruler, then 75 and 140.',notice:'Both products are 10,500. The predicted ratios coincide even though the inputs differ.'}
  ],
  science:{
    principle:'Sound waves in the early plasma left a statistical length scale in galaxy clustering. Converting its angular and redshift spans into distances tests the expansion history across and along the line of sight.',
    equations:[
      {tex:String.raw`[[e|E(z)^2]]=[[m|\Omega_m]](1+[[z|z]])^3+(1-[[m|\Omega_m]])[[de|F(z)]]`,
        terms:{e:['Expansion rate squared','E of z squared','Hubble rate relative to its present value, squared.','state'],m:['Matter fraction','omega m','Density fraction today in nonrelativistic matter.','param'],z:['Redshift','z','One plus redshift is the inverse relative scale factor.','state'],de:['Dark energy evolution','F of z','Density relative to the present, obtained from the pressure history.','struct']},
        note:'Spatially flat, late-time Friedmann model. Radiation is omitted over this redshift range.'},
      {tex:String.raw`[[F|F(z)]]=(1+[[red|z]])^{3(1+[[w|w_0]]+[[wa|w_a]])}\exp\left(-\frac{3[[wa|w_a]][[red|z]]}{1+[[red|z]]}\right)`,
        terms:{F:['Density ratio','F of z','The dark energy ratio in the expansion law.','state'],red:['Redshift','z','The epoch at which a distance is measured.','state'],w:['Pressure ratio today','w zero','Minus one gives a cosmological constant when the evolution coefficient is zero.','param'],wa:['Pressure evolution','w a','Change per unit of one minus the scale factor.','param']},
        note:'This assumes w equals w₀ plus wₐ times z/(1 + z). It is a phenomenological choice.'},
      {tex:String.raw`[[dm|D_M/r_d]]=[[Q|Q]]\int_0^z \frac{du}{[[rate|E(u)]]},\quad [[dh|D_H/r_d]]=\frac{[[Q|Q]]}{[[rate|E(z)]]}`,
        terms:{dm:['Across','D M over r d','Comoving transverse distance in ruler lengths.','state'],Q:['Scale','Q','Light speed divided by the product of the Hubble rate today and the drag sound horizon.','param'],rate:['Relative rate','E','Hubble rate divided by its value today.','state'],dh:['Along','D H over r d','Radial distance per unit redshift in ruler lengths.','state']},
        note:'The volume ruler is the cube root of redshift times two transverse factors and one radial factor.'},
      {tex:String.raw`[[score|\chi^2]]=[[error|d]]^\top [[cov|C^{-1}]] [[error|d]]`,
        terms:{score:['Joint discrepancy','chi squared','A sum of squared differences accounting for covariance.','state'],error:['Differences','d','The 13 data values minus the predictions in the published row order.','state'],cov:['Precision','C inverse','Inverse of the supplied covariance, applied via a Cholesky solve.','struct']},
        note:'Optional scale fitting minimizes this expression analytically in Q with the shape held fixed.'},
      {tex:String.raw`\frac{d[[sep|D]]}{d[[clock|t]]}=[[h|H(t)]][[sep|D]]-[[light|c]]`,
        terms:{sep:['Proper separation','D','Distance between the photon and observer along a slice of constant cosmic time.','state'],clock:['Cosmic time','t','Time recorded by observers carried by the expansion.','state'],h:['Expansion rate','H of t','The expansion rate at the photon’s current epoch.','state'],light:['Light speed','c','Local speed through the comoving frame. The minus sign means inward travel.','param']},
        note:'The chart scales time by the inverse present expansion rate and distance by light speed times that interval. An increasing separation is compatible with inward light.'}
    ],
    method:'DESI DR2 BAO from the EXP-LP-023b input table and its full 13 × 13 covariance, with input hashes from EXP-LP-023e. Simpson integration uses 64 panels. Plot bars show marginal errors. The shell axes use predicted distance divided by reported distance, raised to the display gain. The first bin uses its single volume ratio on both axes. Galaxy tracers are illustrative. Light travel divides the transverse comoving distance by one plus redshift. The playhead repeats a model passage in equal steps of cosmic time.',
    limits:'PRELIMINARY / EXPLORATORY. This is a late-time reference calculation. The full scalar–gravity, microwave background and supernova analyses in Foundation are separate. The scale fit uses these same points. A smaller discrepancy alone supplies no significance for evolving dark energy or a lattice explanation.',
    challenge:'Fix the ruler and expansion rate with independent information, then compare the discrepancy at the same settings. A claimed measurement of the two scales separately from these ratios alone fails the equal-product check.',
    proofs:[],sources:[{label:'DESI DR2 means, covariance and provenance',url:'/data/genesis/spacetime-desi.json'}],
    links:[{label:'Cosmology and tests',url:'/physics/cosmology/'}]
  },
  init(p,seed){
    const s={t:0,seed,index:Math.round(p.sample)-1,fit:evaluate(data,p)};
    launch(s,p);return s;
  },
  step(s){s.t++;},
  event(s,p,e){
    const {bins}=s.fit;
    const old=s.index;
    if(e.id==='point'&&e.view==='flight'){s.held=e.x;return;}
    if(e.id==='launch'){s.launch=s.t;s.held=null;return;}
    if(e.id==='farthest'){s.held=1-s.route.peak.lookback/s.route.duration;return;}
    if(e.id==='param'){
      if(e.key==='sample')s.index=Math.round(p.sample)-1;
      else if(e.key!=='gain')s.fit=evaluate(data,p);
    }
    if(e.id==='next')s.index=(s.index+1)%bins.length;
    if(e.id==='largest'||e.id==='point'){
      const score=b=>e.id==='point'?-Math.abs(b.z-e.x*xmax):b.mismatch;
      s.index=bins.reduce((i,b,j)=>score(b)>score(bins[i])?j:i,0);
    }
    if(old!==s.index||['matter','w','wa'].includes(e.key))launch(s,p);
  },
  measure(s,p){
    const f=s.fit,b=f.bins[s.index];
    const ray=flight(s,p);
    return {chi:f.chi,redshift:b.z,across:b.isotropic?null:b.cross,along:b.isotropic?null:b.along,volume:b.isotropic?b.cross:null,
      input:f.inputChi,best:f.best,product:speed/f.scale,optimal:speed/f.optimal,
      lightZ:ray.z,elapsed:ray.elapsed,separation:ray.D,drift:ray.drift,turn:s.route.peak.z<b.z?s.route.peak.z:null};
  },
  metrics:{
    chi:['Joint χ²','',2,'Squared discrepancy for all 13 entries, including covariance.'],
    redshift:['Selected z','',3,'Effective redshift of the selected bin.'],
    across:['Across','×',4,'Trial over measured transverse ratio. No separate transverse measurement in the first bin.'],
    along:['Along','×',4,'Trial over measured radial ratio. No separate radial measurement in the first bin.'],
    volume:['Volume','×',4,'Trial over reported volume ratio, only in the first bin.'],
    input:['Manual χ²','',2,'Using the entered Hubble rate and ruler length.'],
    best:['Fitted χ²','',2,'Minimum when fitting a single scale at fixed shape.'],
    product:['H₀ × rᵈ','km/s',1,'Product used by the current trial.'],
    optimal:['Fitted product','km/s',1,'Best common product of expansion rate and ruler at this shape.'],
    lightZ:['Photon epoch','',4,'Redshift of the instant shown in Light travel, with zero today.'],
    elapsed:['Flight time','1/H₀',5,'Cosmic time since emission, in units of the present Hubble time.'],
    separation:['Separation','c/H₀',5,'Proper distance from the moving photon to the observer at this instant.'],
    drift:['Distance rate','c',5,'Rate of change of proper separation. The local speed of the photon remains c.'],
    turn:['Turn at z','',4,'Epoch of maximum separation after emission. Empty when the distance shrinks throughout.']
  },
  probe(s,p){
    const b=s.fit.bins[s.index];
    if(s.held!==null){
      const q=flight(s,p);
      const change=Math.abs(q.drift)<5e-8?'Maximum separation.':'Proper separation changes at '+q.drift.toFixed(4)+' c.';
      return 'Photon held at z = '+q.z.toFixed(3)+'. '+change+' Emit a photon to resume.';
    }
    return (p.profile?'Fitted scale. ':'Manual scale. ')+(b.isotropic?'Only a volume ruler here. Trial ratio '+b.cross.toFixed(4)+'.':
      'The gold ruler spans '+b.cross.toFixed(4)+' across and '+b.along.toFixed(4)+' along the line of sight before magnification.');
  },
  rows(s){
    return {columns:['z','distance','observed_over_rd','sigma','trial_over_rd','difference_sigma','trial_over_observed'],
      rows:s.fit.samples.map(q=>[q.z,q.kind,q.value,q.sigma,q.predicted,q.pull,q.ratio])};
  },
  renderer
};

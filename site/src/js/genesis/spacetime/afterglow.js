import {GHz,radiance,reference,stretchToday} from '../../physics/cosmic-dawn-model.js';
import {chart,errorBar,clamp,tau,loadData,resize,ground,glow,line,light,dot,label,ice,gold,rose,dim,ink} from './shared.js';
import {remnant} from './remnant.js';

const end=540,limit=660;
const emitted=reference*stretchToday;
let channels;
async function prepare(){
  if(!channels)channels=(await loadData('physics/cosmic-dawn.json')).channels;
}

// Work with measured residuals rather than differencing the rounded
// published brightness against a Planck curve sampled at rounded wavenumbers.
export function compare(beta) {
  const temp=emitted/stretchToday**beta;
  let power=0,largest=0;
  const rows=channels.map(([wave,brightness,residual,sigma],i)=>{
    const freq=GHz(wave);
    const prediction=radiance(freq,temp);
    const offset=1000*(prediction-radiance(freq,reference));
    const pull=(residual-offset)/sigma;
    power+=pull*pull;
    largest=Math.max(largest,Math.abs(pull));
    return {index:i,freq,brightness,residual,sigma,prediction,offset,pull};
  });
  return {temp,rows,rms:Math.sqrt(power/rows.length),largest};
}
export function epoch(t,p) {
  const progress=t/end,stretch=stretchToday**progress;
  return {progress,stretch,temp:emitted/stretch**p.beta,wavelength:p.wavelength*stretch};
}

function spectrum(c,s,{width:w,height:h,view}) {
  ground(c,w,h,s.seed);
  const residuals=view==='residuals',fit=s.fit;
  const max=residuals?Math.max(4,2*Math.ceil((fit.largest+1.2)/2)):480;
  const labels=residuals?[-max,-max/2,0,max/2,max]:[0,100,200,300,400];
  const g=chart(c,w,h,{
    xMax:limit,yMax:max,yMin:residuals?-max:0,
    xTicks:w<450?[0,150,300,450,600]:[0,100,200,300,400,500,600],yTicks:labels,
    xtitle:'Frequency today (GHz)',ytitle:residuals?'Difference (σ)':'MJy / sr'
  });
  const {x,y,x0,x1,y0,y1,fs}=g;
  label(c,x1,y0-(fs===10?17:27),'Trial '+fit.temp.toFixed(5)+' K',ice,fs,'right');
  if(residuals){
    c.fillStyle='#479cad28';c.fillRect(x0,y(1),x1-x0,y(-1)-y(1));
    line(c,[[x0,y(0)],[x1,y(0)]],ice,1.1);
  }else{
    const curve=Array.from({length:331},(_,i)=>[x(i*2),y(radiance(i*2,fit.temp))]);
    c.beginPath();c.moveTo(x0,y1);
    for(const p of curve)c.lineTo(...p);
    c.lineTo(x1,y1);c.closePath();
    const gradient=c.createLinearGradient(0,y0,0,y1);
    gradient.addColorStop(0,'#36dbec5c');gradient.addColorStop(1,'#0c293d0b');
    c.fillStyle=gradient;c.fill();
    for(const [wt,col] of [[13,ice+'14'],[5,ice+'33'],[1.9,ice]])line(c,curve,col,wt);
  }
  const point=fit.rows[s.channel];
  const px=x(point.freq);
  c.setLineDash([2,5]);line(c,[[px,y0],[px,y1]],gold+'ae');c.setLineDash([]);
  for(const q of fit.rows) {
    const u=x(q.freq),v=y(residuals?q.pull:q.brightness);
    const col=residuals&&Math.abs(q.pull)>3?rose:gold;
    if(residuals)errorBar(c,u,y(q.pull-1),y(q.pull+1),col+'aa');
    dot(c,u,v,3.4,ink);
    dot(c,u,v,2.3,col);
    if(q.index===s.channel){
      light(c,u,v,3.6,col);
      dot(c,u,v,7.4,col,1.4);
    }
  }
  return g;
}

function wave(c,s,p,{width:w,height:h}) {
  const now=epoch(s.t,p);
  const microns=now.wavelength;
  // Show 2–10 periods on a local ruler. Snap the ruler itself to powers
  // of two. A common stretch applies to every photon in the field.
  const span=4*2**Math.ceil(Math.log2(microns));
  const cycles=span/microns;
  const x0=w*.085,x1=w*.915,u=(x1-x0)/cycles,y=h*.47,amp=.178*h;
  ground(c,w,h,s.seed);
  glow(c,w*.4,y,.58*Math.min(w,h),'#5a5ac151');
  const col=now.temp>160?gold:ice;
  const grad=c.createLinearGradient(x0,0,x1,0);
  for(const [k,ink] of [[0,'#f98853'],[.5,'#ffe3b8'],[1,'#80cfff']])grad.addColorStop(k,ink);
  for(let j=0;j<=8;j++){
    const x=x0+(x1-x0)*j/8;
    line(c,[[x,h*.195],[x,h*.805]],dim+'2d',.9);
    if(w>535||j%2===0)label(c,x,h*.845,(span*j/8).toString(),dim,11);
  }
  for(let k=0;k<=4;k++)line(c,[[x0,y+amp*(k-2)/2],[x1,y+amp*(k-2)/2]],dim+'22');
  c.save();
  c.globalCompositeOperation='lighter';
  const run=[];
  for(let j=0;j<=380;j++){
    const x=x0+(x1-x0)*j/380;
    run.push([x,y-amp*Math.sin(tau*((x-x0)/u-s.t/70))]);
  }
  for(const [width,alpha] of [[22,.06],[10,.13],[5,.23],[2,.9]]){
    c.globalAlpha=alpha;line(c,run,grad,width);
  }
  c.restore();
  const start=x0+(s.t/70%1+.25)*u;
  const yy=y-amp-10;
  for(const p of [start,start+u]){line(c,[[p,yy-4],[p,yy+4]],col);light(c,p,y-amp,3,col);}
  line(c,[[start,yy],[start+u,yy]],col);
  label(c,w*.5,h*.11,microns.toPrecision(4)+' μm between crests',col,13);
  label(c,w*.5,h*.942,'Local ruler (μm)',dim,11);
}

function renderer(canvas) {
  const c=canvas.getContext('2d');
  let region,bounds,w;
  return {
    draw(s,p,info) {
      resize(c,info);w=info.width;bounds=null;
      if(info.view==='light') {
        const e=epoch(s.t,p);
        region??=remnant();
        region.draw(c,s,info,e.progress,e.temp);
      }else if(info.view==='waves')wave(c,s,p,info);
      else bounds=spectrum(c,s,info);
    },
    pick(x) {return bounds?{x:clamp((w*x-bounds.x0)/(bounds.x1-bounds.x0)),y:.5}:null;},
    destroy(){region?.destroy();}
  };
}

export default {
  id:'afterglow',title:'First light',question:'How did hot light become microwaves?',
  lead:'Watch a region of light cool, then compare its present spectrum with COBE measurements.',
  kind:'hybrid',accent:'#ffb67c',camera:true,rate:30,end,prepare,
  controls:[
    {id:'beta',label:'Cooling exponent',min:.995,max:1.005,step:.00001,value:1,help:'One is ordinary adiabatic cooling. Keep the initial temperature fixed and try a tiny departure.'},
    {id:'channel',label:'FIRAS channel',min:1,max:43,step:1,value:8,help:'Select one measured frequency. A tap or action can select a different one.'},
    {id:'wavelength',label:'Initial wave',min:.4,max:2,step:.1,value:1,unit:'μm',advanced:true,help:'A single marked wavelength at last scattering. This leaves the full spectrum unchanged.'}
  ],
  views:[['light','First light'],['waves','Wavelength'],['spectrum','FIRAS'],['residuals','Residuals']],
  actions:[
    {id:'peak',label:'Find peak',help:'Select the brightest published channel.'},
    {id:'outlier',label:'Largest difference',help:'Select the channel with the largest absolute difference in units of reported uncertainty.'}
  ],
  point:'Tap the FIRAS curve or a residual to select the nearest measured frequency.',
  presets:[
    {title:'Ordinary expansion',params:{beta:1,wavelength:1},try:'Open Wavelength and follow the moving ruler.',notice:'An initial micrometre becomes 1.1 millimetres after a stretch of 1,100.'},
    {title:'A small mismatch',params:{beta:1.0001},try:'Look at FIRAS, then open Residuals.',notice:'A temperature shift that is almost invisible on the spectrum can be large on the scale of the quoted errors.'}
  ],
  steps:[
    {title:'Follow the light',try:'Play the journey and orbit the glowing region.',notice:'The illustration shows one expanding region of radiation. Its colour encodes cooling. Its texture is invented.'},
    {title:'Measure a wavelength',try:'Choose Wavelength and watch the numbers along the bottom.',notice:'The ruler doubles its range to keep several crests visible. The wave stretches with the universe.'},
    {title:'Read the sky today',try:'Switch to FIRAS and find the peak.',notice:'Gold dots are the published spectrum. The blue curve is today’s model for your cooling exponent. Both stay at the present epoch while the journey runs.'},
    {title:'Magnify a mismatch',try:'Set the exponent just above 1 and inspect Residuals.',notice:'Each vertical bar spans one quoted uncertainty either side of a difference. The channel errors can be correlated.'}
  ],
  science:{
    principle:'Free expansion stretches every wavelength by the same factor. For a blackbody the temperature falls inversely with that stretch. A deliberately altered cooling exponent tests how tightly the sky constrains the final spectrum when the starting temperature is held fixed.',
    equations:[
      {tex:String.raw`[[wave|\lambda]]=[[growth|A]][[wave0|\lambda_*]],\quad [[temp|T]]=[[temp0|T_*]][[growth|A]]^{-[[power|\beta]]}`,
        terms:{wave:['Wavelength','lambda','Separation of successive crests.','state'],growth:['Expansion factor','A','Scale relative to the start at last scattering.','state'],wave0:['Initial wavelength','lambda star','One marked wavelength in micrometres.','param'],temp:['Radiation temperature','T','Effective blackbody temperature at this stage.','state'],temp0:['Starting temperature','T star','Set to 1,100 times 2.725 kelvin.','param'],power:['Cooling exponent','beta','Equals one for standard redshifting. Other settings impose an alternative temperature history.','param']},
        note:'The stretch of 1,100 is rounded. A different exponent requires extra physics to retain a blackbody.'},
      {tex:String.raw`[[intensity|B_\nu]]([[kelvin|T]])=\frac{2[[planck|h]][[freq|\nu]]^3}{[[speed|c]]^2}\frac{1}{\exp([[planck|h]][[freq|\nu]]/([[boltz|k_B]][[kelvin|T]]))-1}`,
        terms:{intensity:['Spectral brightness','B nu','Planck radiance per unit frequency and solid angle.','state'],kelvin:['Temperature','T','Present trial temperature in kelvin.','state'],planck:['Planck constant','h','Relates frequency to photon energy.','param'],freq:['Frequency','nu','Number of wave crests arriving each second.','param'],speed:['Light speed','c','Vacuum speed of light.','param'],boltz:['Boltzmann constant','k B','Converts kelvin into energy.','param']},
        note:'The displayed spectrum converts SI radiance into MJy per steradian.'}
    ],
    method:'A logarithmic playhead spans last scattering to today. The region radius also uses a logarithmic display. NASA GSFC LAMBDA supplies all 43 COBE FIRAS v1 channels. Column two reconstructs the monopole from a 2.725 K reference plus residuals. For each residual we subtract the change in Planck radiance from that reference, in kJy per steradian, then divide by column four. The score is the root mean square across channels.',
    limits:'PRELIMINARY / EXPLORATORY. The initial temperature is calibrated using the reference. Matching it cannot independently verify the expansion history. The residual score ignores channel covariance and has no assigned significance. The rotating region is an illustration of radiation, with no observed sky patterns or boundary of the universe.',
    challenge:'Vary the initial temperature together with the exponent. Distinct histories ending at the same temperature give identical spectra here. Measurements at other redshifts would be needed to separate them.',
    proofs:[],sources:[{label:'NASA COBE FIRAS channels and source record',url:'/data/physics/cosmic-dawn.json'}],
    links:[{label:'Follow the first light',url:'/physics/cosmic-dawn/'}]
  },
  init(p,seed){return {seed,t:0,fit:compare(p.beta),channel:Math.round(p.channel)-1};},
  step(s){s.t=Math.min(end,s.t+1);},
  event(s,p,e) {
    if(e.id==='param'&&e.key==='beta')s.fit=compare(p.beta);
    if(e.id==='param'&&e.key==='channel')s.channel=Math.round(p.channel)-1;
    if(['point','peak','outlier'].includes(e.id)){
      const score=q=>e.id==='peak'?q.brightness:e.id==='point'?-Math.abs(q.freq-limit*e.x):Math.abs(q.pull);
      s.channel=s.fit.rows.reduce((best,q)=>score(q)>score(best)?q:best).index;
    }
  },
  measure(s,p) {
    const e=epoch(s.t,p),r=s.fit.rows[s.channel];
    return {temperature:e.temp,stretch:e.stretch,rms:s.fit.rms,wavelength:e.wavelength,
      today:s.fit.temp,frequency:r.freq,signal:r.brightness,model:r.prediction,residual:r.residual,uncertainty:r.sigma,difference:r.pull};
  },
  metrics:{
    temperature:['Radiation','K',3,'Temperature at the current playhead.'],
    stretch:['Stretch','×',2,'Scale factor relative to last scattering.'],
    rms:['FIRAS RMS','σ',2,'Root mean square of present-day standardized differences. Descriptive only.'],
    wavelength:['Marked wave','μm',2,'Wavelength of the single marked wave today or at the current tick.'],
    today:['Trial today','K',5,'Present temperature implied by your exponent.'],
    frequency:['Channel','GHz',2,'Selected present-day frequency from published wavenumber.'],
    signal:['Published','MJy/sr',3,'Published monopole brightness in this channel.'],
    model:['Trial curve','MJy/sr',3,'Model at the quoted frequency.'],
    residual:['FIRAS residual','kJy/sr',1,'Reported deviation from the 2.725 K reference.'],
    uncertainty:['Quoted error','kJy/sr',1,'Published one-sigma uncertainty.'],
    difference:['Difference','σ',2,'Reported residual minus the model shift, in units of the quoted error.']
  },
  probe(s){
    const q=s.fit.rows[s.channel];
    return 'Today at '+q.freq.toFixed(1)+' GHz, FIRAS reports '+q.residual+' ± '+q.sigma+' kJy/sr relative to 2.725 K. Trial difference '+q.pull.toFixed(2)+' σ.';
  },
  rows(s){
    return {columns:['channel','frequency_GHz','monopole_MJy_sr','reported_residual_kJy_sr','sigma_kJy_sr','trial_MJy_sr','trial_shift_kJy_sr','difference_sigma'],
      rows:s.fit.rows.map(q=>[q.index+1,q.freq,q.brightness,q.residual,q.sigma,q.prediction,q.offset,q.pull])};
  },
  renderer
};

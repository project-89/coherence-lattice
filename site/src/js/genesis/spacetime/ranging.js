import {clamp,resize,ground,glow,line,light,dot,label,proof,ice,gold,dim,ink} from './shared.js';
import {W,H,N,period,localK,referenceK,initialWave,stepWave,waveEvent,readWave,waveRows} from './waves.js';
import {waveContact} from '../world/field.js';

function renderer(canvas) {
  const c=canvas.getContext('2d');
  const xs=new Float32Array(N),ys=xs.slice(),tone=new Uint8Array(N);
  const colour=Array.from({length:64},(_,i)=>{
    const t=i%16/15;
    if(i<16)return 'hsl('+(213-31*t)+' 83% '+(31+36*t)+'%)';
    if(i<32)return 'hsl('+(190-17*t)+' 100% '+(46+48*t)+'%)';
    if(i<48)return 'hsl('+(16+24*t)+' 100% '+(45+25*t)+'%)';
    return 'hsl('+(273-40*t)+' 81% '+(43+29*t)+'%)';
  });
  let w,h;
  function draw(s,p,info) {
    resize(c,info);
    w=info.width;h=info.height;
    const {view,zoom=1,yaw=0,pitch=0}=info;
    const map=view==='delay',bonds=view==='links',control=view==='fixed';
    const arm=control?s.fixed:s.live;
    const angle=(w<h*1.15?Math.PI/2:0)+(map?0:-.122)+yaw;
    const elevation=clamp((map?Math.PI/2:.63)+pitch,.22,Math.PI/2);
    const ca=Math.cos(angle),sa=Math.sin(angle),ce=Math.cos(elevation),se=Math.sin(elevation);
    const extentX=W*Math.abs(ca)+H*Math.abs(sa);
    const extentY=se*(H*Math.abs(ca)+W*Math.abs(sa))+ce*13;
    const caption=h>310&&w>335;
    const u=Math.min(.955*w/extentX,(.95*h-(caption?34:0))/extentY)*zoom;
    ground(c,w,h,s.seed);
    glow(c,w*.48,h*.52,Math.min(w,h)*.74,'#1465a348');
    for(let i=0;i<N;i++){
      const x=i%W-(W-1)/2,y=Math.floor(i/W)-(H-1)/2;
      const k=localK(arm.f,i)/referenceK;
      const q=arm.q[i],lift=Math.tanh(7*q);
      const a=arm.seen[i],b=s.fixed.seen[i];
      let z=(k-1)*8,colour;
      if(map){
        const delay=a<0||b<0?0:a-b;
        z=delay*.35;
        colour=a<0||b<0?1:delay>.05?32+Math.round(15*clamp(delay/13)):
          delay<-.05?48+Math.round(15*clamp(-delay/13)):13;
      }else if(bonds){
        z+=Math.sin(arm.f.phase[i])*1.2;
        colour=k<.6?48+Math.round(15*(.5+.5*Math.sin(arm.f.phase[i]))):Math.round(15*clamp(k));
      }else{
        z+=lift*5;
        colour=Math.abs(q)>.004?(q>0?16:32)+Math.round(15*clamp(Math.abs(q)*11)):
          k<.85?48+Math.round(8*k):8;
      }
      xs[i]=w*.5+u*(ca*x-sa*y);
      ys[i]=h*.5-(caption?12:0)+u*(se*(sa*x+ca*y)-ce*z);
      tone[i]=colour;
    }

    // Group by measured value instead of painting a thousand independent
    // gradients. The underlaid glow and fine filaments use the same paths.
    const paths=colour.map(()=>new Path2D());
    for(let i=0;i<N;i++){
      const a=paths[tone[i]];
      const x=xs[i],y=ys[i];
      if(i%W<W-1){a.moveTo(x,y);a.lineTo(xs[i+1],ys[i+1]);}
      if(i<N-W){a.moveTo(x,y);a.lineTo(xs[i+W],ys[i+W]);}
    }
    c.save();
    c.globalCompositeOperation='lighter';
    for(let i=0;i<paths.length;i++){
      const path=paths[i];
      c.strokeStyle=colour[i];
      const amplitude=i%16/15;
      const active=i>=16&&i<48;
      const intensity=active?(map?.44+.09*amplitude:.21+.73*amplitude):i>=48?.33:.09+.34*amplitude;
      c.globalAlpha=.11*intensity;
      c.lineWidth=u*.96;c.stroke(path);
      c.globalAlpha=.21*intensity;
      c.lineWidth=u*.41;c.stroke(path);
      c.globalAlpha=intensity;
      c.lineWidth=clamp(u*(active?.121:.083),.62,1.85);c.stroke(path);
    }
    c.restore();
    for(let i=0;i<N;i++){
      const k=tone[i],hi=k>=16&&k<48;
      c.fillStyle=colour[k];
      c.globalAlpha=hi?1:map&&k===1?.15:.8;
      const r=clamp(u*(hi?.25:.115),.84,3.25);
      c.fillRect(xs[i]-r*.5,ys[i]-r*.5,r,r);
    }
    c.globalAlpha=1;
    const badge=(i,txt,col)=>{
      const x=xs[i],y=ys[i],v=clamp(u*3.7,19,48);
      const top=y>v+23?y-v:y+v;
      c.save();
      c.shadowColor=ink;c.shadowBlur=5;
      line(c,[[x,y],[x,top]],col,.95);
      dot(c,x,y,7,col,1.25);
      light(c,x,y,3.4,col);
      const yy=top+Math.sign(top-y)*9;
      label(c,x,yy,txt,col,Math.min(w,h)<340?10:12);
      c.strokeStyle=ink;c.lineWidth=3;c.strokeText(txt,x,yy);c.fillText(txt,x,yy);
      c.restore();
    };
    if(p.tool==='patch')dot(c,xs[s.patch],ys[s.patch],8,'#d0b1ff',1.6);
    if(s.source!==s.target)badge(s.source,'Send',ice);
    badge(s.target,s.target===s.source?'Both':'Listen',gold);
    if(caption){
      const str=map?'Cyan · tie     Amber · later     Violet · earlier':bonds?'Cyan · stiff     Violet · soft':control?'Fixed links · control':'Cyan · crest     Amber · trough';
      label(c,w/2,h-18,str,dim,11);
    }
  }
  return {
    draw,
    pick(x,y){
      let best=Infinity,where=0;
      for(let i=0;i<N;i++){
        const d=(x*w-xs[i])**2+(y*h-ys[i])**2;
        if(d<best){best=d;where=i;}
      }
      return {x:(where%W)/(W-1),y:Math.floor(where/W)/(H-1)};
    }
  };
}

export default {
  id:'ranging',title:'Signal distance',question:'Can two equal spans feel different?',
  lead:'Send a pulse across a patch of competing clocks and compare it with the fixed control.',
  kind:'model',accent:'#83e6ff',rate:30,camera:true,accepts:['pulse'],
  point:'Tap the mesh to move the receiver. Change the tap tool to place the source or the detuned patch.',
  controls:[
    {id:'drive',label:'Detuning',min:0,max:18,step:.5,value:14,help:'Alternate the natural rates of adjacent clocks within the patch. Existing links adjust gradually.'},
    {id:'radius',label:'Patch radius',min:4,max:20,step:1,value:14,unit:'sites',help:'Horizontal radius of the soft-edged, vertically stretched patch.'},
    {id:'tool',label:'Tap tool',value:'target',options:[['target','Move receiver'],['source','Send from here'],['patch','Move patch']],help:'Place a receiver anywhere, start a pulse at a new site or move the competing clocks.'},
    {id:'prepare',label:'Preparation',min:0,max:220,step:10,value:120,unit:'ticks',advanced:true,restart:true,help:'Let both arms evolve from identical links before sending the first pulse.'},
    {id:'threshold',label:'Detection level',min:.003,max:.05,step:.001,value:.013,advanced:true,restart:true,help:'First crossing of this absolute displacement. The initial peak is one.'},
    {id:'repeat',label:'Repeat pulses',value:true,advanced:true,help:'Reset only the probes every '+period+' ticks. The clocks and links retain their history.'}
  ],
  actions:[{id:'ping',label:'Send pulse',help:'Clear the two probe fields and release identical displacements on the current meshes.'}],
  views:[['wave','Live wave'],['fixed','Fixed control'],['links','Couplings'],['delay','Delay map']],
  presets:[
    {title:'Quiet field',params:{drive:0,radius:14},try:'Watch one full crossing. Open Delay map.',notice:'Without imported phases, aligned clocks hold the initial coupling. The first arrivals coincide.'},
    {title:'Listen in the wake',params:{drive:16,radius:13},try:'Watch the pulse split. Move the receiver behind the patch.',notice:'The wave can arrive by several paths. A dark point may have missed the detection level.'},
    {title:'Slow recovery',params:{drive:14,radius:16},events:[{id:'param',key:'drive',value:0,tick:80},{id:'ping',tick:180}],try:'Watch Couplings after the detuning switches off.',notice:'The links remember the earlier drive. Recovery depends on how well the local phases agree.'}
  ],
  steps:[
    {title:'See the two fronts',try:'Turn on sound and send a pulse. Alternate Live wave and Fixed control.',notice:'A low tone marks launch. Higher tones mark the fixed arrival on the left and the live arrival on the right. Matching arrivals sound together.'},
    {title:'Read a delay',try:'Open Delay map and tap the far side after both waves arrive.',notice:'Amber means later on the living mesh. Dark sites lack a paired detection. Select a different receiver to read the stored arrivals.'},
    {title:'Change the past',try:'Move the patch and send a second pulse.',notice:'Clock rates change immediately. Couplings keep their old values until the next step.'},
    {title:'Challenge the result',try:'Run Quiet field with a fresh seed, then change the detection level.',notice:'A fresh, aligned field should give a tie at every site that detects a pulse.'}
  ],
  science:{
    principle:'Neighbouring clocks pull each other into step. On the living mesh, persistent disagreement weakens the spring between them. A separate small displacement travels over the springs and times the journey. The proposal is to use travel time as an operational distance.',
    equations:[
      {tex:String.raw`[[theta|\dot\theta_i]]=[[freq|\omega_i]]+\sum_{j\sim i}[[link|K_{ij}]]\sin([[gap|\theta_j-\theta_i]])`,
        terms:{theta:['Clock rate','theta dot i','Instantaneous rate at one site.','state'],freq:['Detuning','omega i','The imposed natural rate, alternating within the patch.','param'],link:['Spring strength','K i j','How much a neighbour pulls.','state'],gap:['Phase gap','theta j minus theta i','A signed difference of clock angles.','state']},
        note:'The planar U(1) slice of CliffordMotherPrimitive on an open square mesh.'},
      {tex:String.raw`[[flow|\dot K]]=[[eta|\eta]]\left([[align|c]]\frac{[[one|I_1(K)]]}{[[zero|I_0(K)]]}-\frac{2[[k|K]]}{[[coord|r]]}\right)`,
        terms:{flow:['Coupling change','K dot','Rate of change of one bond.','state'],eta:['Response rate','eta','Set to 0.65 in the living arm and zero in the baseline.','param'],align:['Phase agreement','c','Cosine of the current phase gap.','state'],one:['Order one','I one','Modified Bessel function of the first kind.','op'],zero:['Order zero','I zero','Normalising modified Bessel function.','op'],k:['Coupling','K','Instantaneous spring strength.','state'],coord:['CLR parameter','r','Eight in the response law. Each interior site here has four neighbours.','param']},
        note:'The analytic threshold for one link assumes constant positive alignment. The experiment updates the alignment at every step.'},
      {tex:String.raw`[[wave|\ddot q_i]]=\sum_{j\sim i}[[spring|K_{ij}]]([[diff|q_j-q_i]])`,
        terms:{wave:['Probe acceleration','q double dot i','Acceleration of the test displacement in wave time.','state'],spring:['Current link','K i j','The current spring in this arm.','state'],diff:['Stretch','q j minus q i','Difference in test displacements.','state']},
        note:'The passive probe travels across this network without feeding back into the clocks. The outer nine rows and columns include a damping layer.'}
    ],
    method:'An 85 × 53 open mesh starts at the aligned response root K ≈ 3.326. Both copies receive the same rates, initial angles and compact displacement. The fixed baseline holds K constant. Each tick advances the centred wave by 0.23 wave units and then the clocks by 0.04 via Euler. First crossings are linearly interpolated. An imported contact supplies just 32 phase samples to both centre rows. A new pulse clears wave histories only. Height exaggerates softness and displacement. Optional tones mark launch and both first detections.',
    limits:'PRELIMINARY / EXPLORATORY. This is a dimensionless wave analogy. Distance depends on the detector and damping. Near a severed link a probe can coast and accumulate displacement during a long single shot. The relief shows link strength and wave amplitude. It carries no inferred spacetime curvature. The linked 4D gravity experiment is separate. Only two of eight adaptive runs and one fixed-pair control exceeded a 0.94 profile score there.',
    challenge:'With no imported signal, run zero detuning. The arms must agree. Then vary the detector threshold and patch size. A delay that disappears under small changes is weak evidence for a stable distance.',
    proofs:[
      proof('CliffordMotherPrimitive','cliffordMotherEnergy_cl02_eq_kuramoto','The planar Clifford bond energy specializes to Kuramoto energy.',0),
      proof('UnifiedAlignmentCliffordCLRLivingSlabAndKirchhoffThresholds','unified_alignment_clifford_clr_survival_and_monotonicity','For fixed positive alignment and positive response parameters a unique positive U(1) equilibrium exists exactly when c times r exceeds four.')
    ],
    sources:[{label:'Separate 4D gravity results and controls',url:'/data/physics/spacetime.json'}],
    links:[{label:'Compare models of spacetime',url:'/physics/spacetime/'}]
  },
  init:initialWave,step:stepWave,event:waveEvent,measure:readWave,rows:waveRows,
  metrics:{
    elapsed:['Pulse age','',2,'Wave time since the latest launch.'],
    live:['Live arrival','',2,'Wave time at the first absolute displacement crossing. Blank until detected.'],
    fixed:['Fixed arrival','',2,'Matched fixed-link baseline with the same detection level.'],
    delay:['Extra time','',2,'Living arrival minus fixed arrival. Negative means earlier.'],
    distance:['Separation','sites',1,'Straight distance in the starting mesh.'],
    center:['Patch centre K','',3,'Mean of the incident living links at the centre.'],
    pulse:['Live displacement','',4,'Signed test amplitude at the receiver.'],
    control:['Fixed displacement','',4,'Simultaneous displacement in the control.']
  },
  probe(s) {
    const d=readWave(s);
    const text=d.delay===null?'Waiting for both crossings.':Math.abs(d.delay)<1e-6?'The arrivals match.':
      'The live pulse arrived '+Math.abs(d.delay).toFixed(2)+' wave units '+(d.delay>0?'later.':'earlier.');
    return 'Receiver ('+s.target%W+', '+Math.floor(s.target/W)+'). '+text+(s.incoming?' Both copies started with your 32 phase samples.':'');
  },
  contact(s){return waveContact(s.live.f);},
  sound(s){
    const {elapsed,fixed,live}=readWave(s);
    const decay=t=>t===null?0:Math.exp(-.91*Math.max(0,elapsed-t));
    return [{hz:196,level:decay(0),pan:0},
      {hz:392,level:decay(fixed),pan:-.9},{hz:392,level:decay(live),pan:.9}];
  },
  renderer
};

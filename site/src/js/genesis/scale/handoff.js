import {prepare,step,action} from './audit.js';
import {linkLaw,scaleProof,localProof} from '../notation.js';
import {pixels} from '../gl.js';
import {waveContact,TAU} from '../world/field.js';

function box({width:w,height:h}){
  const l=Math.min((w-20)/4,(h-50)/3);
  return {l,x:(w-4*l)/2,y:(h-3*l)/2-7};
}
function renderer(canvas) {
  const c=canvas.getContext('2d',{alpha:false});
  const teal='#6adfcf', gold='#e7ac63', bad='#f47a6d';
  function hand(x,y,u,v,r,ink) {
    c.beginPath();c.arc(x,y,r,0,TAU);c.strokeStyle=ink+'70';c.lineWidth=.78;c.stroke();
    c.beginPath();c.moveTo(x,y);c.lineTo(x+r*u,y-r*v);c.strokeStyle=ink;c.lineWidth=1.07;c.stroke();
    c.beginPath();c.arc(x+r*u,y-r*v,Math.max(.7,.083*r),0,TAU);c.fillStyle=ink;c.fill();
  }
  return {
    pick(u,v,info){
      const {l,x,y}=box(info);
      const a=(u*info.width-x)/(4*l),b=(v*info.height-y)/(3*l);
      return a<0||a>1||b<0||b>1?null:{x:a,y:b};
    },
    draw(s,p,info) {
      const {l,x,y}=box(info),d=pixels(canvas,info),{width:w,height:h,view}=info;
      const {map:{blocks,faces,picked,cols,rows},f}=s;
      c.setTransform(d,0,0,d,0,0);
      c.fillStyle='#040b14';c.fillRect(0,0,w,h);
      const size=l*4/cols, cell=l*4/f.w;
      blocks.forEach((a,i)=>{
        const px=x+(i%cols)*size,py=y+Math.floor(i/cols)*size;
        const safe=p.policy==='blind'||(p.policy==='guard'&&a.safe);
        const tint=safe?teal:gold;
        c.fillStyle=tint+'12';
        c.fillRect(px+1,py+1,size-2,size-2);
        if(view==='fine'||(view!=='means'&&!safe)) {
          for(let u=0;u<+p.block;u++) for(let v=0;v<+p.block;v++) {
            const index=a.start+u+v*f.w;
            hand(px+(u+.5)*cell,py+(v+.5)*cell,f.x[index],f.y[index],cell*.39,tint);
          }
        } else {
          c.shadowColor=tint;c.shadowBlur=5*d;
          hand(px+size*.5,py+size*.5,a.x,a.y,size*.31,tint);
          c.shadowBlur=0;
        }
      });
      for(const face of faces) {
        const px=x+size*face.x,py=y+size*face.y;
        const ink=face.wrong?bad:face.grouped?teal:gold;
        const n=size*.38;
        c.strokeStyle=ink+(face.wrong?'ff':face.grouped?'61':'c4');
        c.lineWidth=face.wrong?3:1;
        c.beginPath(); c.moveTo(px-(face.right?0:n),py-(face.right?n:0));
        c.lineTo(px+(face.right?0:n),py+(face.right?n:0)); c.stroke();
      }
      const m=faces[picked],px=x+m.x*size,py=y+m.y*size;
      c.strokeStyle='#fff3cf';c.lineWidth=1.6;c.beginPath();c.arc(px,py,Math.max(5,size*.17),0,TAU);c.stroke();
      c.fillStyle='#c1ced7';c.textAlign='center';
      c.font='12px "Inter Variable",sans-serif';
      c.fillText('Mint folds   ·   Amber stays fine   ·   Red misses',w/2,h-9,w-14);
      if(x>185) {
        c.textAlign='left';const left=Math.max(12,x*.125);
        for(const [i,[name,value]] of [
          ['Selected seam',m.grouped?'Folded':'Fine'],
          ['Measured gap',m.defect.toFixed(6)],['Error bound',m.guard.toFixed(6)],['Clearance',m.margin.toFixed(6)]
        ].entries()){
          const ty=h/2-102+i*60;
          c.fillStyle='#9eb9c4';c.font='12px "Inter Variable",sans-serif';c.fillText(name,left,ty);
          c.fillStyle='#ede5cc';c.font='20px "Newsreader Variable",serif';c.fillText(value,left,ty+23);
        }
      }
    }
  };
}
const columns=['i','j','k','c','bulk','variance','tiltA','tiltB','covariance','curvature','mismatch','guard','margin','expected','forecast','defect','safe','grouped','chosen','wrong','residual'];
export const handoff={
  id:'handoff',title:'The folding frontier',question:'Which details can the next scale let go?',
  lead:'Mint seams can fold. Amber seams still need every clock. Touch a seam to inspect the decision.',
  kind:'model',rate:16,accent:'#88e4cf',accepts:['pulse'],
  init:prepare,step,event:action,renderer,measure:s=>s.out,contact:s=>waveContact(s.f),
  rows:s=>({columns,rows:s.map.faces.map(f=>columns.map(k=>f[k]))}),
  probe(s) {
    const m=s.map.faces[s.map.picked];
    return `This seam ${m.grouped?'uses the grouped forecast':'keeps the fine read'}. Its estimated bound is ${m.guard.toPrecision(3)}, the actual gap is ${m.defect.toPrecision(3)}, and the forecast sits ${m.margin.toPrecision(3)} from the threshold. ${m.wrong?'The two decisions differ.':'The decisions agree.'}`;
  },
  point:'Select a seam. Enable Touch disturbs to change the local clocks.',
  views:[['guarded','Frontier'],['fine','All clocks'],['means','Group hands']],
  actions:[{id:'stir',label:'Stir here',help:'Make a local phase disturbance around the selected seam.'},
    {id:'edge',label:'Flip a seam',help:'Turn one whole column half a turn.'}],
  controls:[
    {id:'block',label:'Clocks per side',options:['2','4','8','16'].map(k=>[k,k+' × '+k]),value:'4',help:'Choose how many nearby sites to represent by their unnormalised mean.'},
    {id:'tolerance',label:'Error budget',min:.0001,max:.02,step:.0001,value:.002,help:'Largest acceptable one-step difference in mean link strength.'},
    {id:'policy',label:'Resolution',options:[['guard','Check each seam'],['fine','Always fine'],['blind','Always fold · control']],value:'guard',help:'The control deliberately ignores both the tolerance and the decision margin.'},
    {id:'threshold',label:'Decision threshold',min:.6,max:3.7,step:.001,value:1.35,advanced:true,help:'Ask whether the next mean link will strictly exceed this value.'},
    {id:'touch',label:'Touch disturbs',value:false,advanced:true,help:'Send a kick at the selected location.'},
    {id:'regime',label:'Surround',value:'patch',options:[['patch','An active rim'],['smooth','A gentle wave'],['edge','A contrary seam'],['rough','Disorder']],advanced:true,restart:true,help:'The contrary seam points the other way in just one boundary column.'}
  ],
  presets:[
    {title:'A hidden boundary',params:{regime:'edge',block:'16',threshold:1.35},try:'Inspect the middle seam at tick zero.',notice:'The bulk order looks strong, but the opposing hands across this seam invalidate the grouped read.'},
    {title:'Trust the mean blindly',params:{regime:'edge',block:'16',policy:'blind',threshold:1.35},try:'Set the threshold to 1.35 and pause at the beginning.',notice:'The red seams choose the wrong side of the threshold.'},
    {title:'A wave with room to fold',params:{regime:'smooth',block:'4'},try:'Stir the selected seam.',notice:'The local area can open again as the uncertainty grows.'}
  ],
  metrics:{
    coverage:['Folded','%',1,'Fraction of interface reads made at coarse resolution.'],
    errors:['Wrong decisions','',0,'Threshold calls that differ from the fine reference.'],
    maxError:['Worst gap','',6,'Maximum difference of any chosen one-step read from its full calculation.'],
    violations:['Bound misses','',0,'All faces tested against the bound with numerical padding.'],
    residual:['Identity error','',12,'Worst residual in the three-term error decomposition.'],
    energy:['Energy residual','',11,'Difference between full bond energy and the sum inside and across groups.'],
    tilt:['Largest tilt','',4,'Distance between a face mean and its block mean.'],
    maxBudget:['Largest bound','',6,'Worst padded one-step envelope, including rejected faces.'],
    selectedError:['Here · measured gap','',7,'Absolute error of the grouped prediction, even where rejected.'],
    allowed:['Here · bound','',7,'Predicted upper bound with numerical slack.'],
    margin:['Here · clearance','',7,'Distance from predicted K to the decision threshold.'],
    selectedFine:['Here · full read','',7,'Mean of the updated links.'],
    selectedFold:['Here · folded read','',7,'Updated mean link.'],
    selectedCov:['Here · covariance','',7,'Link response and alignment co-vary.'],
    selectedCurve:['Here · curvature','',7,'Mean response differs from response of the mean.'],
    selectedShape:['Here · geometry','',7,'Facing clocks disagree with the dot product of the two group means.']
  },
  steps:[
    {title:'Find a boundary',try:'Change the block size. Select the seam between two clocks.',notice:'If the edge differs from its interior, a long average hand can be misleading.'},
    {title:'Break the prediction',try:'Use Trust the mean blindly. Rewind to zero.',notice:'The average can place the next strength on the wrong side of the threshold.'},
    {title:'Restore the guard',try:'Switch Resolution to Check each seam.',notice:'A face reads the full calculation when either its error or its decision is in doubt.'}
  ],
  science:{
    principle:'Summing every bond inside and across blocks preserves total energy. Predicting tomorrow from those totals is harder. The strength of a boundary, the way its hands face, and how those two vary together can all matter.',
    equations:[{
      tex:String.raw`[[mean|\bar K]]=\frac{1}{[[n|m]]}\sum_e [[bond|K_e]],\qquad [[align|c_*]]=[[a|M_A]]\cdot [[b|M_B]]`,
      terms:{
        mean:['Mean link','K bar','Use a mean for the learning rule, even though energies add.','state'],
        n:['Face size','m','Number of unique links shared by these groups.','param'],
        bond:['One bond','K sub e','Strength of link e on the boundary.','struct'],
        align:['Group alignment','c star','Both angle and internal order matter.','state'],
        a:['Left group','M sub A','Vector average of all hands in block A. Its length measures order.','state'],
        b:['Right group','M sub B','Vector average over B. We keep both lengths in the dot product.','state']
      },note:'A long arrow means that most hands within the block agree. It says less about the boundary than you might expect.'
    },linkLaw,{
      tex:String.raw`[[err|hB]] < \min\!\left([[tol|\epsilon]],\left|[[forecast|\widehat K^+]]-[[threshold|T]]\right|\right)`,
      terms:{err:['Error allowance','h times B','The step length times the geometric rate bound. It includes spread in K, disagreement and boundary tilt.','struct'],
        tol:['Tolerance','epsilon','How much error you allow in the next mean link.','param'],
        forecast:['Coarse forecast','K hat plus','Take one Euler step from the average link, using group alignment.','state'],
        threshold:['Threshold','T','Which side of this value will the fine forecast land on?','param']},
      note:'The browser adds a small numerical cushion before applying this strict test. Equality calls for a fine read.'
    }],
    method:'A 64 × 48 live sheet advances at step 0.04. For each seam, compute both forecasts on the same pre-step state. Bound the difference with Foundation Module 92, including variance, boundary tilt and dispersion. Keep a fine reading wherever the proof budget lacks room. A group displays individual hands if any adjacent seam must stay fine. Export the table to inspect all terms. The 10⁻¹² padding is a numerical precaution.',
    limits:'This instrument audits one-step decisions and keeps a full shadow calculation running. It does not benchmark a faster solver. A repeated handoff needs propagated bounds or a new measurement. The continuum and atomic models have additional physical assumptions.',
    challenge:'Find a falsely confident mean at high bulk order. Hold the state still, change only the threshold and check whether the guard ever accepts a wrong decision.',
    proofs:[scaleProof('cliffordMotherEnergy_block_partition','Partition the full directed energy into internal and external bond terms.'),
      scaleProof('intensive_clr_three_term_identity','The drift difference decomposes exactly into covariance, curvature and geometry.'),
      scaleProof('boundary_tilt_obstruction_counterexample','High bulk order alone cannot certify a representative face.'),
      scaleProof('geometric_block_rotor_clr_fidelity_u1_su2','Bound the error of an intensive interface rate under unit-vector and positivity assumptions.'),
      localProof('face_euler','Scale the circular drift theorem to a single Euler step.'),localProof('strict_read','A strict margin preserves the threshold comparison.'),localProof('next_level','Include inherited error after amplification at the next level.')],
    links:[{url:'/curriculum/coarse-graining/',label:'When does grouping work?'},{url:'/physics/primitive/',label:'One energy, many systems'}]
  }
};

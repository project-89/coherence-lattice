import {calibrationRows,countGroups,gates,sleepRows} from './records.js';

const $=s=>document.querySelector(s);
// Old links into the preprint's illustrations should still land on the
// illustration, even though those sections now start folded.
function revealAnchor() {
  const target=document.getElementById(location.hash.slice(1));
  if (!target) return;
  for (let p=target.closest('details'); p; p=p.parentElement.closest('details')) p.open=true;
  if (target.closest('details') || target.id==='circuits') {
    requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
  }
}
revealAnchor();
window.addEventListener('hashchange',revealAnchor);

async function record(id) {
  const reply=await fetch($(id).href);
  if(!reply.ok) throw Error('Reading copy unavailable');
  return reply.json();
}
const names=new Map([
  ['Pos_LM_128Hz_Nominal','Reference setting'],
  ['Pos_LM_64Hz_LowRate','Lower sampling rate'],
  ['Pos_LM_256Hz_HighRate','Higher sampling rate'],
  ['Pos_LM_OOS_WeakGain_HighNoise','Weak signal, high noise'],
  ['Pos_LM_OOS_SlowHighGain','Slow response, high gain'],
  ['Decoy_Linear_Coupled_SelfLoop','Linear feedback loop'],
  ['Decoy_Coupled_NL_Seizure','Coupled nonlinear burst'],
  ['Decoy_Coupled_Rank1_Oscillator','Single shared rhythm'],
  ['Decoy_FF_DAG_NonAbelian','One-way chain'],
  ['Decoy_Linear_Critical_LTI','Long-lived linear response'],
  ['Decoy_Chaotic_Plastic_NoSelf','Adaptive chaos, no self-model'],
  ['Decoy_ReadOnly_SelfProbe','Read-only self-monitor'],
  ['Decoy_NL_StuartLandau_LimitCycle','Repeating cycle'],
  ['Decoy_NL_Anesthetized','Suppressed dynamics'],
  ['Decoy_NL_Seizure','Nonlinear burst'],
  ['Decoy_Pink_Noise_Null','Pink noise'],
]);

// A wiring diagram is a guide to the recorded designs. Counts come from
// the original per-seed flags and stay fixed as the reader changes the
// exploratory selection below.
function showCircuits(groups) {
  const designs={
    observer:['Decoy_ReadOnly_SelfProbe','The monitor can follow the body. Disturbing the monitor cannot change what the body does next.'],
    linear:['Decoy_Linear_Coupled_SelfLoop','The monitor can steer the body and hear back. The two touches still add up exactly, so the order check fails.'],
    adaptive:['Pos_LM_128Hz_Nominal','In this reference design the loop closes and the first touch changes the effect of the second.'],
  };
  const chart=$('#circuits');
  const update=()=>{
    const id=chart.querySelector('input:checked').value;
    const [label,note]=designs[id];
    const group=groups.find(g=>g.label===label);
    const tally=active=>{
      const {passed}=countGroups([group],active).groups[0];
      return passed.filter(Boolean).length+' / '+passed.length;
    };
    chart.dataset.design=id;
    $('#self-count').textContent=tally(['S_pass']);
    $('#all-count').textContent=tally(gates);
    $('#circuit-note').textContent=note;
  };
  update();
  chart.addEventListener('change',update);
  chart.hidden=false;
  if (location.hash==='#circuits') revealAnchor();
}

async function calibration() {
  const input=calibrationRows(await record('#synthetic-data'));
  const controls=[...document.querySelectorAll('[name=gate]')];
  const target=$('#designed-dots'),decoy=$('#control-dots');
  const lines=input.map(({label,target:positive,decisions})=>{
    const slot=document.createElement('div');
    slot.className='trial-line';
    const title=document.createElement('span');
    title.textContent=names.get(label)||label;
    slot.append(title);
    const dots=document.createElement('span');
    dots.className='dots';
    dots.setAttribute('aria-hidden','true');
    const points=decisions.map(()=>dots.appendChild(document.createElement('i')));
    const stat=document.createElement('span');
    stat.className='stat';
    slot.append(dots,stat);
    (positive?target:decoy).append(slot);
    return {points,stat};
  });
  const original=countGroups(input);
  const update=()=>{
    const selected=controls.filter(c=>c.checked).map(c=>c.value);
    const missing=gates.filter(k=>!selected.includes(k));
    const result=countGroups(input,selected);
    for (const [i,g] of result.groups.entries()) {
      const {points,stat}=lines[i];
      g.passed.forEach((yes,j)=>points[j].classList.toggle('lit',yes));
      stat.textContent=g.passed.filter(Boolean).length+'/'+g.passed.length;
    }
    $('#target-count').textContent=result.hits+' / '+result.targets;
    $('#decoy-count').textContent=result.alarms+' / '+result.decoys;
    const query=new URLSearchParams({scene:'decoys',loops:selected.includes('L_poised'),
      complex:selected.includes('late_C_pass'),steering:selected.includes('S_pass'),
      order:selected.includes('F_pass'),path:false});
    $('#decoys-lab').href='../genesis/?'+query;
    $('#restore').disabled=!missing.length;
    $('#score-label').textContent=missing.length ? 'Your rule · exploratory recount' : 'Original four checks · synthetic calibration';
    const explanation = missing.length===0 ?
      'Two misses, both in the noisy group. Try switching off “Does order matter?”' :
      !selected.length ? 'With no conditions, every run passes. A useful instrument must reject convincing imitations.' :
      missing.length>1 ? 'This combination accepts '+(result.hits-original.hits)+' more intended cases and '+result.alarms+' controls compared with the original rule.' :
      ({
        F_pass:'Linear feedback can pass the other checks. Reversing the order of two inputs helps expose that imitation.',
        late_C_pass:'Exactly the same decisions. The test for variety did no unique work here. It needs a tougher comparison.',
        S_pass:'Some systems with rich responses pass even though they lack the proposed kind of self-model.',
        L_poised:'Removing the check on returning activity admits controls. The other checks alone cannot exclude them.',
      })[missing[0]];
    $('#score-note').textContent=explanation;
    $('#score-live').textContent=result.hits+' of '+result.targets+' intended cases and '+result.alarms+' of '+result.decoys+' controls pass. '+explanation;
  };
  for(const c of controls) c.addEventListener('change',update);
  $('#restore').addEventListener('click',()=>{for(const c of controls)c.checked=true;update();});
  update();
  showCircuits(input);
  $('#switchboard').hidden=false;
  $('#no-scores').hidden=true;
}

async function sleep() {
  const results=sleepRows(await record('#sleep-data'));
  const body=$('#measures');
  for(const row of results) {
    const tr=body.insertRow();
    const name=document.createElement('th');
    name.scope='row';
    name.textContent=row.name;
    tr.append(name);
    for(const [value,pass] of [
      [Number(100*row.fraction).toFixed(1)+'%',row.fraction>=.5],
      [row.wake+'/12',row.wake>=10],[row.rem+'/12',row.rem>=9],
    ]) {
      const cell=tr.insertCell();
      cell.textContent=value+(pass?' ✓':'');
      if(pass)cell.className='passes';
    }
  }
  $('#sleep-results').hidden=false;
}

// The prose and links remain usable if a browser cannot fetch the raw files.
calibration().catch(()=>{$('#no-scores').textContent='The interactive recount could not load. The original counts and source files are below.';});
sleep().catch(()=>{$('#sleep-results').hidden=true;});

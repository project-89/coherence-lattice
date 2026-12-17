// Read the existing experiment rows. The interactive switches recombine
// recorded pass flags. No new trials, fitted cutoffs or participant data.
export const gates=['L_poised','late_C_pass','S_pass','F_pass'];

export function calibrationRows(data) {
  if(data.schema_version !== 'protocols-v0.9-calibration-v2') throw Error('Unknown calibration edition');
  const groups=data.regimes.map(r=>{
    const decisions=r.per_seed.map(row=>{
      if(gates.some(key=>typeof row[key]!=='boolean')) throw Error('Missing decision');
      if(row.full4_pass!==gates.every(key=>row[key])) throw Error('Inconsistent rule');
      return Object.fromEntries(gates.map(key=>[key,row[key]]));
    });
    if(decisions.length!==r.n_seeds) throw Error('Incomplete regime');
    return {label:r.label,target:r.expected_full4,decisions};
  });
  if(groups.reduce((n,g)=>n+g.decisions.length,0)!==data.total_runs) throw Error('Incomplete calibration');
  return groups;
}

export function countGroups(groups,active=gates) {
  if(!active.every(key=>gates.includes(key))) throw Error('Unknown test');
  const result={hits:0,targets:0,alarms:0,decoys:0,groups:[]};
  for(const {label,target,decisions} of groups) {
    const passed=decisions.map(row=>active.every(key=>row[key]));
    result[target?'targets':'decoys']+=passed.length;
    result[target?'hits':'alarms']+=passed.filter(Boolean).length;
    result.groups.push({label,target,passed});
  }
  return result;
}

// Reproduce the NHD-REM O3 rule in run_nhd_rem.py on the reported N2 rows.
// Direction was chosen from the sign of each raw wake vs deep sleep contrast.
export function sleepRows(data) {
  return Object.entries(data.brain_arm_anphy_clean8).map(([name,item])=>{
    const {f_surv:fraction,w_gt_n3:wake,r_gt_n3:rem}=item.null_decomp.ex_n2;
    const keep=fraction>=.5 && wake>=10 && rem>=9;
    if(![fraction,wake,rem].every(Number.isFinite) || keep!==item.full_O3_survivor)
      throw Error('Inconsistent sleep record');
    return {name,fraction,wake,rem,keep};
  });
}

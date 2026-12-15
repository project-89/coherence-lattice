export const linkEquation = {
  tex:String.raw`[[rate|\dot K]]=[[coherence|c]]\,[[ratio|\frac{I_1(K)}{I_0(K)}]]-[[relaxation|\frac{K}{3}]]`,
  terms:{
    rate:['Changing coupling','K dot','The change of one link per unit of relaxation time. The frozen control sets it to zero.','state'],
    coherence:['Alignment','c','An electronic observable evaluated at the selected nuclear positions.','state'],
    ratio:['Circular response','I one over I zero','The ratio of modified Bessel functions at the current coupling K.','op'],
    relaxation:['Relaxation','K over three','The loss term 2K/r with lattice coordination r equal to six.','param'],
  },
  note:'The U(1) CliffordCLR calculation uses unit rate. Above c = 2/3 a small positive coupling can grow.',
};
export const chemistryLink = {url:'/physics/chemistry/',label:'The one-electron molecular ion'};
export const bondSource = {url:'/data/genesis/matter-bonds.json',label:'LP-096 R1 · bonding and failed He₂ check'};
export const reactionSource = {url:'/data/genesis/matter-reactions.json',label:'LP-096 R1 · paths, barriers and controls'};
export const torsionSource = {url:'/data/genesis/matter-torsion.json',label:'LP-096 R1 · formamide scan and density sections'};

// Sonification only. A change of two coupling units doubles the pitch.
export function linkTones(left,right) {
  return [left,right].map((k,i)=>({hz:196*2**(k/2),level:.45,pan:i ? .7 : -.7}));
}

export const cases = {
  R1:{
    title:'H₂ + D exchange', caption:'H₂ + D → H + HD',
    zero:'Separated H₂ + D', levels:['Exchange saddle','Archive · QMC'],
    atoms:['H','H','D'], camera:[1.14,.3,.15], size:1.12,
    pairs:[[0,1],[1,2]], scaffold:[],
    note:'The deuterium mass enters the path. The barrier uses separated H₂ and D as its zero.',
  },
  R2:{
    title:'Proton transfer', caption:'Malonaldehyde',
    zero:'Optimized minimum', levels:['Transfer saddle','Archive · CCSD(T)'],
    atoms:['O','C','C','C','O','H','H','H','H'], camera:[-.27,-.31,.085],
    pairs:[[0,5],[4,5]], scaffold:[[0,1],[1,2],[2,3],[3,4],[2,6],[1,7],[3,8]],
    note:'The hydrogen moves between two oxygens. The barrier uses the optimized minimum.',
  },
  R3:{
    title:'Chloride exchange', caption:'Cl⁻ + CH₃Cl',
    zero:'Entrance complex', levels:['Central barrier','Archive · CCSD(T)'],
    atoms:['C','H','H','H','Cl','Cl'], camera:[-.738,-.24,-.08],
    pairs:[[0,5],[0,4]], scaffold:[[0,1],[0,2],[0,3]],
    note:'The small path segment spans only the saddle region. The central barrier uses the entrance complex.',
  },
  R4:{
    title:'Diels–Alder ring', caption:'Butadiene + ethylene',
    zero:'Separated fragments', levels:['Ring closure','Archive · approx.'],
    atoms:[...'CCCCCCHHHHHHHHHH'], camera:[.04,-.24,-.06], size:.75, guide:[3,4],
    pairs:[[0,1],[0,5]], scaffold:[[1,2],[2,3],[4,5],[1,6],[2,7],[0,8],[0,9],[3,10],[3,11],[4,12],[4,13],[5,14],[5,15]],
    note:'The reference uses fragments relaxed separately from the saddle. A matching butadiene conformation in the comparison is unverified. The links never cross.',
  },
  R5:{
    title:'Amide formation', caption:'HCOOH + NH₃ · TS1',
    zero:'HCOOH + NH₃', levels:['TS1 · addition','TS2 · dehydration'],
    atoms:[...'COOHHNHHH'], camera:[.492,.16,-.375], size:.82, guide:[1,6],
    pairs:[[5,6],[0,5]], scaffold:[[0,1],[0,2],[0,3],[2,4],[5,7],[5,8]],
    note:'TS1 tracks addition. Dehydration has a separate saddle but no path in this receipt. Both heights use separated reagents.',
  },
  R6:{
    title:'Fluoride attack', caption:'F⁻ + CH₂FCl · A',
    zero:'Saddle A · no absolute height', levels:['A · C–Cl loss','B · C–F exchange'],
    atoms:['C','H','H','F','F','Cl'], camera:[-1.03,.32,-.13],
    pairs:[[0,5],[0,4]], scaffold:[[0,1],[0,2],[0,3]],
    note:'Only channel A has a path. The energy gap compares saddle B with saddle A. An absolute barrier is unavailable.',
  },
};
export function barrier(row) {
  return row.barrier_kcal ?? row.central_barrier_kcal ?? row.ts1_barrier_vs_sep_kcal ?? null;
}
export function comparison(row) {
  return row.lit_QMC_barrier_kcal ?? row.lit_CCSDT_barrier_kcal ?? row.lit_CCSDT_central_kcal ?? null;
}

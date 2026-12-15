// A small reusable vocabulary for the local proof and symbol inspector.
// A mark always belongs to a specific equation, even if the glyph is reused.
export function localProof(decl, note) {
  return {repo:'genesis',file:'Genesis.lean',decl:'Genesis.'+decl,note};
}
export function foundationProof(unit, decl, note) {
  return {repo:'foundation',rev:'8991bf39354599224e3a1d93f606bccffdbddafa',
    file:'Foundation/Rung2_Matter_3D/'+unit+'.lean',
    decl:'Foundation.Rung2.'+unit+'.'+decl,note};
}
export const scaleProof = (decl,note) => foundationProof(
  'AdaptiveMetaOscillatorCoarseGrainingAndScaleHandoff',decl,note);
export const linkProof = (decl,note) => foundationProof(
  'UnifiedAlignmentCliffordCLRLivingSlabAndKirchhoffThresholds',decl,note);

export const clockLaw = {
  pad:'pull',
  tex:String.raw`[[speed|\dot\theta_i]]=[[free|\omega_i]]+[[sum|\sum_{j\sim i}]] [[link|K_{ij}]] [[pull|\sin(\theta_j-\theta_i)]]`,
  terms:{
    speed:['How fast the hand turns','theta dot sub i','The instantaneous rate of clock i. One whole turn spans two pi radians.','state'],
    free:['Free motion','omega sub i','How fast this clock turns when it has no neighbours.','param'],
    sum:['Listen locally','sum over j next to i','Add one pull from each connected neighbour.','op'],
    link:['Coupling','K sub i j','A link between this clock and its neighbour. The link can change with experience.','struct'],
    pull:['Tug','sine of theta j minus theta i','Which way and how hard to turn. A neighbour a quarter-turn ahead pulls you forward most strongly.','op']
  },
  note:'Try a quarter turn. The same link that pulls one clock ahead holds the other back.'
};
export const linkLaw = {
  pad:'link',
  tex:String.raw`[[change|\dot K]]=[[gain|\eta]]\left([[agree|c]]\,[[ratio|R_0(K)]]-[[decay|\tfrac{2K}{r}]]\right)`,
  terms:{
    change:['Link motion','K dot','The rate of change of a coupling. The frozen control sets this rate to zero.','state'],
    gain:['Learning speed','eta','Sets how fast a link can change. Here it is 0.65 per unit time.','param'],
    agree:['Local alignment','c','The cosine of the angle between neighbours. It can be negative.','state'],
    ratio:['Circular response','R zero of K','The ratio I one over I zero of modified Bessel functions. A response that saturates at strong coupling.','op'],
    decay:['Release','two K over r','Links also relax. Here r is eight. Even a strong link needs continuing agreement.','param']
  },
  note:'The coherence learning rule (CLR) in the circle model. Alignment and relaxation compete on each bond.'
};
export const linkTheorem = linkProof('alignedCliffordCLR_U1_is_gradient',
  'Alignment enters the circular learning rule through a potential. This is a statement about the drift, with the alignment held fixed.');
export const twinTheorem = localProof('matched_twin',
  'With equal starting states, the same deterministic updates and inputs preserve equality at every tick.');

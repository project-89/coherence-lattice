// Fixed nuclei, one electron and a hydrogen 1s orbital of unit exponent on
// each site. Hartree atomic units. See Atkins & Friedman, Molecular Quantum
// Mechanics, hydrogen molecule–ion LCAO example, eq 8.25.
// All energies here include nuclear repulsion and subtract E(H) = -1/2.
export const overlap = r => Math.exp(-r)*(1+r+r*r/3);
export function separationEnergy(r, sign) {
  const direct=1/r-(1+1/r)*Math.exp(-2*r);
  const exchange=(1+r)*Math.exp(-r);
  return 1/r-(direct+sign*exchange)/(1+sign*overlap(r));
}
export function wave(r, sign) {
  const scale=1/Math.sqrt(2*Math.PI*(1+sign*overlap(r)));
  return (x,y)=>{
    const a=x+r/2,b=x-r/2;
    return (Math.exp(-Math.sqrt(a*a+y*y))+sign*Math.exp(-Math.sqrt(b*b+y*y)))*scale;
  };
}
// Module 96, twoCenterMeasuredCoherence. The occupations in the comparison
// are hypothetical two-electron cases, separate from the H₂⁺ energy chart.
export function coherence(s, bonding, antibonding) {
  return 2*s/(1+s*s)*Math.max(0,bonding-antibonding)/(bonding+antibonding);
}
export const low=1, high=9;
export const curve=Array.from({length:(high-low)*100+1},(_,i)=>{
  const r=low+i/100;
  return {r,plus:separationEnergy(r,1),minus:separationEnergy(r,-1)};
});
export const minimum=curve.reduce((a,b)=>a.plus<b.plus?a:b);

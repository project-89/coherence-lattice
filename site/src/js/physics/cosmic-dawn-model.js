// The expansion is rounded to keep the arithmetic transparent. One marked
// wavelength is illustrative. It does not represent a particular spectral peak.
export const stretchToday=1100;
export const reference=2.725; // the published COBE/FIRAS v1 reference
export function expand(factor) {
  if(!(factor>=1 && factor<=stretchToday))throw new RangeError('From last scattering to the present only');
  return {microns:factor,temperature:reference*stretchToday/factor,redshiftToToday:stretchToday/factor-1};
}
const h=6.62607015e-34, c=299792458, k=1.380649e-23;
export const GHz=waveNumber=>waveNumber*100*c/1e9;
// Per unit frequency, SI to megajanskys per steradian (1 MJy = 10⁻²⁰ SI).
export function radiance(frequencyGHz,kelvin) {
  if(!(kelvin>0 && frequencyGHz>=0))throw new RangeError('Positive temperature and non-negative frequency required');
  if(frequencyGHz===0)return 0;
  const f=frequencyGHz*1e9;
  return 2*h*f**3/(c*c*Math.expm1(h*f/(k*kelvin)))*1e20;
}
export const stages=[
  ['Hot plasma','Before the sky cleared','Free electrons scattered light again and again. Follow one bright path through the fog.'],
  ['Neutral atoms','About 380,000 years','Electrons joined nuclei. With fewer free electrons in the way, much of the light began its long journey.'],
  ['Dark ages','Before the first stars','The afterglow faded from visible light. Gravity gathered gas into denser pockets.'],
  ['First stars','Within the first few hundred million years','Dense pockets of gas collapsed until stars lit up. The date of the very first star remains uncertain.'],
  ['Early galaxies','By about 300 million years','Stars gathered in young galaxies. Their ultraviolet light began stripping electrons from hydrogen again.'],
  ['Today','About 13.8 billion years','Stars light up our sky. Between them, a microwave receiver still picks up the glow of the young universe.']
];

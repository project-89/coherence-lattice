// At a point (u,v,z), the UHF density χᵀPχ depends on z and r=√(u²+v²).
// Only the projection integrates along the line of sight, contributing
// √(π/(α+β)) for each pair of Gaussian primitives.
// The retained orbitals are two s contractions and an axial p per atom.
// Omitted transverse occupations are measured in the source calculation.
export const projector=surface=>kernel(surface,true);
export const spatialDensity=surface=>kernel(surface,false);

function kernel(surface,projected) {
  const terms=surface.data.density.terms.flat();
  const channels=[];
  for(let i=0;i<terms.length;i++) for(let j=0;j<=i;j++) {
    const exponent=terms[i][0]+terms[j][0];
    const normalization=(i===j?1:2)*(projected?Math.sqrt(Math.PI/exponent):1);
    channels.push({i,j,exponent,normalization});
  }
  const n=channels.length;
  function radial(r) {
    return Float64Array.from(channels,t=>Math.exp(-t.exponent*r*r));
  }
  // At fixed axial position z the radial dependence is a sum of just
  // fifteen exponentials. Do the 9×9 contraction once per display column.
  function section(x) {
    const P=surface.matrix(x[1]-x[0],x[2]-x[1]);
    const basis=new Float64Array(15), weights=new Float64Array(n);
    const q=[0,0,0,1,2];
    function axial(z) {
      for(let a=0;a<3;a++) {
        const dz=z-x[a];
        for(let k=0;k<5;k++) {
          const [alpha,c]=terms[k];
          basis[5*a+k]=c*Math.exp(-alpha*dz*dz)*(k===4?dz:1);
        }
      }
      for(let k=0;k<n;k++) {
        const {i,j,normalization}=channels[k];
        let w=0;
        for (let a=0;a<3;a++) {
          const row=9*(3*a+q[i])+q[j];
          w+=basis[5*a+i]*(P[row]*basis[j]+P[row+3]*basis[j+5]+P[row+6]*basis[j+10]);
        }
        weights[k]=w*normalization;
      }
      return weights;
    }
    function sample(z,r) {
      const a=axial(z), b=radial(r);
      let y=0;
      for(let j=0;j<n;j++) y+=a[j]*b[j];
      return Math.max(0,y);
    }
    return {axial,sample};
  }
  return {n,radial,section};
}

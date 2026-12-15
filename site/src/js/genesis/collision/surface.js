// R1 single-surface approximation in the two adjacent nuclear separations.
// Reflect the triangle once. The isotope changes the mass, not the charge.
function locate(knots, r) {
  let i = 0, j = knots.length-1;
  while (j-i>1) {
    const k = (i+j) >> 1;
    if (r < knots[k]) j = k;
    else i = k;
  }
  return i;
}

// Unequally spaced three-point derivative, including one-sided boundaries.
function derivative(knots, row, j) {
  const k = Math.min(row.length-3,Math.max(0,j-1));
  const x = knots[k], y = knots[k+1], z = knots[k+2], r = knots[j];
  const l = (row[k+1][1]-row[k][1])/(y-x);
  const h = (row[k+2][1]-row[k+1][1])/(z-y);
  return l + (h-l)*(2*r-x-y)/(z-x);
}

// Hermite interpolation and its derivative use the same cubic. p and q are
// endpoint derivatives in physical coordinates, not rescaled tangents.
function cubic(t, h, a,b,p,q) {
  return a + t*(h*p + t*(3*(b-a)-h*(2*p+q) + t*(2*(a-b)+h*(p+q))));
}
function slope(t, h, a,b,p,q) {
  return p + t*(6*(b-a)/h-4*p-2*q + t*(6*(a-b)/h+3*(p+q)));
}
function blend(x,y,a,b,c,d) {
  return (1-y)*((1-x)*a+x*b) + y*((1-x)*c+x*d);
}

function densityMatrices({density,knots,shortIndex}) {
  const bytes = atob(density.values);
  const view = new DataView(Uint8Array.from(bytes, s=>s.charCodeAt(0)).buffer);
  const table = knots.map(()=>[]);
  let pos = 0;
  for (let i=0; i<=shortIndex; i+=2) for (let j=i; j<knots.length; j+=2) {
    const m = new Float64Array(81), flipped = new Float64Array(81);
    for (let r=0; r<9; r++) for (let c=0; c<=r; c++) {
      const v = view.getInt16(pos,true)/density.scale;
      pos+=2;
      m[r*9+c] = m[c*9+r] = v;
      // Reversing the nuclei reverses the p_z basis functions as well.
      const rr = 6-3*Math.floor(r/3)+r%3, cc = 6-3*Math.floor(c/3)+c%3;
      const sign = (r%3===2) === (c%3===2) ? 1 : -1;
      flipped[rr*9+cc] = flipped[cc*9+rr] = v*sign;
    }
    table[i][j] = m;
    if (i!==j) table[j][i] = flipped;
  }
  return table;
}

export function makeSurface(data) {
  const {knots:k, shortIndex:s} = data;
  const table = k.map(()=>[]), matrices = densityMatrices(data);
  let n=0;
  for (let i=0; i<=s; i++) for (let j=i; j<k.length; j++) {
    const [v,p,q,c,d,spin] = data.grid[n++];
    table[i][j] = [v,p,q,c,d,spin];
    if (i!==j) table[j][i] = [v,q,p,d,c,spin];
  }
  // One mixed derivative shared at each knot ensures a C¹ potential.
  table.forEach((row,i) => row.forEach((a,j) => {
    a[6] = (derivative(k,row,j)+derivative(k,table[j],i))/2;
  }));
  function inside(a,b) {
    return Math.max(a,b)<=k.at(-1) && Math.min(a,b)>=k[0] && Math.min(a,b)<=k[s];
  }
  function index(a,b) {
    const i = locate(k,a);
    return i===s && b>=k[s] && a===k[s] ? s-1 : i;
  }
  function field(a,b) {
    if (!inside(a,b)) return null;
    const i=index(a,b), j=index(b,a);
    const u=k[i+1]-k[i], v=k[j+1]-k[j];
    const x=(a-k[i])/u, y=(b-k[j])/v;
    const A=table[i][j], B=table[i+1][j], C=table[i][j+1], D=table[i+1][j+1];
    const y0=cubic(x,u,A[0],B[0],A[1],B[1]), y1=cubic(x,u,C[0],D[0],C[1],D[1]);
    const q0=cubic(x,u,A[2],B[2],A[6],B[6]), q1=cubic(x,u,C[2],D[2],C[6],D[6]);
    const da=cubic(y,v,slope(x,u,A[0],B[0],A[1],B[1]),slope(x,u,C[0],D[0],C[1],D[1]),
      slope(x,u,A[2],B[2],A[6],B[6]),slope(x,u,C[2],D[2],C[6],D[6]));
    return {
      V:cubic(y,v,y0,y1,q0,q1), da, db:slope(y,v,y0,y1,q0,q1),
      c1:blend(x,y,A[3],B[3],C[3],D[3]), c2:blend(x,y,A[4],B[4],C[4],D[4]),
      spin:blend(x,y,A[5],B[5],C[5],D[5]),
    };
  }
  function matrix(a,b) {
    if (!inside(a,b)) return null;
    const i=index(a,b)&~1, j=index(b,a)&~1;
    const x=(a-k[i])/(k[i+2]-k[i]), y=(b-k[j])/(k[j+2]-k[j]);
    const A=matrices[i][j], B=matrices[i+2][j], C=matrices[i][j+2], D=matrices[i+2][j+2];
    const P=new Float64Array(81);
    for(let l=0;l<81;l++) P[l]=blend(x,y,A[l],B[l],C[l],D[l]);
    return P;
  }
  return {data,field,matrix};
}

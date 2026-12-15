// A second, explicitly independent-atom view of an archived structure. It
// uses the neutral T0 atlas, even for charged molecules. It never enters a
// molecular energy, a pair alignment or a geometry optimizer.
import {alpha, AQUA, field, GOLD, graph, graphBox, graphIndex, ICE, label, line, MUTED, ring, TAU, turn} from './art.js';
import {BOHR_ANGSTROM, cap, nearest, proof, readData} from './physics.js';

export const scatterSource = {label:'LP-096 T0 · independent-atom form factors',url:'/data/genesis/matter-scattering.json'};
export const scatterProof = proof(96,'radial_form_factor_debye_E3_psd_and_transfer_law',
  'The Debye sum for real atomic amplitudes and three-dimensional positions is nonnegative and unchanged by rigid motions. The theorem does not assign molecular charges.');
export const scatterEquation = {
  tex:String.raw`[[intensity|I(k)]]=\sum_{a,b}[[factor|f_a(k)f_b(k)]]\,[[average|\operatorname{sinc}(k d_{ab})]]`,
  terms:{
    intensity:['Debye intensity','I of k','Scattered intensity averaged over all viewing directions, in squared electron units.','state'],
    factor:['Atomic amplitudes','f a of k times f b of k','Two isolated neutral-atom form factors from the LP-096 atlas. Deuterium uses hydrogen.','param'],
    average:['Angular average','sinc of k d a b','Sine divided by its argument with value one at zero. Distance is in ångströms and momentum in inverse ångströms.','op'],
  },
  note:'Diffraction uses neutral free atoms, even for ions. Mint shows the rotational mean and gold the sum without interference. The disk divides directional intensity by the isolated sum, interpolating atomic amplitudes between saved momenta. Its dark centre omits k below 0.3 Å⁻¹. The guide behind the molecule sums projected free-atom densities.',
};
export const scatterControl = {id:'envelope',label:'Free-atom guide',value:true,advanced:true,
  help:'Show the sum of projected densities of independent neutral atoms. This visual guide excludes bond charge, including in the ionic reactions.'};
export const scatterMetrics = {
  k:['Scattering k','Å⁻¹',4,'Selected momentum sample in the independent-atom diffraction view.'],
  debye:['Debye mean','e²',4,'Calculated orientation average for the current structure. Ionization and molecular charge redistribution are omitted.'],
};

let table;
export async function prepareScattering() {
  if (!table) table=await readData('genesis/matter-scattering');
}
const neutral = a => table.elements[a==='D'?'H':a];
export const kAt = index => table.k[index];
export const sampleIndex = x => Math.round(x*(table.k.length-1));
export const scatterReadout = (spec,coords,index) => ({
  k:kAt(index),debye:coords?debye(spec.atoms.map(neutral),coords,index):null,
});
export function debye(rows,xyz,index,arm='living') {
  const k = kAt(index)*BOHR_ANGSTROM;
  let total = 0;
  for (let i=0; i<rows.length; i++) {
    const f=rows[i][arm][index];
    total+=f*f;
    for (let j=0; j<i; j++) {
      const d=k*Math.hypot(xyz[i][0]-xyz[j][0],xyz[i][1]-xyz[j][1],xyz[i][2]-xyz[j][2]);
      total+=2*f*rows[j][arm][index]*(d ? Math.sin(d)/d : 1);
    }
  }
  return total;
}

// Sum actual T0 isolated atom columns in image space before compressing
// intensity. Cores underneath the nucleus markers use the same input.
export function envelopePainter() {
  let cached;
  return function paint(g,nodes,k,w,h) {
    const key=nodes.map(a=>[a.x,a.y,a.symbol]).join()+','+[w,h,k];
    if (cached?.key!==key) {
      const width=Math.ceil(Math.min(720,w)),height=Math.ceil(width*h/w);
      const columns=nodes.map(a=>({x:a.x,y:a.y,q:neutral(a.symbol).column}));
      const img=field(width,height,(u,v)=>{
        let total=0;
        for (const {x,y,q} of columns) {
          const dx=u*w-x, dy=v*h-y;
          const r2=(dx*dx+dy*dy)/(k*k);
          if (r2>=81) continue;
          const t=128*Math.sqrt(Math.sqrt(r2)/9),i=Math.min(127,Math.floor(t));
          total+=q[i]+(q[i+1]-q[i])*(t-i);
        }
        return Math.log1p(62*total)/Math.log(310);
      },13);
      // Fade the final image, never the density that locates a contour.
      const layer=img.getContext('2d');
      layer.globalCompositeOperation='destination-in';
      for (const axis of [[0,0,width,0],[0,0,0,height]]) {
        const fade=layer.createLinearGradient(...axis);
        for (const [v,a] of [[0,0],[.075,.25],[.19,1],[.81,1],[.925,.25],[1,0]])
          fade.addColorStop(v,alpha(ICE,a));
        layer.fillStyle=fade;
        layer.fillRect(0,0,width,height);
      }
      cached={key,img};
    }
    g.save();
    g.globalAlpha=.45;
    g.drawImage(cached.img,0,0,w,h);
    g.restore();
  };
}

// A polar lookup avoids evaluating complex exponentials per output pixel.
// Interpolate amplitudes between the true 24 k radii, then evaluate the
// analytic phases on a denser polar mesh to resolve interference fringes.
// Normalization by the independent intensity reveals destructive interference.
function plane(rows,xy,res) {
  const n=256, m=128;
  const intensity=new Float64Array(m*(n+1));
  const first=kAt(0),last=table.k.at(-1);
  const step=Math.log(last/first)/(table.k.length-1);
  for (let j=0;j<m;j++) {
    const radius=first+(last-first)*j/(m-1), k=radius*BOHR_ANGSTROM;
    const r=Math.log(radius/first)/step, a=Math.min(table.k.length-2,Math.floor(r)), t=r-a;
    const amplitudes=rows.map(row=>(1-t)*row.living[a]+t*row.living[a+1]);
    const base=amplitudes.reduce((sum,v)=>sum+v*v,0);
    for (let i=0;i<=n;i++) {
      const a=TAU*i/n, u=Math.cos(a)*k, v=Math.sin(a)*k;
      let real=0,imag=0;
      for (let l=0;l<rows.length;l++) {
        const phi=u*xy[l][0]+v*xy[l][1], f=amplitudes[l];
        real+=f*Math.cos(phi);
        imag+=f*Math.sin(phi);
      }
      intensity[j*(n+1)+i]=(real*real+imag*imag)/base;
    }
  }
  return field(res,res,(x,y)=>{
    const u=2*x-1,v=1-2*y;
    const radius=Math.sqrt(u*u+v*v)*last;
    if (radius<first||radius>last) return 0;
    const j=(radius-first)/(last-first)*(m-1);
    const i=n*(.5+Math.atan2(v,u)/TAU);
    const col=Math.min(n-1,Math.floor(i)),row=Math.min(m-2,Math.floor(j));
    const a=i-col,b=j-row,k=row*(n+1)+col;
    const t=(1-b)*((1-a)*intensity[k]+a*intensity[k+1])+b*((1-a)*intensity[k+n+1]+a*intensity[k+n+2]);
    return Math.asinh(t*.82)/Math.asinh(Math.min(rows.length,6)*.82);
  },13);
}

export function diffractionView() {
  let cache;
  return function draw(g,info,spec,coords,index) {
    const {width:w,height:h,yaw=0,pitch=0,zoom=1,dpr=1}=info;
    if (!coords) {
      label(g,'No coordinates for this sample',w/2,h/2,MUTED,'center');
      return ()=>null;
    }
    const side=w>1.55*h && w>520;
    const edge=(side?Math.min(w*.48,h*.77):Math.min(w*.85,h*.55))*zoom;
    const cx=side?w*.265:w*.5,cy=side?h*.5:h*.335;
    const res=cap(Math.round(edge*dpr),160,700);
    const angle=[yaw,pitch,res].join();
    if (cache?.coords!==coords || cache.angle!==angle) {
      const pose=turn(...spec.camera), orbit=turn(yaw,pitch);
      const xy=coords.map(a=>orbit(...pose(...a)));
      const rows=spec.atoms.map(neutral);
      const average=table.k.map((_,i)=>debye(rows,coords,i));
      const origin=table.k.map((_,i)=>rows.reduce((sum,a)=>sum+a.living[i]**2,0));
      cache={coords,angle,img:plane(rows,xy,res),average,origin};
    }
    g.save();
    g.beginPath();
    g.rect(0,0,side ? .51*w : w,side ? h : .636*h);
    g.clip();
    g.drawImage(cache.img,cx-edge/2,cy-edge/2,edge,edge);
    ring(g,cx,cy,edge/2,alpha(AQUA,.48));
    ring(g,cx,cy,edge*kAt(index)/12,ICE);
    g.restore();
    const box=side?{x:w*.57,y:.30*h,w:.37*w,h:.39*h}:graphBox(w,h,.73,Math.max(.085,24/h));
    const compact=w<490;
    label(g,compact?'Free atoms':'Neutral atoms · directional slice',w*.06,h*.055,MUTED,'left',compact?10:11);
    label(g,kAt(index).toFixed(3)+' Å⁻¹',w*.94,h*.055,ICE,'right',compact?10:11);
    graph(g,box,table.k,[{values:cache.average,colour:AQUA},{values:cache.origin,colour:GOLD,points:false}],index,
      {title:'Debye mean',value:cache.average[index].toFixed(2)+' e²',axis:'k · Å⁻¹',left:'0.3',right:'6'});
    if(side) {
      line(g,box.x,.83*h,box.x+21,.83*h,GOLD);
      label(g,'Isolated sum',box.x+27,.83*h,GOLD);
    }
    return (x,y) => {
      const i=(side?x<.52:y<.64)?nearest(table.k,12*Math.hypot(w*x-cx,h*y-cy)/edge):graphIndex(box,table.k,w*x);
      return {x:i/(table.k.length-1),y:.5};
    };
  };
}

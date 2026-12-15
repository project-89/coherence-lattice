import {TAU} from './field.js';
import {fraction} from './listener.js';

export function lens(s,info) {
  return s?.ear?({light:1,trace:2,sectors:3}[info.view]||0):0;
}
export function inscribe(s,data) {
  const {ear:e,f}=s;
  for(let i=0;i<32;i++) {
    const a=e.body.phase[i], b=e.shadow.phase[i];
    data.set([Math.cos(a),Math.sin(a),e.body.edges[i],e.body.joint[i]],4*i);
    data.set([Math.cos(b),Math.sin(b),e.measured[i],e.margin[i]],128+4*i);
    const j=e.ports[i];
    data.set([Math.cos(f.phase[j]),Math.sin(f.phase[j]),e.lift[i],i===e.mark&&e.pulses?1:0],256+4*i);
  }
  return {name:'listener',w:32,h:3,data};
}

// The curls are visual interpolation. Every data-dependent feature samples
// the ring, the matched copy or the tide at the same simulation tick.
export const listenerLight=String.raw`
uniform sampler2D listener;
uniform float ringLens, portR, flash;
vec4 strand(float i, int row){
  return texelFetch(listener,ivec2(int(mod(i+32.,32.)),row),0);
}
vec3 organ(vec2 p){
  float r=length(p), angle=atan(p.y,p.x);
  float sector=angle*32./tau;
  float j=floor(sector+.5),t=sector-j;
  float dR=portR*extent.x;
  vec4 body=strand(j,0), twin=strand(j,1), shore=strand(j,2);
  vec2 dir0=dir(j*tau/32.);
  bool paired=ringLens>1.5&&ringLens<2.5;
  bool fold=ringLens>2.5;
  float magnitude=abs(twin.z);
  float difference=1.-exp(-2700.*magnitude);
  vec3 turquoise=vec3(.19,.92,.99);
  vec3 violet=vec3(.62,.55,1.);
  vec3 heat=mix(vec3(.12,.35,.51),amber,difference);
  vec3 ink=paired?heat:mix(turquoise,vec3(1.,.61,.28),.5+.5*body.y);
  if(fold)ink=twin.w>1e-12?turquoise:copper;
  float R=dR*.734;
  float node=max(1.55,min(6.,dR*.021));
  float a=length(p-dir0*R), b=length(p-dir0*dR);
  vec3 c=vec3(0.);
  float along=(r-R)/(dR-R);
  float rad=r/R;
  float last=0.;
  float val=mod(sector,32.),idx=floor(val);
  vec4 A=strand(idx,0), B=strand(idx+1.,0);
  vec2 turn=mix(A.xy,B.xy,fract(val));
  float gap=1.-exp(-2700.*abs(strand(idx,1).z));
  vec3 arc=paired?mix(vec3(.11,.29,.40),amber,gap):mix(ice,chalk,.33);
  c+=arc*(line(r-R,.5+min(1.95,A.z*.47))+.38*glow(r-R,5.));
  // A second, much narrower circumference encodes the matched witness.
  if(paired){
    float rr=R*(.831-.133*gap);
    c+=arc*(.6*line(r-rr,.85)+gap*.42*glow(r-rr,12.));
    c+=violet*.74*pointLight(p-dir0*R*.831,node*.65);
    c+=violet*.6*glow(length(p-dir0*R*.831-vec2(twin.x,-twin.y)*node*2.),node*.48);
  }
  if(fold){
    float segment=mod(sector+.5,twin.w>1e-12?4.:1.);
    float fade=smoothstep(0.,.12,segment)*smoothstep(0.,.12,(twin.w>1e-12?4.:1.)-segment);
    c+=ink*fade*(line(r-.75*R,2.1)+.39*glow(r-.75*R,6.));
  }
  if(along>=0.&&along<=1.){
    float current=abs(shore.z);
    float distanceToStrand=t*tau/32.*r+sin(pi*along)*shore.z*.014*dR;
    float k=sat(body.w*.28);
    float dotT=fract(age*.015+.18*j);
    float travel=(along-(shore.z>0.?1.-dotT:dotT))*(dR-R);
    vec3 fwd=shore.z>0.?amber:turquoise;
    c+=fwd*(.15+.7*k)*line(distanceToStrand,.38+k);
    c+=fwd*min(1.,current*2.)*glow(distanceToStrand,1.8)*(1.2*g(travel/4.)+.21);
  }
  if(r>R*.5){
    c+=ink*.58*pointLight(p-dir0*R,node);
    c+=chalk*glow(a,node*.63);
    c+=ink*line(a-node*2.7,.55)*.5;
    c+=chalk*.96*glow(length(p-dir0*R-vec2(body.x,-body.y)*node*2.7),node*.54);
    vec3 pigment=mix(chroma(shore.xy),chalk,.26);
    c+=pigment*pointLight(p-dir0*dR,node*.61)*.78;
    c+=pigment*line(r-dR,.53)*.51;
    if(shore.w>.5){
      c+=chalk*line(a-4.*node,.7)*.76;
      c+=amber*glow(a-2.*flash,3.)*exp(-.038*flash)*1.37;
    }
  }
  // The inner rosette is the sine projection of the clock hands, interpolated
  // around the ring. Spacing between bands also shows the local cosine.
  if(rad<.89){
    float av=turn.y, cv=turn.x;
    float u=.42+.133*av;
    float wave=(rad-u)*R;
    float waviness=sin(angle*8.+1.5*cv)*.30;
    float trail=sat((u-rad)*4.+.5);
    vec3 B0=mix(vec3(.89,.35,.22),turquoise,sat(.49+.48*cv));
    if(paired)B0=mix(vec3(.23,.22,.49),amber,gap);
    float strands=0.;
    for(int i=0;i<7;i++){
      float k=float(i)/6.;
      float rr=(u*(.46+.54*k)+.036*cv*sin(pi*k)+.016*waviness)*R;
      strands+=(line(r-rr,.46)+.25*glow(r-rr,3.))*(.19+.56*k);
    }
    c+=B0*(.1*glow(wave,21.)+.51*strands+.4*glow(wave,3.));
    c+=B0*.16*glow(length(p),R*.2)*trail;
    c+=chalk*.58*pointLight(p,max(1.32,R*.014));
  }
  return c;
}
`;

export function drawLoop(c,s,info,side,offset) {
  const view=lens(s,info);
  if(!view)return;
  const e=s.ear, {width:w,height:h}=info;
  const x=w/2-side*offset[0],y=h/2-side*offset[1];
  const d=side*fraction,r=d*.734;
  const fill=(rad,ink)=>{c.beginPath();c.arc(x,y,rad,0,TAU);c.fillStyle=ink;c.fill();};
  fill(d*1.1,'#071322cb');fill(r,'#05111bd9');
  c.beginPath();
  for(let i=0;i<32;i++){
    const v=i*TAU/32,r0=r*(.42+.133*Math.sin(e.body.phase[i]));
    c.lineTo(x+r0*Math.cos(v),y+r0*Math.sin(v));
  }
  c.closePath(); c.strokeStyle='#95f7fd';c.lineWidth=1.5;c.stroke();
  for(let i=0;i<32;i++){
    const v=i*TAU/32,t=Math.cos(v),u=Math.sin(v);
    const col=view===3?(e.margin[i]>1e-12?'#86e3dc':'#f68b61'):view===2?
      (Math.abs(e.measured[i])>1e-6?'#ffd687':'#537a93'):'#91eade';
    c.strokeStyle=col;c.lineWidth=.8+e.body.edges[i]*.4;
    c.beginPath();c.arc(x,y,r,v,v+TAU/32);c.stroke();
    c.beginPath();c.moveTo(x+t*d,y+u*d);c.lineTo(x+t*r,y+u*r);
    c.strokeStyle=e.lift[i]>0?'#ffcd88':'#7bceeb';c.stroke();
    c.beginPath();c.moveTo(x+t*r,y+u*r);
    c.lineTo(x+t*r+8*Math.cos(e.body.phase[i]),y+u*r-8*Math.sin(e.body.phase[i]));c.stroke();
    c.beginPath();c.arc(x+t*r,y+u*r,Math.max(2,.02*d),0,TAU);c.fillStyle=col;c.fill();
    if(view===3){
      c.strokeStyle=col;c.lineWidth=3;c.beginPath();
      const start=v-.5*TAU/32,combined=e.margin[i]>1e-12;
      if(!combined||i%4===0)c.arc(x,y,.74*r,start+.02,start+(combined?4:1)*TAU/32-.02);
      c.stroke();
    }
  }
}

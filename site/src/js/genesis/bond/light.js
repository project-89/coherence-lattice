import {shader} from '../gl.js';
import {density} from './orbitals.js';

// A slice through the molecular axis. All colours are monotone functions of
// density before the addition of contour lines, film grain and viewing light.
// Evaluate each primitive in the shader at every pixel. No cached frames.
const field=`
uniform vec4 plane;
uniform vec3 measure;
uniform vec3 exponents;
uniform vec3 amplitude;
float chi(vec2 q){return dot(amplitude,exp(-exponents*dot(q,q)));}
void main(){
  vec2 at=vec2(gl_FragCoord.x,screen.y-gl_FragCoord.y)/dpr;
  vec2 v=(at-plane.xy)/plane.z;
  float h=measure.x*.5;
  float a=chi(v+vec2(h,0)), b=chi(v-vec2(h,0));
  float rho=measure.y*sq(a+b)+measure.z*sq(a-b);
  float l=log(1.+rho*1200.)/6.;
  float ink=log2(1.+rho*640.);
  float d=abs(fract(ink)-.5), width=clamp(.65*fwidth(ink),.004,.18);
  float iso=1.-smoothstep(.02*width,1.4*width,d);
  float mask=1.-smoothstep(.68,1.,length(v)/plane.w);
  float dust=hash(floor(at*dpr));
  vec3 skyColour=sky(at*1.37)*.57;
  vec3 spectrum=mix(vec3(.04,.17,.39),vec3(.1,.89,.85),smoothstep(.0,.94,l));
  spectrum=mix(spectrum,vec3(1.,.9,.68),smoothstep(.86,1.22,l));
  vec3 light=spectrum*pow(max(0.,l),.66);
  light+=vec3(.21,.40,.45)*iso*sat(l*3.)*.68;
  float point=pow(dust,23.)*.5+.09*(dust-.5);
  light+=vec3(.3,.55,.6)*point*sat(l*8.);
  light+=.17*vec3(.02,.53,.79)*exp(-.58*dot(v,v));
  frag=vec4(min(vec3(1.),skyColour+light*mask),1.);
}`;

function software(canvas,terms){
  const g=canvas.getContext('2d',{alpha:false});
  // A smaller numerical section here keeps the CPU fallback interactive.
  return {
    draw(s,info,box){
      const {x,y,scale,reach}=box,step=Math.max(1,Math.max(info.width,info.height)/410);
      const width=Math.ceil(info.width/step),height=Math.ceil(info.height/step);
      canvas.width=width;canvas.height=height;
      const pixels=g.createImageData(width,height),out=pixels.data;
      for(let j=0;j<height;j++)for(let i=0;i<width;i++){
        const X=((i+.5)*info.width/width-x)/scale,Y=((j+.5)*info.height/height-y)/scale;
        const k=4*(j*width+i);
        const mask=Math.max(0,Math.min(1,(reach-Math.hypot(X,Y))/(.32*reach)));
        const rho=mask?density(terms,s.o,X,Y,0,s.w.u):0;
        const l=Math.log1p(1200*rho)/6, tint=mask*l**.67;
        const iso=+(Math.abs(Math.log2(1+640*rho)%1-.5)<.034)*mask;
        out[k]=4+14*tint+410*Math.max(0,l-.81)*mask+20*iso;
        out[k+1]=10+(35+152*l)*tint+44*iso;
        out[k+2]=20+(91+115*l)*tint+52*iso;
        out[k+3]=255;
      }
      g.putImageData(pixels,0,0);
    }
  };
}

export function lamp(terms){
  const canvas=document.createElement('canvas');
  const device=shader(canvas,field,c=>software(c,terms));
  const exponents=terms.map(t=>t[0]),amplitude=terms.map(t=>t[1]);
  return {
    draw(g,s,info,box){
      if(device.paint){
        const {x,y,scale,reach}=box;
        device.paint(info,{plane:[x,y,scale,reach],exponents,amplitude,
          measure:[s.o.r,(1+s.w.u)/(2*(1+s.o.s)),(1-s.w.u)/(2*(1-s.o.s))]});
      }else device.draw(s,info,box);
      g.drawImage(canvas,0,0,info.width,info.height);
    },
    destroy(){device.destroy?.();}
  };
}

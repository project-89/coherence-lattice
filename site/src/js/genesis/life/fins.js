import {circle,dot,light,stroke} from './glass.js';
import {W,H,TRAIL,short} from './pool.js';

const pearl=['#edfef7','#79f9db','#23ccbf','#2385b5'];
const rose=['#fff2d6','#ffbd8e','#ff805e','#aa486a'];
const lilac=['#fef2ff','#ddc5ff','#b490ff','#5d52cd'];
const fire=['#fffce0','#ffe390','#ffb34a','#f97437'];

// Draw the entire recent path in one continuous coordinate chart. Neighbour
// samples differ by less than a site, so each shortest lift is unique.
function trail(b,t,n) {
  const points=[[b.x,b.y]];
  let x=b.x,y=b.y;
  for(let i=1;i<=Math.min(n,t-(b.born??0),TRAIL-1);i++){
    const j=(t-i)%TRAIL;
    x+=short(b.trailX[j]-x,W); y+=short(b.trailY[j]-y,H);
    points.push([x,y]);
  }
  return points;
}
function glassTail(c,b,t,ink,pixel) {
  const pts=trail(b,t,74);
  if(pts.length<2)return;
  c.save();c.translate(-b.x,-b.y);
  const {radius:r}=b;
  const line=(i,side,width)=>{
    const p=pts[i],q=pts[i===0?1:i-1];
    const ang=Math.atan2(q[1]-p[1],q[0]-p[0])+(i===0?Math.PI:0);
    const off=side*width*r*(1-i/74)*(.8+.2*Math.cos(.32*i+b.heart));
    c.lineTo(p[0]-Math.sin(ang)*off,p[1]+Math.cos(ang)*off);
  };
  c.beginPath();
  for(let i=0;i<pts.length;i++)line(i,-1,.54);
  for(let i=pts.length-1;i>=0;i--)line(i,1,.54);
  c.closePath(); c.fillStyle=ink[2]+'19'; c.fill();
  for(let j=0;j<5;j++){
    const a=j*15, end=Math.min(pts.length,(j+1)*15+1);
    if(a>=end)break;
    c.globalAlpha=1-j*.2;
    for(const side of [-1,1,0]) {
      c.beginPath();
      for(let i=a;i<end;i++)line(i,side,.48);
      stroke(c,side?ink[2]+'83':ink[1]+'bd',Math.max(.62*pixel,side?.038:.078));
    }
    for(let i=a;i<end-1;i+=5) {
      const [x,y]=pts[i];
      dot(c,x,y,Math.max(.35*pixel,(.07+.035*Math.sin(i*.46+b.heart))*(1-i/80)),ink[0]+'cc');
    }
  }
  c.restore();
}

// The two luminous tips are the two sampling positions. Wing extension is
// a drawing of the two oscillator phases, never an input to the integrator.
function fin(c,phase,link,side,pixel,ink) {
  c.save();
  c.scale(1,side);
  const lift=.5+.5*Math.cos(phase);
  const tail=-1.4-.7*lift, wing=1.16+.96*lift;
  const g=c.createLinearGradient(.55,.25,-.55,wing);
  g.addColorStop(0,ink[2]+'05');g.addColorStop(.54,ink[2]+'43');
  g.addColorStop(.83,ink[1]+'53');g.addColorStop(1,ink[0]+'17');
  c.beginPath();
  c.moveTo(1.06,.23);c.bezierCurveTo(.85,wing*.72,.32,wing*1.15,tail,wing);
  c.bezierCurveTo(tail+.66,wing-.16,tail+.82,.68,-1.54,.3);
  c.bezierCurveTo(-.8,.06,.64,.09,1.06,.23);
  c.closePath();c.fillStyle=g;c.fill();
  stroke(c,ink[1]+'9c',Math.max(.035,.63*pixel));
  // Traces along the fin from its base toward the outer edge.
  c.beginPath();
  for(let i=1;i<=8;i++){
    const a=i/9;
    c.moveTo(.86-.75*a,.38);
    c.quadraticCurveTo(.24-.53*a,wing*(.25+.64*a),-.85+(tail+.85)*a,.49+(wing-.49)*a);
  }
  stroke(c,ink[0]+'65',Math.max(.02,.4*pixel));
  c.beginPath();c.moveTo(.64,.66);c.quadraticCurveTo(.26,wing*1.13,tail,wing);
  stroke(c,ink[0]+'c4',Math.max(.044,.7*pixel));

  c.beginPath(); c.moveTo(.38,.18); c.bezierCurveTo(1.26,.5,.83,1.18,1.65,1.52);
  stroke(c,ink[2]+'9e',Math.max(.074,.85*pixel));
  stroke(c,ink[0]+'ea',Math.max(.025+.016*link,.42*pixel));
  light(c,1.65,1.52,.56,ink[1]+'85');
  dot(c,1.65,1.52,.11+.06*lift,ink[0]);
  c.restore();
}

export function plankton(c,b,t,pixel,i,selected) {
  const ink=selected?fire:[pearl,rose,lilac,pearl,rose,pearl,pearl,lilac,pearl,lilac,rose,pearl][i%12];
  const pulse=.5+.5*Math.cos(b.heart);
  c.save();
  c.translate(b.x,b.y);
  glassTail(c,b,t,ink,pixel);
  c.rotate(b.yaw);
  c.scale(b.radius,b.radius);
  light(c,0,0,3.65,ink[2]+'46');
  c.beginPath();c.ellipse(0,0,1.57,.86,0,0,2*Math.PI);
  c.fillStyle='#03142eba';c.fill();
  fin(c,b.left,b.kl,-1,pixel,ink);
  fin(c,b.right,b.kr,1,pixel,ink);

  // The glass mantle is symmetric and anatomical embellishments are purely
  // illustrative. The core, feelers and path report actual model variables.
  const g=c.createLinearGradient(-1.8,.25,1.44,-.24);
  g.addColorStop(0,ink[3]+'16');g.addColorStop(.42,ink[2]+'ae');
  g.addColorStop(.68,ink[1]+'9a');g.addColorStop(.87,ink[2]+'7f');g.addColorStop(1,ink[0]+'ae');
  c.beginPath();c.moveTo(-1.95,0);
  c.bezierCurveTo(-.86,-.32,-.26,-1.28,1.05,-.64);
  c.quadraticCurveTo(2.07,0,1.05,.64);
  c.bezierCurveTo(-.26,1.28,-.86,.32,-1.95,0);
  c.fillStyle=g;c.fill();
  stroke(c,ink[1]+'e1',Math.max(.055,pixel*.74));
  c.beginPath();
  for(let j=0;j<6;j++){
    const x=-1.58+.225*j,y=.13+.094*j;
    c.moveTo(x,-y);c.quadraticCurveTo(x+.54,0,x,y);
  }
  stroke(c,ink[0]+'9b',Math.max(.035,pixel*.5));
  c.beginPath();c.moveTo(.27,-.56);c.quadraticCurveTo(1.13,-.87,1.41,-.12);
  stroke(c,ink[0]+'f4',Math.max(.083,pixel*.77));
  c.beginPath();c.moveTo(.35,.61);c.quadraticCurveTo(.79,.68,1.09,.52);
  stroke(c,ink[0]+'b0',Math.max(.054,pixel*.63));
  for(const side of [-1,1]){
    dot(c,.83,.39*side,.105,'#052238');
    dot(c,.88,.39*side,.054,ink[0]);
  }
  dot(c,0,0,.51,'#071429d7');
  circle(c,0,0,.47); stroke(c,ink[1]+'b3',.041);
  light(c,0,0,1.44,ink[2]+'87');
  dot(c,0,0,.17+.18*pulse,ink[0]);
  dot(c,.45*Math.cos(b.heart),.45*Math.sin(b.heart),.075,ink[0]);
  if(selected){
    for(const side of [1,-1]){
      c.beginPath();c.arc(0,0,2.59,side*1.72-.42,side*1.72+.42);
      stroke(c,ink[1]+'d8',Math.max(.064,pixel));
    }
  }
  c.restore();
}

export function thread(c,b,t,colour,pixel,dashed) {
  const pts=trail(b,t,TRAIL-1);
  c.save();
  if(dashed)c.setLineDash([.5,.37]);
  for(let j=0;j<6;j++) {
    const start=j*26;
    if(start+1>=pts.length)break;
    c.globalAlpha=1-j*.15;
    c.beginPath();
    for(let i=start;i<Math.min(pts.length,start+27);i++) c.lineTo(...pts[i]);
    stroke(c,colour+'25',Math.max(.4,pixel*2.75));
    stroke(c,colour,Math.max(.1,pixel*1.1));
  }
  c.restore();
}

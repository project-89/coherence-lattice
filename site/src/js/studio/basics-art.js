import {gold,ice,chalk,grid} from '../physics/observatory.js';
const notes={
  algebra:[
    'The book slides over a twelve-centimetre strip. Each tick is one centimetre.',
    'Both pans lose the same number of blocks. The sealed box stays on the left.',
    'The same length of golden thread breaks into equal pieces.',
    'Gold takes the first step. Blue takes the second. The white arrow takes you home.',
    'The post divides left from right. Count the squares on either side.',
    'The little mark shows the starting angle. The hand can make more than a full turn.'
  ],
  linear:['Gold is the three-block walk east. Blue is the signed northward leg. The white arrow joins start to finish.'],
  calculus:['The gold line joins two points on the curve. Shrink the interval to see it approach the blue tangent.'],
  odes:['The blue arrows show the velocity at each point. Gold marks the selected position. The stationary point is at two.'],
  simulation:['Gold follows the straight tangent for one step. Blue turns through the same time on the circle.']
};
export const caption=(id,i)=>notes[id]?.[i]||'';
const num=x=>Number(x.toFixed(2));
export function illustrate(v,id,i,x,y){
  const {ctx,w,h,line,text,star,arrow,circle,path}=v,c=w/2,m=h/2,r=h*.35;
  if(id!=="algebra"&&i>0)return extra(v,id,i,x,y);
  const a=c-Math.min(260,c-26),b=w-a;
  if(id==='algebra'){
    if(i===0){
      const dx=(b-a)/12,edge=a+x*dx;
      const silk=ctx.createLinearGradient(a,0,b,0);
      silk.addColorStop(0,'#fff3b9');silk.addColorStop(1,'#d9a154');
      ctx.fillStyle=silk;ctx.fillRect(a,m-14,b-a,28);
      for(let j=0;j<=12;j++)line(a+j*dx,m-14,a+j*dx,m-(j%3?6:-2),'#513e2a',1.5);
      ctx.save();ctx.shadowColor='#000b';ctx.shadowBlur=16;ctx.shadowOffsetX=-5;
      ctx.fillStyle='#bddeb7';ctx.fillRect(edge+3,m-61,w,120);
      ctx.fillStyle='#23465d';ctx.fillRect(edge,m-67,w,122);ctx.restore();
      line(edge+11,m-66,edge+11,m+54,'#739ea5',1.5);
      for(const k of [0,4]){
        const yy=m-53+k;line(edge+22+k,yy,w,yy,'#a7d9cf',.75);line(edge+22+k,yy,edge+22+k,m+41-k,'#a7d9cf',.75);line(edge+22+k,m+41-k,w,m+41-k,'#a7d9cf',.75);
      }
      line(a,m+73,b,m+73,grid);star(edge,m+73,4,gold);
      text('0',a,m+86);text('12',b,m+86);text(num(x)+' cm',Math.max(34,edge-12),m-37,gold,13);
    }
    if(i===1){
      const u=Math.min(18,w/18);
      const pan=(cx,n,box)=>{
        line(cx-3.15*u,m+13,cx+3.15*u,m+13,chalk,2);
        line(cx,m+15,cx,m+39,grid,3);
        for(let j=0;j<n;j++){
          ctx.fillStyle=ice;ctx.fillRect(cx+u*(j%5-2.5),m+11-u*(1+Math.floor(j/5)),u-2,u-2);
        }
        if(box){ctx.fillStyle=gold;ctx.fillRect(cx-u*1.5,m+11-4*u,3*u-2,2*u-2);text('?',cx,m+9-3*u,'#3a2a17',19);}
        text(box?'Box + '+n:String(n),cx,m+65,box?gold:ice);
      };
      pan(w*.25,7-x,true);pan(w*.75,10-x,false);
      line(w*.25,m+39,w*.75,m+39,grid,3);circle(c,m+39,5,gold,true);
      text('=',c,m,ice,22);
    }
    if(i===2){
      const d=(b-a)/x;
      for(let j=0;j<x;j++){
        const q=a+j*d;
        path(t=>[q+t*(d-4),m+12*Math.sin(Math.PI*t)],j%2?ice:gold,3);
        line(q,m-15,q,m-26,grid);
      }
      text(x+' × '+num(y)+' m'+(num(y)===y?'':' (rounded)'),c,m+54);
    }
    if(i===3){
      const xx=p=>a+(p+3)*(b-a)/12;
      for(let j=-3;j<=9;j++){line(xx(j),m-48,xx(j),m+45,j?grid:chalk,.7);if(j%3===0)text(j,xx(j),m+66);}
      arrow(xx(0),m-33,xx(3),m-33,gold,3);arrow(xx(3),m,xx(3+x),m,ice,3);
      arrow(xx(3+x),m+33,xx(0),m+33,chalk,3);
    }
    if(i===4){
      const u=Math.min((c-14)/6,(h-48)/6),z=h-24;
      ctx.fillStyle='#72eee666';ctx.fillRect(c,z,x*u,-Math.abs(x)*u);
      for(let j=0;j<=6;j++){
        line(c-6*u,z-j*u,c+6*u,z-j*u,grid,.7);
        line(c+j*u,z,c+j*u,z-6*u,grid,.7);line(c-j*u,z,c-j*u,z-6*u,grid,.7);
      }
      line(c,z,c,z-6*u,gold,2);star(c+x*u,z-Math.abs(x)*u,4,ice);
    }
    if(i===5){
      v.dial(c,m,r);v.hand(c,m,r,1,'#68949d');v.hand(c,m,r,y,gold);
      path(t=>{const q=1+t*(y-1),d=r*(.3+q*.05);return [c+d*Math.cos(q),m-d*Math.sin(q)]},ice,1.4);
    }
  }
  if(id==='linear'){
    const d=(h-36)/10;
    for(let j=-5;j<=5;j++){
      line(c-4*d,m+j*d,c+4*d,m+j*d,grid,.6);
      line(c+j*d,m-5*d,c+j*d,m+5*d,grid,.6);
    }
    const p=c-1.5*d,q=c+1.5*d;
    arrow(p,m,q,m,gold,4);arrow(q,m,q,m-x*d,ice,4);
    arrow(p,m,q,m-x*d,chalk,2);star(p,m,4,gold);star(q,m-x*d,4,ice);
    text('Home',p-28,m+16,gold);
  }
  if(id==='calculus'){
    const X=t=>a+(b-a)*(t-1)/3.25,Y=z=>h-18-z*(h-42)/16;
    path(t=>[X(1+t*3.1),Y((1+t*3.1)**2)],chalk,2);
    line(X(1),Y(0),X(4),Y(12),ice,1.7);
    line(X(1.5),Y(4-.5*y),X(4),Y(4+2*y),gold,2);
    star(X(2),Y(4),4,ice);star(X(2+x),Y((2+x)**2),4,gold);
    text('t = 2',X(2),Y(4)+25,ice);
  }
  if(id==='odes'){
    const X=u=>a+(b-a)*(u+4)/8;
    for(let j=-4;j<=4;j++){
      const dx=(2-j)*(b-a)/60;
      if(dx)arrow(X(j),m-28,X(j)+dx,m-28,ice,2);else circle(X(j),m-28,3,ice,true);
      text(j,X(j),m+44,chalk,12);
    }
    line(a,m+12,b,m+12,grid);line(X(2),m-47,X(2),m+24,ice,1);
    star(X(x),m+12,5,gold);arrow(X(x),m+12,X(x)+y*(b-a)/60,m+12,gold);
  }
  if(id==='simulation'){
    const R=h*.276,o=h*.64;
    v.dial(c,o,R);line(c+R,o,c+R,o-2*R,grid,1.5);
    arrow(c,o,c+R,o-R*x,gold,2.4);star(c+R,o-R*x,4,gold);
    v.hand(c,o,R,x,ice);circle(c,o,R,ice,false,1);
  }
}

notes.linear.push(
  'The dotted line drops the turning tip onto the ruler. Its shadow can point left.',
  'Each row slides in proportion to its height. The dot stays on the same grid crossing.',
  'Both paths begin pointing east. Gold reflects and then turns. Blue turns and then reflects.',
  'The gold tip can slide up or down while its blue shadow stays still.',
  'The unit arrow in gold becomes the blue arrow after a horizontal stretch. Look for a shared line.',
  'A circle becomes an ellipse. The long axis stays fixed while you change the short one.');
notes.calculus.push(
  'Gold counts outward travel. The blue area subtracts the part of the trip spent coming back.',
  'The moving tangent to the wave is horizontal at a crest or trough.',
  'Two strips of width x hug the rectangle. The bright corner has area x squared.',
  'The gold bar shows the part of the original eight units still present.',
  'Each line marks a constant height. Gold points uphill. Blue is the direction of your walk.',
  'The blue mark is the starting point. A longer step can carry the gold point past the summit.');
notes.odes.push(
  'The bead approaches the centre from the right. The inset magnifies the last tenth of the distance.',
  'Release at the same position each time. The vertical arrow is the initial velocity. The circle shows the amplitude.',
  'The damping force in blue always points against the velocity in gold. The two arrows use different scales.',
  'The gold force can lead or lag the blue velocity. When the signs disagree, the force takes energy away.');
notes.simulation.push(
  'Gold follows the straight steps and blue is the exact decay. Compare their endpoints at one second.',
  'The gold midpoint sets the slope of the blue step from the start. The pale curve shows exact decay.',
  'Blue updates both boxes together. Gold lets the second box read the first too soon. The extra height is the error.',
  'Gold follows a tangent and returns radially. Blue marks the intended turn. The pink arc is the missed angle.',
  'The two starting values shift by the same amount. The coloured squares show their areas afterwards.');
function extra(v,id,i,x,y){
  const {w,h,ctx,line,star,text,circle,path,arrow}=v;
  const {cos,sin,PI,exp,min,max,abs}=Math;
  const c=w/2,m=h/2,r=h*.36,a=24,b=w-24,u=x*PI/180,rose='#ff9fa4';
  const mark=(cx,cy,r,t,col)=>{arrow(cx,cy,cx+r*cos(t),cy-r*sin(t),col,2.5);star(cx+r*cos(t),cy-r*sin(t),3.8,col);};
  function box(x,y,w,h,col){ctx.fillStyle=col;ctx.fillRect(x,y,w,h);}
  function dash(...args){ctx.setLineDash([3,5]);line(...args);ctx.setLineDash([]);}
  if(id==='linear'){
    if(i===1){
      const z=h*.74,d=h*.58;
      line(c-d-8,z,c+d+8,z,grid);
      path(t=>[c+d*cos(t*PI),z-d*sin(t*PI)],grid);
      const end=c+d*cos(u);
      dash(end,z,end,z-d*sin(u),chalk);
      arrow(c,z,end,z,ice,5);mark(c,z,d,u,gold);text(num(y),end,z+25,ice);
    }
    if(i===2){
      const d=min((w-36)/15,(h-30)/4),o=c-d,base=h-24;
      for(let j=0;j<=3;j++)line(o+d*(j*x-2),base-d*j,o+d*(j*x+2),base-d*j,grid);
      for(let j=-2;j<=2;j++)line(o+d*j,base,o+(j+3*x)*d,base-3*d,grid);
      arrow(o,base,o+d,base,ice);arrow(o,base,o+x*d,base-d,ice);
      arrow(o,base,o+d*y,base-3*d,gold);star(o+d*y,base-3*d,4,gold);
    }
    if(i===3){
      v.dial(c,m,r);
      dash(c+r*cos(u),m-r*sin(u),c+r*cos(u),m+r*sin(u),chalk);
      mark(c,m,r,-u,ice);mark(c,m,r,u,gold);
    }
    if(i===4){
      const d=h*.095,z=c-1.25*d,q=c+.75*d;
      line(z-d,m,q+d,m,grid);line(q,m-4*d,q,m+4*d,grid);
      arrow(z,m,q,m,ice,5);dash(q,m,q,m-x*d,ice);arrow(z,m,q,m-x*d,gold);
      star(q,m-x*d,4,gold);text('2',c,m+18,ice);
    }
    if(i===5){
      const d=min((c-20)/3,r*.72);
      line(a,m,b,m,grid);line(c,25,c,h-25,grid);
      circle(c,m,d,grid);dash(c-2*d*cos(u),m+2*d*sin(u),c+2*d*cos(u),m-2*d*sin(u),chalk);
      arrow(c,m,c+3*d*cos(u),m-d*sin(u),ice,4);mark(c,m,d,u,gold);
      star(c+3*d*cos(u),m-d*sin(u),3,ice);
    }
    if(i===6){
      const d=min((c-20)/3,m/2.45);
      circle(c,m,d,grid);
      ctx.save();ctx.translate(c,m);ctx.rotate(-.38);
      for(let j=1;j<=6;j++)path(t=>[3*d*cos(2*PI*t)*j/6,x*d*sin(2*PI*t)*j/6],j===6?ice:'#295569',j===6?2:1);
      line(-3*d,0,3*d,0,ice);line(0,x*d,0,-x*d,gold,2);star(0,-x*d,4,gold);
      ctx.restore();
    }
  }
  if(id==='calculus'){
    if(i===1){
      const d=(b-a)/6;
      box(a,m-r*.8,d*min(3,x),r*.8,'#efbd6577');box(c,m,d*max(0,x-3),r*.8,'#8bddff66');
      line(a,m,b,m,grid);line(a,m-r*.8,c,m-r*.8,gold,2);line(c,m+r*.8,b,m+r*.8,ice,2);
      dash(a+d*x,m-r,a+d*x,m+r,chalk);text('out',a+d*1.5,m-24);text('back',b-d*1.5,m+24);
    }
    if(i===2){
      const X=t=>a+(b-a)*t/(2*PI);
      line(a,m,b,m,grid);
      path(t=>[X(t*2*PI),m-.7*r*sin(4*PI*t)],ice,2,220);
      const py=m-.7*r*sin(2*x);
      line(X(x-.3),py+.21*r*y,X(x+.3),py-.21*r*y,gold,2.3);star(X(x),py,5,gold);
    }
    if(i===3){
      const d=(h-32)/5,x0=c-d*(1+x/2),y0=m-d*(1.5+x/2);
      box(x0,y0,2*d,3*d,'#2e6271');box(x0+2*d,y0,x*d,3*d,'#87e0d8');
      box(x0,y0+3*d,2*d,x*d,'#6ba6cd');box(x0+2*d,y0+3*d,x*d,x*d,gold);
      text('2 × 3',x0+d,y0+d*1.5);
    }
    if(i===4){
      for(let j=0;j<8;j++){
        const d=(b-a)/8,p=a+j*d;
        box(p,m-26,d-4,52,'#234359');box(p,m-26,(d-4)*min(1,max(0,y-j)),52,gold);
      }
      text(num(y)+' of 8',c,m+57,gold);
    }
    if(i===5){
      ctx.save();ctx.translate(c,m);ctx.rotate(-Math.atan2(4,3));
      for(let j=-9;j<=9;j++)line(j*r*.29,-r*4,j*r*.29,r*4,grid);
      ctx.restore();mark(c,m,r,Math.atan2(4,3),gold);mark(c,m,.83*r,u,ice);
    }
    if(i===6){
      const X=z=>c+z*(w-54)/4,Y=z=>27+(h-54)*z*z/4;
      path(t=>[X(4*t-2),Y(4*t-2)],chalk,2);const end=1-2*x;
      arrow(X(1),Y(1),X(end),Y(end),grid);star(X(1),Y(1),4,ice);star(X(end),Y(end),5,gold);
    }
  }
  if(id==='odes'){
    if(i===1){
      for(let j=0;j<=1;j++){
        const d=(b-a)/(j?0.3:3),z=j?m+32:m-37;
        line(a,z,b,z,grid);text(j?'0.3':'3',b,z+19);text('0',a,z+19);
        if(y*d<=b-a)star(a+y*d,z,5,j?ice:gold);
      }
    }
    if(i===2){
      const d=r/3;
      line(a,m,b,m,grid);line(c,m-r,c,m+r,grid);circle(c,m,y*d,ice);
      arrow(c,m,c+d,m,ice);arrow(c+d,m,c+d,m-x*d,gold);star(c+d,m-x*d,4,gold);
    }
    if(i===3){
      const dx=(b-a)*x/9;line(c,m-56,c,m+56,grid);
      arrow(c,m-28,c+dx,m-28,gold,4);arrow(c,m+28,c-dx,m+28,ice,4);
      text('Velocity',c,m-60,gold);text('Drag',c,m+60,ice);
    }
    if(i===4){
      line(a,m,b,m,grid);
      for(const [phase,col] of [[0,ice],[u,gold]])path(t=>[a+(b-a)*t,m-r*sin(4*PI*t+phase)],col,2,200);
    }
  }
  if(id==='simulation'){
    if(i===1||i===2){
      const X=t=>a+(b-a)*t/(i===1?1:1.5),Y=f=>h-26-(h-54)*f;
      path(t=>[X(t*(i===1?1:1.5)),Y(exp(-t*(i===1?1:1.5)))],i===1?ice:chalk,2);
      if(i===1){
        const P=j=>(1-1/x)**j;
        for(let j=0;j<x;j++){
          line(X(j/x),Y(P(j)),X((j+1)/x),Y(P(j+1)),gold,1.7);circle(X(j/x),Y(P(j)),2,gold,true);
        }
        star(b,Y(y),4,gold);
      }else{
        line(a,Y(1),X(x*.5),Y(1-x*.5),gold,2);star(X(x*.5),Y(1-x*.5),4,gold);
        line(a,Y(1),X(x),Y(y),ice,2);star(X(x),Y(y),4,ice);
      }
    }
    if(i===3){
      const d=(b-a)/5;
      for(const [j,t] of [x,1-x,x,1-x+x*x].entries()){
        const p=a+d*(j+(j>1?1:0));
        box(p+3,m-r*.7,d-6,r*1.4,'#223b4e');box(p+3,m+r*.7,d-6,-t*r*1.4,j>1?gold:ice);
        text(num(t),p+d*.5,m+r*.7+17,chalk,12);
      }
      text('Together',a+d,m-r*.7-18,ice);text('In order',b-d,m-r*.7-18,gold);
    }
    if(i===4){
      const z=h*.64,d=h*.28,theta=Math.atan(x);
      v.dial(c,z,d);line(c+d,z,c+d,z-d*x,gold);dash(c+d,z-d*x,c,z,grid);
      mark(c,z,d,x,ice);mark(c,z,d,theta,gold);
      path(t=>[c+1.2*d*cos(theta+y*t),z-1.2*d*sin(theta+y*t)],rose,3);
    }
    if(i===5){
      const d=min(w/10,(h-48)/4);
      for(const [j,t] of [2+x,1+x].entries()){
        const q=c+(j?2.3:-2.3)*d,side=abs(t)*d;
        box(q-side/2,m-side/2,side,side,j?'#407783':'#9a783c');
        text((t<0?'('+num(t)+')':num(t))+'²',q,h-17,j?ice:gold);
      }
    }
  }
}

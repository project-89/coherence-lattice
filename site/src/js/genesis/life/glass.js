// All drawing is a function of the current tick. No accumulation buffer or
// wall time. View changes, screenshots and rewinding give identical scenes.
export const circle = (c,x,y,r) => {c.beginPath(); c.arc(x,y,r,0,2*Math.PI);};
export function dot(c,x,y,r,fill) {
  circle(c,x,y,r); c.fillStyle=fill; c.fill();
}
export function stroke(c,colour,width) {
  c.strokeStyle=colour; c.lineWidth=width; c.stroke();
}
export function light(c,x,y,r,colour) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,colour);
  g.addColorStop(.25,colour.slice(0,7)+Math.round(parseInt(colour.slice(7),16)*.48).toString(16).padStart(2,'0'));
  g.addColorStop(1,colour.slice(0,7)+'00');
  c.fillStyle=g; c.fillRect(x-r,y-r,2*r,2*r);
}
export function layer(canvas) {
  const c=canvas.getContext('2d',{alpha:false});
  function frame({dpr,width:w,height:h}) {
    const width=Math.round(w*dpr), height=Math.round(h*dpr);
    if(canvas.width!==width||canvas.height!==height){
      canvas.width=width; canvas.height=height;
    }
    c.setTransform(width/w,0,0,height/h,0,0);
    c.fillStyle='#040b14'; c.fillRect(0,0,w,h);
    c.lineCap=c.lineJoin='round';
    return c;
  }
  return frame;
}
export function rim(c,w,h,amount) {
  c.save();
  c.translate(w/2,h/2);
  c.scale(w/2,h/2);
  const g=c.createRadialGradient(0,0,.5,0,0,1.32);
  g.addColorStop(0,'#02091800');g.addColorStop(1,'#020918');
  c.globalAlpha=amount;
  c.fillStyle=g; c.fillRect(-1,-1,2,2);
  c.restore();
}

// Only short keys for overlaid series, or labels directly beneath each dish.
export function caption(c,text,x,y,size,color='#d7efe8') {
  c.save();
  c.font='500 '+size+'px "IBM Plex Mono", monospace';
  c.textBaseline='middle'; c.textAlign='center';
  c.lineWidth=3;c.strokeStyle='#020b17b0';
  c.strokeText(text,x,y);c.fillStyle=color;c.fillText(text,x,y);
  c.restore();
}

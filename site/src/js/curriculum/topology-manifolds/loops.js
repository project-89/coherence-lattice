// On the canvas positive y points down. In the lesson positive means anticlockwise.
// Include every chord in the test, even the short one added on release.
export function winding(path, cx, cy, radius, close=false) {
  let angle=0;
  const count=path.length;
  for (let i=1; i<count+(close?1:0); i++) {
    const p=path[i-1], q=path[i%count];
    const x=p.x-cx, y=cy-p.y, dx=q.x-p.x, dy=p.y-q.y;
    const length2=dx*dx+dy*dy;
    const t=length2?Math.max(0,Math.min(1,-(x*dx+y*dy)/length2)):0;
    if (Math.hypot(x+t*dx,y+t*dy)<=radius) return null;
    angle+=Math.atan2(x*dy-y*dx,x*(x+dx)+y*(y+dy));
  }
  const turns=angle/(2*Math.PI);
  return close?Math.round(turns)||0:turns;
}

export function torusLoop(points, width, height, tolerance) {
  if (points.length < 3) return null;
  const first=points[0];
  if (!points.some(p=>Math.hypot(p.x-first.x,p.y-first.y)>tolerance)) return null;
  const dx=points.at(-1).x-first.x, dy=first.y-points.at(-1).y;
  const a=Math.round(dx/width)||0, b=Math.round(dy/height)||0;
  if (Math.hypot(dx-a*width,dy-b*height)>=tolerance) return null;
  return [a,b];
}

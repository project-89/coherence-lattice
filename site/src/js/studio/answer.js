// Accept signed decimals, scientific notation and simple fractional answers.
export function readAnswer(value){
  const parts=value.trim().replaceAll('−','-').replace(',','.').split('/').map(s=>s.trim());
  if(parts.length>2||!parts.every(p=>/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(p)))return null;
  const x=Number(parts[0])/Number(parts[1]??1);
  return Number.isFinite(x)?x:null;
}
export function closeEnough(x,y){
  if(Math.abs(y)<1e-12)return Math.abs(x)<1e-9;
  return Math.abs(x-y)<=Math.min(.005,Math.abs(y)*.01)+Math.abs(y)*1e-6;
}

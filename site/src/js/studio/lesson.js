// A worked example is an executable one-parameter slice through a topic.
// Each course has one example per planned topic, in its existing order.
// Import {lesson as L} from './lesson.js'; export default {algebra:[L(...), ...]};
// Arguments, e.g.
// L(['Visible length',0,12,1,3,8], 'Hidden length', '12-x', 'twelve minus x',
//   x=>12-x, 4,
//   'A strip is twelve units long. Slide a cover across its right end. The slider shows the part you can see.',
//   'If you uncover one more unit, what happens to the hidden part?',
//   'It shrinks by one', 'It grows by one',
//   'The two lengths add to twelve. Subtract the visible length from both sides. At eight visible units the hidden part has length four.',
//   'bars')
// Graph kinds 'curve' continuous, 'bars' discrete integer samples (<=60),
// 'steps' piecewise constant. Use non-degenerate finite ranges. from,to
// are distinct initial and challenge values on the slider grid. fn(to)
// must match the independently calculated check number within 1e-6.
// The right-hand side (rhs) is raw KaTeX in x, NO dollar delimiters.
// x is automatically clickable, y is the output and the remaining formula
// has its own glossary. All cases are teaching calculations. The labelled
// starting value must be distinct from the prediction at the challenge.
// Keep prompts meaningful as x moves. Transfer question is conceptual,
// correct & misconception are two short choices in shuffled order.
export function lesson([input,min,max,step,from,to],output,rhs,pronounce,fn,check,idea,ask,correct,misconception,why,kind='curve') {
  return {input,min,max,step,from,to,output,rhs,pronounce,fn,check,idea,ask,correct,misconception,why,kind};
}

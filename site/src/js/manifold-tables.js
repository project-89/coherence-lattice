// The four single ingredients in the finite square-query game (R-P6).
// A reply is either the high partner of a low ingredient or an absence.
// The observer knows the possible keys, never which key is in play.
export const letters = ['A', 'B', 'C', 'D'];
export const tables = [{}, ...letters.flatMap((a, i) =>
  letters.slice(i + 1).flatMap(b => {
    const [c, d] = letters.filter(x => x !== a && x !== b);
    return [{ [a]: c, [b]: d }, { [a]: d, [b]: c }];
  })
)];

export function compatible(keys, replies) {
  return keys.filter(key => Object.entries(replies).every(([letter, value]) => key[letter] === value));
}

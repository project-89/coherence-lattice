// Shared data for the cover, archive card and paper page. On the server
// project() also makes a real last-frame fallback for script-free reading.
let request;
export function loadSentences() {
  const src = new URL('../labs/the-platonic-manifold/data/manifold_demo_data.json', import.meta.url);
  return request ??= fetch(src).then(async response => {
    if (!response.ok) throw new Error('Sentence map unavailable');
    const data = await response.json();
    const n = data.meta.n_points;
    if (!data.hero.frames.length || data.points_meta.dom_ids.length !== n ||
        data.hero.frames.some(frame => frame.pts.length !== n)) {
      throw new Error('Incomplete sentence snapshots');
    }
    return data;
  });
}

export function project([x, y, z], turn = 0) {
  const cos = Math.cos(turn), sin = Math.sin(turn);
  const a = x*cos + z*sin, b = z*cos - x*sin;
  // A fixed tilt keeps the stars and code clusters in view. All points use
  // the same camera and scale, including while following a different topic.
  const c = Math.cos(.32), s = Math.sin(.32);
  // Recorded coordinates have three decimal places. Clamp the shading
  // factor only, since rounding can put a point just outside the sphere.
  const depth = Math.max(0, Math.min(1, .5 + (b*c + y*s)/2));
  return [240 + 190*a, 240 - 190*(y*c - b*s), depth];
}

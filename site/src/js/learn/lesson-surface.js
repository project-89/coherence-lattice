import { setupHiDPICanvas, palette } from '../common.js';

// Move the legend below the scene on phones so its text remains readable.
export function lessonSurface(canvas, height, split, redraw) {
  const scale = 1.42;
  let narrow;
  function size() {
    const next = canvas.parentElement.clientWidth < 615;
    if (next === narrow) return;
    narrow = next;
    return setupHiDPICanvas(canvas, narrow ? split : 740, narrow ? height * (1 + scale) : height);
  }
  const ctx = size();
  new ResizeObserver(() => { if (size()) redraw(false); }).observe(canvas.parentElement);
  return {
    ctx,
    begin() {
      if (!narrow) return;
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, split, height * (1 + scale));
    },
    legend() {
      ctx.save();
      if (!narrow) return;
      ctx.translate(split / 2, height);
      ctx.scale(scale, scale);
      ctx.translate(-(740 + split) / 2, 0);
    },
    end() { ctx.restore(); },
  };
}

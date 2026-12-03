export function initCommon() {
  const root = document.documentElement;
  if (!root.getAttribute('data-theme')) {
    root.setAttribute('data-theme', 'light');
  }
  const toggle = document.querySelector('.theme-toggle');
  if (toggle) {
    toggle.addEventListener('click', () => {
      const cur = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      root.setAttribute('data-theme', cur === 'dark' ? 'light' : 'dark');
    });
  }
}

export function wireEquation(blockSelector, symbolMap) {
  const block = document.querySelector(blockSelector);
  if (!block) return;
  const detail = block.querySelector('.eq-detail');
  const syms = block.querySelectorAll('.eq-symbol');
  syms.forEach((btn) => {
    btn.addEventListener('click', () => {
      syms.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const key = btn.getAttribute('data-sym') || btn.textContent.trim();
      if (detail) {
        detail.textContent = symbolMap[key] || `Symbol: ${key}`;
        detail.classList.add('open');
      }
    });
  });
}

export function drawWaveCanvas(canvas, freq, phaseShift = 0, color = '#1d4ed8') {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#f3f4f6';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x < w; x++) {
    const t = (x / w) * Math.PI * 2 * freq + phaseShift;
    const y = h / 2 + Math.sin(t) * (h * 0.34);
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

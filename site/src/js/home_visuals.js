/**
 * home_visuals.js — Luminous Living Geometric Exhibits for Home (/) and Guided Journey (/learn/)
 *   1. #canvas-home-ascent               — Liquid-light interactive Entropy vs Coherence Ascent diptych
 *   2. canvas[data-act-preview="01..05"] — 5 Living Act Previews (shared by / and /learn/)
 *   3. canvas[data-lab-preview="..."]    — 4 Edge-to-Edge Living Flagship Lab Previews on /
 *   4. #canvas-home-eq-companion         — Side-by-side live companion ring + C(K) curve synced to #eq-home-capital
 *
 * Pure analytical math & coupled-oscillator physics. Zero external CDNs.
 * Crisp DPR-scaled rendering in Dark Observatory (#090C10) & Light Archival Paper (#FAF8F3).
 * Strictly pauses offscreen via runWhenVisible().
 */

import {
  palette,
  getTheme,
  runWhenVisible,
  redrawOnTheme,
  wireEquationBridge,
  phaseColor,
} from './common.js';

const K_EDGE = 0.64;

// --- Shared Responsive HiDPI Canvas & 3D Projection Helpers ---

function wellBg(isLight) {
  return isLight ? '#FAF8F3' : '#090C10';
}

function parseCanvasFont(fontStr) {
  const m = String(fontStr || '11px monospace').match(/^(.*?)(\d+(?:\.\d+)?)px(.*)$/);
  if (!m) return { prefix: '', size: 11, suffix: ' monospace' };
  return { prefix: m[1], size: parseFloat(m[2]), suffix: m[3] };
}

function drawSub(ctx, base, sub, x, y, opts = {}) {
  const baseFont = ctx.font;
  const { prefix, size, suffix } = parseCanvasFont(baseFont);
  const subSize = Math.max(7.2, +(size * (opts.subScale || 0.72)).toFixed(2));
  const subFont = `${prefix}${subSize}px${suffix}`;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  let curX = x;
  if (base) {
    ctx.fillText(base, curX, y);
    curX += ctx.measureText(base).width;
  }
  if (sub) {
    ctx.font = subFont;
    curX += 0.3;
    ctx.fillText(sub, curX, y + size * (opts.dyEm || 0.28));
    curX += ctx.measureText(sub).width + 0.4;
    ctx.font = baseFont;
  }
  if (opts.sup) {
    const supSize = Math.max(7.4, +(size * (opts.supScale || 0.78)).toFixed(2));
    ctx.font = `${prefix}${supSize}px${suffix}`;
    curX += 0.2;
    ctx.fillText(opts.sup, curX, y - size * (opts.supDyEm || 0.32));
    curX += ctx.measureText(opts.sup).width + 0.4;
    ctx.font = baseFont;
  }
  ctx.textAlign = prevAlign;
  return curX;
}

function measureMathRuns(ctx, runs) {
  const baseFont = ctx.font;
  const { prefix, size, suffix } = parseCanvasFont(baseFont);
  const subFont = `${prefix}${Math.max(7.2, +(size * 0.72).toFixed(2))}px${suffix}`;
  const supFont = `${prefix}${Math.max(7.4, +(size * 0.78).toFixed(2))}px${suffix}`;
  let w = 0;
  for (const r of runs) {
    if (typeof r === 'string') {
      w += ctx.measureText(r).width;
    } else {
      if (r.base) w += ctx.measureText(r.base).width;
      if (r.sub) {
        ctx.font = subFont;
        w += ctx.measureText(r.sub).width + 0.7;
        ctx.font = baseFont;
      }
      if (r.sup) {
        ctx.font = supFont;
        w += ctx.measureText(r.sup).width + 0.6;
        ctx.font = baseFont;
      }
    }
  }
  return w;
}

function drawMathRuns(ctx, runs, x, y, align = 'left') {
  const prevAlign = ctx.textAlign;
  const totalW = align === 'left' ? 0 : measureMathRuns(ctx, runs);
  let curX = align === 'center' ? x - totalW * 0.5 : align === 'right' ? x - totalW : x;
  ctx.textAlign = 'left';
  for (const r of runs) {
    if (typeof r === 'string') {
      ctx.fillText(r, curX, y);
      curX += ctx.measureText(r).width;
    } else {
      curX = drawSub(ctx, r.base || '', r.sub || '', curX, y, { sup: r.sup || '' });
    }
  }
  ctx.textAlign = prevAlign;
  return curX;
}

function mountExhibit(canvas, fallbackW, fallbackH, createRenderer, opts = {}) {
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const { heightForWidth = null } = opts;
  let cssW = fallbackW;
  let cssH = fallbackH;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let sizeDirty = true;

  function syncSize() {
    if (!sizeDirty && canvas.width > 0 && canvas.height > 0) {
      return { w: cssW, h: cssH };
    }
    sizeDirty = false;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = rect.width >= 40 ? Math.round(rect.width) : (canvas.clientWidth || fallbackW);
    const h = heightForWidth
      ? Math.round(heightForWidth(w))
      : rect.height >= 40
      ? Math.round(rect.height)
      : (canvas.clientHeight || fallbackH);
    cssW = Math.max(40, w);
    cssH = Math.max(40, h);
    const tw = Math.round(cssW * dpr);
    const th = Math.round(cssH * dpr);
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }
    return { w: cssW, h: cssH };
  }

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver((entries) => {
      const e = entries[0];
      const nextW = e ? Math.round(e.contentRect.width) : 0;
      const nextH = e ? Math.round(e.contentRect.height) : 0;
      if (heightForWidth) {
        if (Math.abs(nextW - cssW) > 1) sizeDirty = true;
      } else if (Math.abs(nextW - cssW) > 1 || Math.abs(nextH - cssH) > 1) {
        sizeDirty = true;
      }
    });
    ro.observe(canvas);
  } else {
    window.addEventListener('resize', () => {
      sizeDirty = true;
    });
  }

  const renderFn = createRenderer(canvas);

  function frame(advance) {
    const { w, h } = syncSize();
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderFn(ctx, w, h, advance);
    ctx.restore();
  }

  redrawOnTheme(() => frame(false));
  return runWhenVisible(canvas, () => frame(true));
}

function rot3(v, yaw, pitch) {
  const [x, y, z] = v;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const x1 = cy * x + sy * z;
  const z1 = -sy * x + cy * z;
  const y2 = cp * y - sp * z1;
  const z2 = sp * y + cp * z1;
  return [x1, y2, z2];
}

function proj3(v, yaw, pitch, dist, focal, cx, cy) {
  const r = rot3(v, yaw, pitch);
  const z = r[2] + dist;
  const s = focal / Math.max(0.35, z);
  return [cx + r[0] * s, cy - r[1] * s, z, s];
}

function axisAngleMat(axis, angle) {
  const len = Math.hypot(axis[0], axis[1], axis[2]) || 1;
  const x = axis[0] / len;
  const y = axis[1] / len;
  const z = axis[2] / len;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = 1 - c;
  return [
    [t * x * x + c, t * x * y - s * z, t * x * z + s * y],
    [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
    [t * x * z - s * y, t * y * z + s * x, t * z * z + c],
  ];
}

function matVec3(M, v) {
  return [
    M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
    M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
    M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2],
  ];
}

function drawArrow(ctx, x0, y0, x1, y1, color, width = 1.6, head = 5.5) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();

  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 3) return;
  const ux = dx / len;
  const uy = dy / len;
  const h = Math.min(head, len * 0.45);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - ux * h - uy * h * 0.5, y1 - uy * h + ux * h * 0.5);
  ctx.lineTo(x1 - ux * h + uy * h * 0.5, y1 - uy * h - ux * h * 0.5);
  ctx.closePath();
  ctx.fill();
}

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// =========================================================================
// 1. Liquid-Light Organic Diptych: Entropy vs Coherence Ascent (#canvas-home-ascent)
// =========================================================================

function initHomeAscent() {
  const canvas = document.getElementById('canvas-home-ascent');
  if (!canvas) return;

  mountExhibit(
    canvas,
    1040,
    260,
    (el) => {
      const rng = makeRng(20261207);

      // Left half: 90 drifting uncoupled sparks + 5-point fading trajectory tails (Thermal Drift / Entropy)
      const N_LEFT = 90;
      const TRAIL_LEN = 5;
      const leftPts = Array.from({ length: N_LEFT }, () => {
        const x = 0.04 + rng() * 0.92;
        const y = 0.14 + rng() * 0.74;
        const tx = new Float32Array(TRAIL_LEN).fill(x);
        const ty = new Float32Array(TRAIL_LEN).fill(y);
        return {
          x,
          y,
          vx: (rng() - 0.5) * 0.0044,
          vy: (rng() - 0.5) * 0.0072,
          th: rng() * Math.PI * 2,
          om: (rng() - 0.5) * 0.14,
          tx,
          ty,
        };
      });

      // Right half: 160 organically spaced liquid-crystal oscillators swimming in continuous space
      // Strong normalized short-range exclusion prevents blob collapse -> sprawling airy constellations!
      const N_RIGHT = 160;
      const rightPts = [];
      // Organic jittered Halton/R2 quasi-random distribution filling 100% of right half (zero rigid grid, zero clumps)
      const g1 = 0.7548776662;
      const g2 = 0.5698402909;
      for (let i = 0; i < N_RIGHT; i++) {
        const ux = ((i + 0.5) * g1 + rng() * 0.06) % 1;
        const uy = ((i + 0.5) * g2 + rng() * 0.06) % 1;
        const x = 0.05 + ux * 0.90;
        const y = 0.14 + uy * 0.72;
        // Three smooth spatial phase streams across the right half (teal, brass, violet domains)
        const domainAngle = Math.atan2(y - 0.5, (x - 0.5) * 1.4) + x * 2.8;
        const basePh = (domainAngle + (rng() - 0.5) * 0.55 + Math.PI * 4) % (Math.PI * 2);
        rightPts.push({
          x,
          y,
          vx: 0,
          vy: 0,
          th: basePh,
          thNext: basePh,
          om: Math.sin(x * Math.PI * 2.2) * 0.42 + Math.cos(y * Math.PI * 1.8) * 0.24 + (rng() - 0.5) * 0.16,
          size: 2.1 + rng() * 1.4,
        });
      }

      const pointer = { active: false, nx: 0.75, ny: 0.5, ripple: 0 };
      el.addEventListener('pointermove', (e) => {
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        pointer.nx = (e.clientX - rect.left) / rect.width;
        pointer.ny = (e.clientY - rect.top) / rect.height;
        pointer.active = true;
        pointer.ripple = 1;
      });
      el.addEventListener('pointerleave', () => {
        pointer.active = false;
      });

      let simT = 0;
      let rightC = 0.51;

      function stepRight(dt) {
        // Aspect-normalized interaction radii (on 520x260 right pane, 0.078 ~ 34px exclusion spacing for 160 oscillators)
        const R_REP = 0.078;
        const R_CUT = 0.160;
        const R_CUT2 = R_CUT * R_CUT;
        const hasPtr = pointer.active && pointer.nx >= 0.48;
        const prx = (pointer.nx - 0.5) * 2;
        const pry = pointer.ny;

        let alignSum = 0;
        let pairCount = 0;

        for (let i = 0; i < N_RIGHT; i++) {
          const p = rightPts[i];
          let sinPull = 0;
          let repX = 0;
          let repY = 0;
          let attX = 0;
          let attY = 0;
          let attCount = 0;
          let nbCount = 0;

          for (let j = 0; j < N_RIGHT; j++) {
            if (i === j) continue;
            const q = rightPts[j];
            const dx = q.x - p.x;
            const dy = (q.y - p.y) * 0.52;
            const d2 = dx * dx + dy * dy;
            if (d2 < R_CUT2 && d2 > 1e-7) {
              const d = Math.sqrt(d2);
              const cosD = Math.cos(q.th - p.th);
              const w = 1 - d / R_CUT;
              sinPull += w * Math.sin(q.th - p.th);
              nbCount++;

              if (d < R_REP) {
                // Firm short-range liquid-crystal exclusion guarantees airy spacing (~34-44px, zero blob collapse!)
                const push = ((R_REP - d) / R_REP) * 2.95;
                repX -= (dx / d) * push;
                repY -= ((q.y - p.y) / d) * push;
              } else if (cosD > 0.35) {
                // Gentle mean-normalized attraction ONLY in outer annulus so filaments weave without clumping
                const pull = ((cosD - 0.35) / 0.65) * 0.24 * w;
                attX += (dx / d) * pull;
                attY += ((q.y - p.y) / d) * pull;
                attCount++;
              }

              if (j > i) {
                alignSum += cosD;
                pairCount++;
              }
            }
          }

          if (attCount > 0) {
            attX /= attCount;
            attY /= attCount;
          }

          // Smooth sweeping divergence-free twin-gyre curl stream filling the whole right half
          const sx = p.x * Math.PI * 2;
          const sy = p.y * Math.PI;
          const curlX = Math.sin(sy * 2 + simT * 0.38) * 0.0022 + Math.cos(sx - simT * 0.28) * 0.0010;
          const curlY = Math.cos(sx * 1.5 - simT * 0.36) * 0.0032 + Math.sin(sy * 2 - simT * 0.25) * 0.0011;

          // Gentle soft boundary cushions keeping the full 92% width & 76% height populated
          let wallX = 0;
          let wallY = 0;
          if (p.x < 0.05) wallX += (0.05 - p.x) * 0.12;
          else if (p.x > 0.95) wallX -= (p.x - 0.95) * 0.12;
          if (p.y < 0.13) wallY += (0.13 - p.y) * 0.16;
          else if (p.y > 0.87) wallY -= (p.y - 0.87) * 0.16;

          let ptrPhasePull = 0;
          let ptrX = 0;
          let ptrY = 0;
          if (hasPtr) {
            const pdx = p.x - prx;
            const pdy = (p.y - pry) * 0.55;
            const pd = Math.hypot(pdx, pdy);
            if (pd < 0.30) {
              const pw = Math.exp(-(pd * pd) / 0.025);
              ptrPhasePull = 2.8 * pw * Math.sin(simT * 1.8 + pd * 10 - p.th);
              ptrX = -pdy * 0.006 * pw;
              ptrY = pdx * 0.008 * pw;
            }
          }

          const fx = repX * 0.0036 + attX * 0.0020 + wallX + ptrX;
          const fy = repY * 0.0048 + attY * 0.0026 + wallY + ptrY;
          p.vx = Math.max(-0.007, Math.min(0.007, p.vx * 0.78 + (curlX + fx) * 0.55));
          p.vy = Math.max(-0.010, Math.min(0.010, p.vy * 0.78 + (curlY + fy) * 0.55));

          const coup = nbCount > 0 ? (sinPull / nbCount) * 2.45 : 0;
          p.thNext = p.th + (p.om + coup + ptrPhasePull) * dt + (Math.random() - 0.5) * 0.04;
        }

        let cs = 0;
        let sn = 0;
        for (let i = 0; i < N_RIGHT; i++) {
          const p = rightPts[i];
          p.th = p.thNext;
          p.x = Math.max(0.03, Math.min(0.97, p.x + p.vx));
          p.y = Math.max(0.11, Math.min(0.89, p.y + p.vy));
          cs += Math.cos(p.th);
          sn += Math.sin(p.th);
        }
        const Iphi = pairCount > 0 ? Math.max(0, alignSum / pairCount) : 0.65;
        const rho = 1 - Math.hypot(cs, sn) / N_RIGHT;
        rightC = Iphi * rho;
        simT += dt;
      }

      // Warm up 45 steps so airy liquid-crystal filaments and constellations gleam from frame 1
      for (let k = 0; k < 45; k++) stepRight(0.042);

      return (ctx, w, h, advance) => {
        if (advance) {
          for (let i = 0; i < N_LEFT; i++) {
            const p = leftPts[i];
            for (let k = TRAIL_LEN - 1; k > 0; k--) {
              p.tx[k] = p.tx[k - 1];
              p.ty[k] = p.ty[k - 1];
            }
            p.tx[0] = p.x;
            p.ty[0] = p.y;
            p.vx += (Math.random() - 0.5) * 0.00055;
            p.vy += (Math.random() - 0.5) * 0.00085;
            p.vx *= 0.985;
            p.vy *= 0.985;
            p.x += p.vx;
            p.y += p.vy;
            p.th += p.om + (Math.random() - 0.5) * 0.28;
            if (p.x < 0.03 || p.x > 0.97) p.vx *= -1;
            if (p.y < 0.13 || p.y > 0.87) p.vy *= -1;
            p.x = Math.max(0.03, Math.min(0.97, p.x));
            p.y = Math.max(0.13, Math.min(0.87, p.y));
          }
          stepRight(0.042);
          if (!pointer.active) pointer.ripple *= 0.92;
        }

        const isLight = getTheme() === 'light';
        const midX = w * 0.5;
        const compact = w < 560;

        ctx.fillStyle = wellBg(isLight);
        ctx.fillRect(0, 0, w, h);

        // Delicate architectural graduation ticks along top and bottom border
        ctx.strokeStyle = palette.grid;
        ctx.lineWidth = 0.8;
        for (let gx = 40; gx < w; gx += 40) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, 4);
          ctx.moveTo(gx, h - 4);
          ctx.lineTo(gx, h);
          ctx.stroke();
        }

        // --- LEFT HALF: 90 Drifting Uncoupled Sparks + Fading Trajectory Tails ---
        for (let i = 0; i < N_LEFT; i++) {
          const p = leftPts[i];
          const px = p.x * midX;
          const py = p.y * h;

          // Fading motion trail dissolving into thermal haze
          ctx.strokeStyle = palette.textFaint;
          ctx.lineWidth = 0.95;
          ctx.globalAlpha = isLight ? 0.22 : 0.20;
          ctx.beginPath();
          ctx.moveTo(px, py);
          for (let k = 0; k < TRAIL_LEN; k++) {
            ctx.lineTo(p.tx[k] * midX, p.ty[k] * h);
          }
          ctx.stroke();

          // Dim flickering thermal spark
          const flicker = 0.28 + 0.30 * Math.abs(Math.sin(p.th));
          ctx.globalAlpha = flicker;
          ctx.fillStyle = palette.textFaint;
          ctx.beginPath();
          ctx.arc(px, py, 1.85, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // --- RIGHT HALF: 160 Liquid-Light Organic Coupled Oscillators ---
        if (pointer.ripple > 0.05 && pointer.nx >= 0.48) {
          const px = pointer.nx * w;
          const py = pointer.ny * h;
          for (let k = 0; k < 3; k++) {
            const r = 12 + ((simT * 34 + k * 28) % 88);
            ctx.strokeStyle = k % 2 === 0 ? palette.brass : palette.accent;
            ctx.globalAlpha = (1 - r / 100) * 0.45 * pointer.ripple;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.arc(px, py, r, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }

        // Luminous organic proximity filaments weaving sprawling airy phase constellations
        const linkDistPx = compact ? 44 : 58;
        if (!isLight) ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < N_RIGHT; i++) {
          const a = rightPts[i];
          const ax = midX + a.x * midX;
          const ay = a.y * h;
          for (let j = i + 1; j < N_RIGHT; j++) {
            const b = rightPts[j];
            const bx = midX + b.x * midX;
            const by = b.y * h;
            const dx = bx - ax;
            if (Math.abs(dx) > linkDistPx) continue;
            const dy = by - ay;
            if (Math.abs(dy) > linkDistPx) continue;
            const dist = Math.hypot(dx, dy);
            if (dist >= linkDistPx) continue;
            const agree = Math.cos(b.th - a.th);
            if (agree < 0.30) continue;
            const prox = 1 - dist / linkDistPx;
            const coh = (agree - 0.30) / 0.70;
            const midPh = Math.atan2(Math.sin(a.th) + Math.sin(b.th), Math.cos(a.th) + Math.cos(b.th));
            ctx.strokeStyle = phaseColor(midPh, isLight, 1);
            ctx.globalAlpha = prox * coh * (isLight ? 0.60 : 0.56);
            ctx.lineWidth = 0.75 + prox * coh * 1.55;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;

        // Luminous organic phase orbs with gentle haloes
        for (let i = 0; i < N_RIGHT; i++) {
          const p = rightPts[i];
          const px = midX + p.x * midX;
          const py = p.y * h;
          const col = phaseColor(p.th, isLight, 1);
          if (!isLight) {
            ctx.fillStyle = phaseColor(p.th, false, 0.22);
            ctx.beginPath();
            ctx.arc(px, py, p.size * 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        // Crisp vertical centerline hairline
        ctx.strokeStyle = palette.ruleStrong;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(midX, 14);
        ctx.lineTo(midX, h - 14);
        ctx.stroke();

        // Clean high-contrast corner labels
        const labelFont = compact
          ? '600 9.5px "SF Mono", "IBM Plex Mono", monospace'
          : '600 10.5px "SF Mono", "IBM Plex Mono", monospace';
        ctx.font = labelFont;
        ctx.textAlign = 'left';
        ctx.fillStyle = palette.textSoft;
        ctx.fillText(compact ? 'ENTROPY' : 'ENTROPY \u00b7 STRUCTURE DISSOLVES', 16, 22);

        ctx.textAlign = 'right';
        ctx.fillStyle = palette.accent;
        ctx.fillText(
          compact ? 'COHERENCE ASCENT' : 'COHERENCE ASCENT \u00b7 GEOMETRY ORGANIZES',
          w - 16,
          22
        );

        ctx.font = '10px "SF Mono", "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = palette.textFaint;
        ctx.fillText('K = 0 \u00b7 C \u2248 0.03', 16, h - 12);

        ctx.fillStyle = palette.brass;
        if (compact) {
          ctx.textAlign = 'right';
          ctx.fillText(`160-oscillator field \u00b7 C = ${rightC.toFixed(2)}`, w - 16, h - 12);
        } else {
          drawMathRuns(
            ctx,
            ['160-oscillator field \u00b7 K \u2248 ', { base: 'K', sup: '*' }, ` (Living Edge) \u00b7 C = ${rightC.toFixed(2)}`],
            w - 16,
            h - 12,
            'right'
          );
        }
      };
    },
    {
      heightForWidth: (w) => (w < 560 ? 196 : Math.max(210, Math.min(260, w * 0.25))),
    }
  );
}

// =========================================================================
// 2. Five Living Act Previews (canvas[data-act-preview="01".."05"])
// =========================================================================

function initActPreview01(canvas) {
  mountExhibit(canvas, 380, 172, () => {
    const N = 28;
    const th = new Float32Array(N);
    const om = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      om[i] = Math.cos(3 * a) * 0.72 + Math.sin(2 * a) * 0.26;
      th[i] = (a * 1.4 + Math.sin(i * 3.1)) % (Math.PI * 2);
    }
    let t = 0;
    for (let w = 0; w < 60; w++) {
      for (let i = 0; i < N; i++) {
        const l = th[(i - 1 + N) % N];
        const r = th[(i + 1) % N];
        th[i] += (om[i] + 1.18 * (Math.sin(l - th[i]) + Math.sin(r - th[i]))) * 0.04;
      }
    }

    return (ctx, w, h, advance) => {
      if (advance) {
        t += 0.025;
        for (let i = 0; i < N; i++) {
          const l = th[(i - 1 + N) % N];
          const r = th[(i + 1) % N];
          const l2 = th[(i - 2 + N) % N];
          const r2 = th[(i + 2) % N];
          const coup = Math.sin(l - th[i]) + Math.sin(r - th[i]) + 0.5 * (Math.sin(l2 - th[i]) + Math.sin(r2 - th[i]));
          th[i] += (om[i] + 0.75 * coup) * 0.036;
        }
      }
      const isLight = getTheme() === 'light';
      ctx.fillStyle = wellBg(isLight);
      ctx.fillRect(0, 0, w, h);

      const rCx = w * 0.30;
      const rCy = h * 0.52;
      const ringR = Math.min(w * 0.21, h * 0.37);

      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(rCx, rCy, ringR, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N;
        const agree = Math.cos(th[j] - th[i]);
        if (agree > 0.35) {
          const a0 = (i / N) * Math.PI * 2 - Math.PI / 2;
          const a1 = (j / N) * Math.PI * 2 - Math.PI / 2;
          const s = (agree - 0.35) / 0.65;
          const midPh = Math.atan2(Math.sin(th[i]) + Math.sin(th[j]), Math.cos(th[i]) + Math.cos(th[j]));
          ctx.strokeStyle = phaseColor(midPh, isLight, 0.35 + 0.6 * s);
          ctx.lineWidth = 1.2 + 1.8 * s;
          ctx.beginPath();
          ctx.moveTo(rCx + Math.cos(a0) * ringR, rCy + Math.sin(a0) * ringR);
          ctx.lineTo(rCx + Math.cos(a1) * ringR, rCy + Math.sin(a1) * ringR);
          ctx.stroke();
        }
      }

      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2 - Math.PI / 2;
        const nx = rCx + Math.cos(a) * ringR;
        const ny = rCy + Math.sin(a) * ringR;
        ctx.fillStyle = phaseColor(th[i], isLight, 1);
        ctx.beginPath();
        ctx.arc(nx, ny, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = palette.axis;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(rCx, rCy, ringR * 0.36, 0, Math.PI * 2);
      ctx.stroke();

      const gx = w * 0.56;
      const gw = w * 0.38;
      const gy = h * 0.18;
      const gh = h * 0.64;

      const bell = (u) => {
        const rise = 1 - Math.exp(-u * 5.4);
        const fall = Math.exp(-Math.pow(Math.max(0, u - 0.28) * 1.9, 1.8));
        return Math.min(1, rise * fall * 1.18);
      };

      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(gx, gy + gh);
      ctx.lineTo(gx + gw, gy + gh);
      ctx.stroke();

      const bktX = gx + gw * 0.34;
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = palette.axisBold;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bktX, gy);
      ctx.lineTo(bktX, gy + gh);
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      for (let k = 0; k <= 40; k++) {
        const u = k / 40;
        const x = gx + u * gw;
        const y = gy + gh - bell(u) * gh * 0.88;
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineTo(gx + gw, gy + gh);
      ctx.lineTo(gx, gy + gh);
      ctx.closePath();
      ctx.fillStyle = isLight ? 'rgba(139, 91, 11, 0.13)' : 'rgba(216, 166, 87, 0.16)';
      ctx.fill();

      ctx.strokeStyle = palette.orange;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      for (let k = 0; k <= 40; k++) {
        const u = k / 40;
        const x = gx + u * gw;
        const y = gy + gh - bell(u) * gh * 0.88;
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      const sweepU = 0.34 + 0.18 * Math.sin(t * 0.9);
      const sx = gx + sweepU * gw;
      const sy = gy + gh - bell(sweepU) * gh * 0.88;
      ctx.strokeStyle = palette.accent;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(sx, sy, 8 + 2 * Math.sin(t * 2.5), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.fillStyle = palette.orange;
      ctx.beginPath();
      ctx.arc(sx, sy, 3.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = palette.textFaint;
      ctx.font = '9.5px "SF Mono", "IBM Plex Mono", monospace';
      drawMathRuns(
        ctx,
        ['C(K) \u00b7 ', { base: 'K', sup: '*' }, ' (Living Edge)'],
        gx + gw * 0.5,
        gy + gh + 16,
        'center'
      );
    };
  });
}

function initActPreview02(canvas) {
  mountExhibit(canvas, 380, 172, () => {
    let t = 0;
    return (ctx, w, h, advance) => {
      if (advance) t += 0.022;
      const isLight = getTheme() === 'light';
      ctx.fillStyle = wellBg(isLight);
      ctx.fillRect(0, 0, w, h);

      const fCx = w * 0.28;
      const fCy = h * 0.52;
      const scale = Math.min(w * 0.36, h * 0.72);
      const M = axisAngleMat([0.45, 0.85, 0.25], t);
      const P = (v) => proj3(matVec3(M, v), 0.42, 0.32, 3.8, scale * 2.15, fCx, fCy);

      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (let k = 0; k <= 36; k++) {
        const a = (k / 36) * Math.PI * 2;
        const pt = proj3([Math.cos(a) * 1.05, -0.68, Math.sin(a) * 1.05], 0.42, 0.32, 3.8, scale * 2.15, fCx, fCy);
        if (k === 0) ctx.moveTo(pt[0], pt[1]);
        else ctx.lineTo(pt[0], pt[1]);
      }
      ctx.stroke();

      const s = 0.44;
      const verts = [
        [-s, -s, -s], [s, -s, -s], [s, s, -s], [-s, s, -s],
        [-s, -s, s],  [s, -s, s],  [s, s, s],  [-s, s, s],
      ].map(P);
      const cubeEdges = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ];
      ctx.strokeStyle = palette.axis;
      ctx.lineWidth = 0.9;
      for (const [a, b] of cubeEdges) {
        ctx.beginPath();
        ctx.moveTo(verts[a][0], verts[a][1]);
        ctx.lineTo(verts[b][0], verts[b][1]);
        ctx.stroke();
      }

      const o = P([0, 0, 0]);
      const axes = [
        { v: [0.95, 0, 0], col: palette.burgundy },
        { v: [0, 0.95, 0], col: palette.green },
        { v: [0, 0, 0.95], col: palette.blue },
      ].map((ax) => ({ ...ax, tip: P(ax.v) }));
      axes.sort((a, b) => b.tip[2] - a.tip[2]);
      for (const ax of axes) {
        drawArrow(ctx, o[0], o[1], ax.tip[0], ax.tip[1], ax.col, 2.0, 5.5);
      }

      ctx.strokeStyle = palette.rule;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(w * 0.52, 16);
      ctx.lineTo(w * 0.52, h - 16);
      ctx.stroke();

      const L = 7;
      const mid = (L - 1) / 2;
      const gridSize = Math.min(w * 0.40, h * 0.78);
      const cell = gridSize / (L - 1);
      const gx0 = w * 0.76 - gridSize * 0.5;
      const gy0 = h * 0.51 - gridSize * 0.5;

      for (let iy = 0; iy < L; iy++) {
        for (let ix = 0; ix < L; ix++) {
          const dx = (ix - mid) / mid;
          const dy = (iy - mid) / mid;
          const r = Math.hypot(dx, dy);
          const phi = Math.atan2(dy, dx) + 0.35 * Math.sin(t * 1.2) + 0.4;
          const alpha = Math.PI * Math.min(1, r * 0.88);
          const nx = Math.sin(alpha) * Math.cos(phi);
          const ny = Math.sin(alpha) * Math.sin(phi);
          const nz = Math.cos(alpha);

          const px = gx0 + ix * cell;
          const py = gy0 + iy * cell;
          const col = nz > 0.35 ? palette.blue : nz > -0.35 ? palette.orange : palette.purple;

          ctx.fillStyle = col;
          ctx.globalAlpha = 0.22 + 0.22 * Math.abs(nz);
          ctx.beginPath();
          ctx.arc(px, py, 3.2 + 2.2 * Math.abs(nz), 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;

          const inP = Math.hypot(nx, ny);
          if (inP > 0.16) {
            const len = Math.min(cell * 0.44, 9.5) * inP;
            drawArrow(ctx, px - nx * 2, py - ny * 2, px + (nx / inP) * len, py + (ny / inP) * len, col, 1.5, 4.2);
          } else {
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(px, py, 2.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    };
  });
}

function initActPreview03(canvas) {
  mountExhibit(canvas, 380, 172, () => {
    const rng = makeRng(30303);
    const ptsA = [];
    const groups = [];
    const centers = [
      [0.75, 0.52, 0.40],
      [-0.74, 0.54, 0.40],
      [0.05, -0.78, 0.62],
    ];
    for (let g = 0; g < 3; g++) {
      for (let k = 0; k < 5; k++) {
        const v = [
          centers[g][0] + (rng() - 0.5) * 0.52,
          centers[g][1] + (rng() - 0.5) * 0.52,
          centers[g][2] + (rng() - 0.5) * 0.52,
        ];
        const l = Math.hypot(...v) || 1;
        ptsA.push([v[0] / l, v[1] / l, v[2] / l]);
        groups.push(g);
      }
    }
    const rotAxis = [0.42, 0.82, -0.39];
    const maxAngle = 1.65;
    let t = 0;

    return (ctx, w, h, advance) => {
      if (advance) t += 0.018;
      const isLight = getTheme() === 'light';
      ctx.fillStyle = wellBg(isLight);
      ctx.fillRect(0, 0, w, h);

      const wave = 0.5 - 0.5 * Math.cos(t);
      const snap = Math.max(0, Math.min(1, (wave - 0.14) / 0.72));
      const smoothSnap = snap * snap * (3 - 2 * snap);
      const curR = axisAngleMat(rotAxis, maxAngle * (1 - smoothSnap));

      const cx = w * 0.5;
      const cy = h * 0.51;
      const rad = Math.min(w * 0.29, h * 0.42);
      const yaw = t * 0.35;
      const pitch = 0.28;
      const P = (v) => proj3(v, yaw, pitch, 3.6, rad * 3.4, cx, cy);

      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 0.85;
      for (const fn of [
        (a) => [Math.cos(a), 0, Math.sin(a)],
        (a) => [Math.cos(a), Math.sin(a), 0],
        (a) => [0, Math.cos(a), Math.sin(a)],
      ]) {
        ctx.beginPath();
        for (let k = 0; k <= 36; k++) {
          const pt = P(fn((k / 36) * Math.PI * 2));
          if (k === 0) ctx.moveTo(pt[0], pt[1]);
          else ctx.lineTo(pt[0], pt[1]);
        }
        ctx.stroke();
      }

      const cols = [palette.blue, palette.orange, palette.green];
      const drawItems = ptsA.map((a, i) => {
        const b = matVec3(curR, a);
        const pa = P(a);
        const pb = P(b);
        return { pa, pb, col: cols[groups[i]], depth: (pa[2] + pb[2]) * 0.5 };
      });
      drawItems.sort((u, v) => v.depth - u.depth);

      for (const it of drawItems) {
        const front = Math.max(0.25, Math.min(1, (4.3 - it.depth) / 1.7));
        ctx.strokeStyle = smoothSnap > 0.65 ? palette.orange : palette.axis;
        ctx.globalAlpha = (0.30 + 0.45 * smoothSnap) * front;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(it.pa[0], it.pa[1]);
        ctx.lineTo(it.pb[0], it.pb[1]);
        ctx.stroke();

        ctx.globalAlpha = 0.45 + 0.55 * front;
        ctx.fillStyle = it.col;
        ctx.beginPath();
        ctx.arc(it.pa[0], it.pa[1], 3.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = palette.text;
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.arc(it.pb[0], it.pb[1], 4.6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = smoothSnap > 0.85 ? palette.orange : palette.textFaint;
      ctx.font = '9.5px "SF Mono", "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(smoothSnap > 0.85 ? 'Q* aligned' : `Q*(${Math.round(smoothSnap * 100)}%)`, w - 12, h - 10);
    };
  });
}

function initActPreview04(canvas) {
  mountExhibit(canvas, 380, 172, () => {
    let t = 0;
    return (ctx, w, h, advance) => {
      if (advance) t += 0.025;
      const isLight = getTheme() === 'light';
      ctx.fillStyle = wellBg(isLight);
      ctx.fillRect(0, 0, w, h);

      const wx = w * 0.54;
      const wy = h * 0.55;
      const sig = Math.min(w, h) * 0.28;

      function warp(x, y) {
        const dx = x - wx;
        const dy = y - wy;
        const r2 = dx * dx + dy * dy;
        const pull = 0.34 * Math.exp(-r2 / (2 * sig * sig));
        return [x - dx * pull, y - dy * pull];
      }

      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 0.85;
      const nx = 14;
      const ny = 8;
      for (let iy = 1; iy < ny; iy++) {
        ctx.beginPath();
        for (let ix = 0; ix <= 36; ix++) {
          const pt = warp((ix / 36) * w, (iy / ny) * h);
          if (ix === 0) ctx.moveTo(pt[0], pt[1]);
          else ctx.lineTo(pt[0], pt[1]);
        }
        ctx.stroke();
      }
      for (let ix = 1; ix < nx; ix++) {
        ctx.beginPath();
        for (let iy = 0; iy <= 22; iy++) {
          const pt = warp((ix / nx) * w, (iy / 22) * h);
          if (iy === 0) ctx.moveTo(pt[0], pt[1]);
          else ctx.lineTo(pt[0], pt[1]);
        }
        ctx.stroke();
      }

      for (let k = 0; k < 4; k++) {
        ctx.strokeStyle = palette.brass;
        ctx.globalAlpha = 0.42 - k * 0.09;
        ctx.lineWidth = k === 0 ? 1.5 : 1.0;
        ctx.beginPath();
        ctx.arc(wx, wy, 13 + k * 14, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = isLight ? 'rgba(180, 83, 9, 0.24)' : 'rgba(216, 166, 87, 0.28)';
      ctx.beginPath();
      ctx.arc(wx, wy, 12, 0, Math.PI * 2);
      ctx.fill();

      const impactY = h * 0.24;
      ctx.strokeStyle = palette.orange;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let s = 0; s <= 44; s++) {
        const u = s / 44;
        const x = 14 + u * (w - 28);
        const bend = Math.max(0, (x - (wx - sig * 1.4)) / (w - wx + sig));
        const y = impactY + 34 * bend * bend;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      for (let p = 0; p < 2; p++) {
        const u = (t * 0.26 + p * 0.5) % 1;
        const x = 14 + u * (w - 28);
        const bend = Math.max(0, (x - (wx - sig * 1.4)) / (w - wx + sig));
        const y = impactY + 34 * bend * bend;
        const slope = (68 * bend) / (w - wx + sig);
        const ang = Math.atan(slope);

        for (let crest = -1; crest <= 1; crest++) {
          const cx = x + Math.cos(ang) * crest * 7;
          const cy = y + Math.sin(ang) * crest * 7;
          ctx.strokeStyle = crest === 0 ? palette.blue : palette.purple;
          ctx.globalAlpha = crest === 0 ? 0.92 : 0.45;
          ctx.lineWidth = crest === 0 ? 2.2 : 1.3;
          ctx.beginPath();
          ctx.arc(cx, cy, 14, ang - 0.65, ang + 0.65);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    };
  });
}

function initActPreview05(canvas) {
  mountExhibit(canvas, 380, 172, () => {
    let t = 0;
    const lobeAngles = [-Math.PI / 6, Math.PI / 2, (7 * Math.PI) / 6];
    const perLobe = 9;
    return (ctx, w, h, advance) => {
      if (advance) t += 0.026;
      const isLight = getTheme() === 'light';
      ctx.fillStyle = wellBg(isLight);
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.52;
      const orbitR = Math.min(w * 0.26, h * 0.34);
      const lobeR = Math.min(w * 0.11, h * 0.17);
      const cols = [palette.blue, palette.orange, palette.purple];

      const centers = lobeAngles.map((a, idx) => [
        cx + Math.cos(a + 0.06 * Math.sin(t + idx)) * orbitR,
        cy + Math.sin(a + 0.06 * Math.sin(t + idx)) * orbitR * 0.85,
      ]);

      for (let o = 0; o < 3; o++) {
        const p0 = centers[o];
        const p1 = centers[(o + 1) % 3];
        ctx.strokeStyle = palette.green;
        ctx.globalAlpha = isLight ? 0.35 : 0.28;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.quadraticCurveTo(cx, cy, p1[0], p1[1]);
        ctx.stroke();

        const u = (t * 0.45 + o * 0.33) % 1;
        const inv = 1 - u;
        const px = inv * inv * p0[0] + 2 * inv * u * cx + u * u * p1[0];
        const py = inv * inv * p0[1] + 2 * inv * u * cy + u * u * p1[1];
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = cols[o];
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const coreR = 12 + 3.5 * Math.sin(t * 2.2);
      ctx.fillStyle = isLight ? 'rgba(13, 97, 104, 0.14)' : 'rgba(100, 184, 190, 0.18)';
      ctx.beginPath();
      ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      for (let o = 0; o < 3; o++) {
        const [ox, oy] = centers[o];
        const nodes = [];
        for (let k = 0; k < perLobe; k++) {
          const a = (k / perLobe) * Math.PI * 2 + t * (o === 1 ? -0.45 : 0.55);
          const rr = lobeR * (0.72 + 0.28 * Math.sin(k * 2.1 + t));
          nodes.push([ox + Math.cos(a) * rr, oy + Math.sin(a) * rr]);
        }

        ctx.strokeStyle = cols[o];
        ctx.globalAlpha = isLight ? 0.36 : 0.34;
        ctx.lineWidth = 1.0;
        for (let k = 0; k < perLobe; k++) {
          const n0 = nodes[k];
          const n1 = nodes[(k + 1) % perLobe];
          const n2 = nodes[(k + 3) % perLobe];
          ctx.beginPath();
          ctx.moveTo(n0[0], n0[1]);
          ctx.lineTo(n1[0], n1[1]);
          ctx.moveTo(n0[0], n0[1]);
          ctx.lineTo(n2[0], n2[1]);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        for (let k = 0; k < perLobe; k++) {
          ctx.fillStyle = cols[o];
          ctx.beginPath();
          ctx.arc(nodes[k][0], nodes[k][1], 2.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };
  });
}

// =========================================================================
// 3. Edge-to-Edge Living Flagship Lab Previews (canvas[data-lab-preview="..."])
// =========================================================================

function initLabCosmos(canvas) {
  // Dense full-canvas multi-vortex phase fluid: 250 silky 9-step curved ribbons around 7 vortex cores
  mountExhibit(canvas, 480, 200, () => {
    const rng = makeRng(89001);
    const cols = 25;
    const rows = 10;
    const seeds = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        seeds.push([
          ((c + 0.5) / cols) + (rng() - 0.5) * (0.9 / cols),
          ((r + 0.5) / rows) + (rng() - 0.5) * (0.9 / rows),
          0.7 + rng() * 0.6,
        ]);
      }
    }
    let t = 0;

    return (ctx, w, h, advance) => {
      if (advance) t += 0.017;
      const isLight = getTheme() === 'light';
      ctx.fillStyle = wellBg(isLight);
      ctx.fillRect(0, 0, w, h);

      // 7 orbiting topological vortices (+1 / -1 pairs spanning the entire canvas)
      const vortices = [
        { x: 0.14 + 0.04 * Math.cos(t * 0.8),     y: 0.34 + 0.14 * Math.sin(t * 0.7), q: 1 },
        { x: 0.30 + 0.05 * Math.sin(t * 1.0),     y: 0.66 + 0.13 * Math.cos(t * 0.8), q: -1 },
        { x: 0.48 + 0.06 * Math.cos(t * 0.9 + 1), y: 0.42 + 0.15 * Math.sin(t * 0.9), q: 1 },
        { x: 0.63 + 0.05 * Math.sin(t * 0.7 + 2), y: 0.70 + 0.12 * Math.cos(t * 1.0), q: -1 },
        { x: 0.78 + 0.05 * Math.cos(t * 0.8 + 3), y: 0.30 + 0.14 * Math.sin(t * 0.8), q: 1 },
        { x: 0.90 + 0.03 * Math.sin(t * 0.9),     y: 0.62 + 0.12 * Math.cos(t * 0.7), q: -1 },
        { x: 0.22 + 0.04 * Math.sin(t * 0.6 + 4), y: 0.80 + 0.08 * Math.cos(t * 0.8), q: 1 },
      ];

      const aspect = h / Math.max(1, w);
      function fieldPhase(nx, ny) {
        let ph = t * 0.5 + nx * 2.2 + Math.sin(ny * 3.1 + t * 0.4) * 0.4;
        for (let k = 0; k < vortices.length; k++) {
          const v = vortices[k];
          ph += v.q * Math.atan2((ny - v.y) * aspect, nx - v.x);
        }
        return ph;
      }

      if (!isLight) ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < seeds.length; i++) {
        let sx = seeds[i][0] * w;
        let sy = seeds[i][1] * h;
        const ph0 = fieldPhase(sx / w, sy / h);
        ctx.strokeStyle = phaseColor(ph0, isLight, isLight ? 0.66 : 0.62);
        ctx.lineWidth = 1.05 * seeds[i][2];
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        for (let step = 0; step < 9; step++) {
          const ang = fieldPhase(sx / w, sy / h);
          sx += Math.cos(ang) * 6.2;
          sy += Math.sin(ang) * 6.2;
          ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';

      // Vivid topological vortex core halos
      for (let k = 0; k < vortices.length; k++) {
        const v = vortices[k];
        const vx = v.x * w;
        const vy = v.y * h;
        const col = v.q > 0 ? palette.brass : palette.vortex;
        if (!isLight) {
          ctx.fillStyle = col;
          ctx.globalAlpha = 0.20;
          ctx.beginPath();
          ctx.arc(vx, vy, 13, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = col;
        ctx.globalAlpha = isLight ? 0.72 : 0.88;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(vx, vy, 7.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(vx, vy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
  });
}

function initLabUniverse(canvas) {
  // Full-canvas sweeping 3D cosmic web: 120 glowing filamentary nodes across 9 gravitational superclusters
  mountExhibit(canvas, 480, 200, () => {
    const rng = makeRng(89002);
    const hubs = [
      [-2.15,  0.52, -0.45],
      [-1.35, -0.58,  0.52],
      [-0.68,  0.62,  0.35],
      [ 0.02, -0.42, -0.55],
      [ 0.68,  0.56,  0.48],
      [ 1.38, -0.54, -0.35],
      [ 2.15,  0.44,  0.42],
      [-1.78, -0.04, -0.68],
      [ 1.82, -0.10,  0.66],
    ];
    const nodes = hubs.map((p, i) => ({ p, hub: true, ph: i * 0.85 }));
    const hubLinks = [
      [0, 1], [0, 2], [0, 7], [7, 1], [1, 2], [1, 3], [2, 3], [2, 4],
      [3, 4], [3, 5], [4, 5], [4, 6], [5, 6], [5, 8], [8, 6], [7, 2], [4, 8],
    ];
    const edges = [];
    for (const [a, b] of hubLinks) {
      let prev = a;
      const segs = 6;
      for (let s = 1; s < segs; s++) {
        const u = s / segs;
        const bow = Math.sin(u * Math.PI) * 0.16;
        const p = [
          hubs[a][0] * (1 - u) + hubs[b][0] * u + (rng() - 0.5) * 0.28,
          hubs[a][1] * (1 - u) + hubs[b][1] * u + (rng() - 0.5) * 0.24 + bow * ((a % 2) * 2 - 1),
          hubs[a][2] * (1 - u) + hubs[b][2] * u + (rng() - 0.5) * 0.28,
        ];
        const idx = nodes.length;
        nodes.push({ p, hub: false, ph: a * 0.85 + u * 1.2 });
        edges.push([prev, idx]);
        prev = idx;
      }
      edges.push([prev, b]);
    }
    // Additional satellite cluster halo stars near each supercluster hub (brings total to ~120)
    for (let hIdx = 0; hIdx < hubs.length; hIdx++) {
      for (let s = 0; s < 3; s++) {
        const p = [
          hubs[hIdx][0] + (rng() - 0.5) * 0.34,
          hubs[hIdx][1] + (rng() - 0.5) * 0.28,
          hubs[hIdx][2] + (rng() - 0.5) * 0.34,
        ];
        const idx = nodes.length;
        nodes.push({ p, hub: false, ph: hIdx * 0.85 + 0.3 });
        edges.push([hIdx, idx]);
      }
    }
    // Cross-filament web strands
    for (let i = hubs.length; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const d = Math.hypot(
          nodes[i].p[0] - nodes[j].p[0],
          nodes[i].p[1] - nodes[j].p[1],
          nodes[i].p[2] - nodes[j].p[2]
        );
        if (d < 0.44) edges.push([i, j]);
      }
    }

    let yaw = 0.18;
    let t = 0;

    return (ctx, w, h, advance) => {
      if (advance) {
        yaw += 0.0032;
        t += 0.024;
      }
      const isLight = getTheme() === 'light';
      ctx.fillStyle = wellBg(isLight);
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.52;
      // Wide-angle framing so the 3D cosmic web spans edge-to-edge across the entire 480x200 tile
      const focal = Math.min(w * 0.72, h * 1.95);
      const proj = nodes.map((nd) => proj3(nd.p, yaw, 0.22, 3.6, focal, cx, cy));

      // Luminous density halos behind the 9 brass supercluster hubs
      for (let i = 0; i < hubs.length; i++) {
        const p = proj[i];
        const front = Math.max(0.25, Math.min(1, (4.8 - p[2]) / 2.2));
        ctx.fillStyle = isLight ? 'rgba(139, 91, 11, 0.10)' : 'rgba(216, 166, 87, 0.14)';
        ctx.globalAlpha = front;
        ctx.beginPath();
        ctx.arc(p[0], p[1], 18 + 14 * front, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!isLight) ctx.globalCompositeOperation = 'lighter';
      for (let e = 0; e < edges.length; e++) {
        const [a, b] = edges[e];
        const pa = proj[a];
        const pb = proj[b];
        const depth = (pa[2] + pb[2]) * 0.5;
        const front = Math.max(0.18, Math.min(1, (4.8 - depth) / 2.3));
        const col = phaseColor(nodes[a].ph + t * 0.35, isLight, 1);
        ctx.strokeStyle = col;
        ctx.globalAlpha = (isLight ? 0.22 : 0.18) + 0.56 * front;
        ctx.lineWidth = (nodes[a].hub || nodes[b].hub ? 1.55 : 0.9) * front + 0.35;
        ctx.beginPath();
        ctx.moveTo(pa[0], pa[1]);
        ctx.lineTo(pb[0], pb[1]);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;

      const order = nodes.map((nd, i) => ({ nd, p: proj[i] }));
      order.sort((u, v) => v.p[2] - u.p[2]);

      for (const item of order) {
        const front = Math.max(0.22, Math.min(1, (4.8 - item.p[2]) / 2.3));
        const col = item.nd.hub ? palette.brass : phaseColor(item.nd.ph + t * 0.35, isLight, 1);
        const r = item.nd.hub ? 3.5 + 2.8 * front : 1.5 + 1.4 * front;
        ctx.globalAlpha = 0.38 + 0.62 * front;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(item.p[0], item.p[1], r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
  });
}

function initLabMetamaterial(canvas) {
  // Large 1.5x zoomed gleaming 3D Zero-Kleinman cubic-diamond NN + NNN octahedral crystal truss (EXP-LP-025)
  mountExhibit(canvas, 480, 200, () => {
    const raw = [
      [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1],
      [1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1],
      [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5],
      [0.5, 0.5, 1], [0.5, 1, 0.5], [1, 0.5, 0.5],
      [0.25, 0.25, 0.25],
      [0.75, 0.75, 0.25],
      [0.75, 0.25, 0.75],
      [0.25, 0.75, 0.75],
    ];
    const verts = raw.map(([x, y, z]) => [(x - 0.5) * 1.55, (y - 0.5) * 1.55, (z - 0.5) * 1.55]);

    const nnStruts = [];
    const nnnStruts = [];
    for (let i = 0; i < verts.length; i++) {
      for (let j = i + 1; j < verts.length; j++) {
        const d = Math.hypot(
          verts[i][0] - verts[j][0],
          verts[i][1] - verts[j][1],
          verts[i][2] - verts[j][2]
        );
        if (Math.abs(d - 0.671) < 0.06) nnStruts.push([i, j]);
        else if (Math.abs(d - 1.096) < 0.06) nnnStruts.push([i, j]);
      }
    }

    const boxEdges = [
      [0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 4],
      [2, 6], [3, 5], [3, 6], [4, 7], [5, 7], [6, 7],
    ];

    let yaw = 0.55;
    return (ctx, w, h, advance) => {
      if (advance) yaw += 0.0068;
      const isLight = getTheme() === 'light';
      ctx.fillStyle = wellBg(isLight);
      ctx.fillRect(0, 0, w, h);

      // Subtle architectural blueprint coordinate ticks along bottom & left edges
      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 0.85;
      for (let gx = 24; gx < w - 12; gx += 24) {
        ctx.beginPath();
        ctx.moveTo(gx, h - (gx % 72 === 0 ? 9 : 4));
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 24; gy < h - 12; gy += 24) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(gy % 72 === 0 ? 9 : 4, gy);
        ctx.stroke();
      }

      const cx = w * 0.5;
      const cy = h * 0.51;
      // Generous 1.5x zoom so the diamond octahedral unit cell commands the showcase window
      const focal = Math.min(w * 0.96, h * 2.25);
      const pitch = 0.34;
      const proj = verts.map((v) => proj3(v, yaw, pitch, 3.45, focal, cx, cy));

      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 0.9;
      for (const [a, b] of boxEdges) {
        ctx.beginPath();
        ctx.moveTo(proj[a][0], proj[a][1]);
        ctx.lineTo(proj[b][0], proj[b][1]);
        ctx.stroke();
      }

      const allStruts = [
        ...nnnStruts.map(([a, b]) => ({ a, b, type: 'nnn', depth: (proj[a][2] + proj[b][2]) * 0.5 })),
        ...nnStruts.map(([a, b]) => ({ a, b, type: 'nn', depth: (proj[a][2] + proj[b][2]) * 0.5 })),
      ];
      allStruts.sort((u, v) => v.depth - u.depth);

      for (const st of allStruts) {
        const front = Math.max(0.24, Math.min(1, (4.3 - st.depth) / 1.9));
        ctx.strokeStyle = st.type === 'nn' ? palette.accent : palette.brass;
        ctx.globalAlpha = st.type === 'nn' ? 0.38 + 0.62 * front : 0.26 + 0.52 * front;
        ctx.lineWidth = st.type === 'nn' ? 1.5 + 1.9 * front : 0.95 + 1.05 * front;
        ctx.beginPath();
        ctx.moveTo(proj[st.a][0], proj[st.a][1]);
        ctx.lineTo(proj[st.b][0], proj[st.b][1]);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      const joints = proj.map((p, i) => ({ p, interior: i >= 14 }));
      joints.sort((u, v) => v.p[2] - u.p[2]);
      for (const jt of joints) {
        const front = Math.max(0.26, Math.min(1, (4.3 - jt.p[2]) / 1.9));
        const col = jt.interior ? palette.accent : palette.brass;
        const r = jt.interior ? 4.8 : 3.2;
        if (!isLight) {
          ctx.fillStyle = col;
          ctx.globalAlpha = 0.24 * front;
          ctx.beginPath();
          ctx.arc(jt.p[0], jt.p[1], r * 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.45 + 0.55 * front;
        ctx.beginPath();
        ctx.arc(jt.p[0], jt.p[1], r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = palette.textFaint;
      ctx.font = '9.5px "SF Mono", "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText('NN + NNN \u00b7 z = 4', w - 12, h - 10);
    };
  });
}

function initLabMindShape(canvas) {
  // Large full-frame radiant 3D wireframe torus with multi-layered glowing (2, 3) manifold ribbon + wake tracer
  mountExhibit(canvas, 480, 200, () => {
    const R = 1.06;
    const r = 0.43;
    const torusPt = (u, v) => [
      (R + r * Math.cos(v)) * Math.cos(u),
      r * Math.sin(v),
      (R + r * Math.cos(v)) * Math.sin(u),
    ];

    let yaw = 0.42;
    let t = 0;

    return (ctx, w, h, advance) => {
      if (advance) {
        yaw += 0.0052;
        t += 0.025;
      }
      const isLight = getTheme() === 'light';
      ctx.fillStyle = wellBg(isLight);
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.51;
      // Generously zoomed full-frame torus
      const focal = Math.min(w * 0.86, h * 2.10);
      const pitch = 0.52;
      const P = (pt) => proj3(pt, yaw, pitch, 3.55, focal, cx, cy);

      // Subtle translucent torus wireframe + geodesic curvature bands
      const nMeridians = 24;
      for (let m = 0; m < nMeridians; m++) {
        const u = (m / nMeridians) * Math.PI * 2;
        ctx.strokeStyle = m % 4 === 0 ? palette.axis : palette.grid;
        ctx.lineWidth = m % 4 === 0 ? 1.0 : 0.75;
        ctx.beginPath();
        for (let k = 0; k <= 24; k++) {
          const v = (k / 24) * Math.PI * 2;
          const pt = P(torusPt(u, v));
          if (k === 0) ctx.moveTo(pt[0], pt[1]);
          else ctx.lineTo(pt[0], pt[1]);
        }
        ctx.stroke();
      }
      const nParallels = 10;
      for (let p = 0; p < nParallels; p++) {
        const v = (p / nParallels) * Math.PI * 2;
        ctx.strokeStyle = p % 5 === 0 ? palette.axis : palette.grid;
        ctx.lineWidth = p % 5 === 0 ? 1.0 : 0.75;
        ctx.beginPath();
        for (let k = 0; k <= 44; k++) {
          const u = (k / 44) * Math.PI * 2;
          const pt = P(torusPt(u, v));
          if (k === 0) ctx.moveTo(pt[0], pt[1]);
          else ctx.lineTo(pt[0], pt[1]);
        }
        ctx.stroke();
      }

      // Multi-layered glowing (2, 3) braided manifold ribbon (3 parallel harmonic strands)
      const STEPS = 150;
      const strandOffsets = [-0.14, 0.0, 0.14];
      if (!isLight) ctx.globalCompositeOperation = 'lighter';
      for (let st = 0; st < strandOffsets.length; st++) {
        const vOff = strandOffsets[st];
        const isCenter = st === 1;
        const pts = [];
        for (let k = 0; k <= STEPS; k++) {
          const s = (k / STEPS) * Math.PI * 2;
          pts.push({ p: P(torusPt(2 * s, 3 * s + t * 0.35 + vOff)), s });
        }
        for (let k = 0; k < STEPS; k++) {
          const a = pts[k];
          const b = pts[k + 1];
          const depth = (a.p[2] + b.p[2]) * 0.5;
          const front = Math.max(0.20, Math.min(1, (4.7 - depth) / 2.2));
          ctx.strokeStyle = phaseColor(a.s * 2 + t * 0.5 + st * 0.25, isLight, 1);
          ctx.globalAlpha = (isCenter ? 0.30 + 0.70 * front : 0.14 + 0.36 * front);
          ctx.lineWidth = isCenter ? 1.4 + 2.2 * front : 0.8 + 1.0 * front;
          ctx.beginPath();
          ctx.moveTo(a.p[0], a.p[1]);
          ctx.lineTo(b.p[0], b.p[1]);
          ctx.stroke();
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;

      // Glowing orbital state tracer with fading multi-bead wake
      const sparkS = (t * 0.44) % (Math.PI * 2);
      for (let wIdx = 5; wIdx >= 0; wIdx--) {
        const sWake = sparkS - wIdx * 0.055;
        const sp = P(torusPt(2 * sWake, 3 * sWake + t * 0.35));
        const fade = 1 - wIdx / 6;
        if (!isLight && wIdx === 0) {
          ctx.fillStyle = palette.orange;
          ctx.globalAlpha = 0.35;
          ctx.beginPath();
          ctx.arc(sp[0], sp[1], 12, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 0.25 + 0.75 * fade;
        ctx.fillStyle = wIdx === 0 ? palette.orange : palette.accent;
        ctx.beginPath();
        ctx.arc(sp[0], sp[1], 2.0 + 3.0 * fade, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
  });
}

// =========================================================================
// 4. Side-by-Side Live Companion to #eq-home-capital (#canvas-home-eq-companion)
// =========================================================================

function initHomeEqCompanion() {
  const canvas = document.getElementById('canvas-home-eq-companion');
  if (!canvas) return;

  function normalizeSym(sym) {
    if (!sym) return null;
    if (sym === 'Iphi' || sym === 'I_phi') return 'Iphi';
    if (sym === 'rho') return 'rho';
    if (sym === 'C') return 'C';
    return null;
  }

  mountExhibit(
    canvas,
    460,
    340,
    () => {
      // Independent 32-oscillator ring synced to Home's live K so it stays alive even when Hero is offscreen
      const N = 32;
      const th = new Float32Array(N);
      const thNext = new Float32Array(N);
      const om = new Float32Array(N);
      const edges = [];
      const adj = Array.from({ length: N }, () => []);
      const seen = new Set();

      function addE(a, b, chord = false) {
        const u = Math.min(a, b);
        const v = Math.max(a, b);
        const key = `${u}:${v}`;
        if (u === v || seen.has(key)) return;
        seen.add(key);
        edges.push({ a: u, b: v, chord });
        adj[u].push(v);
        adj[v].push(u);
      }

      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2;
        om[i] = Math.cos(3 * a) * 0.90 + Math.sin(2 * a) * 0.32 + Math.sin(i * 11.3) * 0.25;
        th[i] = (a * 1.4 + Math.sin(i * 3.7)) % (Math.PI * 2);
        addE(i, (i + 1) % N, false);
        addE(i, (i + 2) % N, false);
      }
      // Intra-cluster harmonic chords inside 3 sectors
      for (let s = 0; s < 3; s++) {
        const b = Math.floor((s * N) / 3);
        addE(b + 1, (b + 5) % N, true);
        addE(b + 2, (b + 7) % N, true);
        addE(b + 4, (b + 9) % N, true);
      }

      let curK = window.__COH_HOME_STATE__?.K ?? K_EDGE;
      let focusedSym = null;
      let pulseT = 0;

      window.addEventListener('coh:home-state', (e) => {
        if (e.detail && typeof e.detail.K === 'number') curK = e.detail.K;
      });

      function stepRing(Kval) {
        const dt = 0.044;
        const kEff = Kval > 1.3 ? Kval + 1.35 * (Kval - 1.3) : Kval;
        const noise = Kval < 0.35 ? 0.24 : 0.14;
        for (let i = 0; i < N; i++) {
          const nbs = adj[i];
          let coup = 0;
          for (let m = 0; m < nbs.length; m++) coup += Math.sin(th[nbs[m]] - th[i]);
          const pull = (nbs.length ? coup / nbs.length : 0) * 3.6 * kEff;
          thNext[i] = th[i] + (om[i] + pull) * dt + (Math.random() - 0.5) * noise;
        }
        for (let i = 0; i < N; i++) th[i] = thNext[i];
      }

      function measureRing() {
        let alignSum = 0;
        for (let e = 0; e < edges.length; e++) {
          alignSum += Math.cos(th[edges[e].b] - th[edges[e].a]);
        }
        const Iphi = Math.max(0, alignSum / edges.length);
        let cs = 0;
        let sn = 0;
        for (let i = 0; i < N; i++) {
          cs += Math.cos(th[i]);
          sn += Math.sin(th[i]);
        }
        const meanR = Math.hypot(cs, sn) / N;
        const meanAng = Math.atan2(sn, cs);
        const rho = Math.max(0, 1 - meanR);
        const C = Iphi * rho;
        return { Iphi, rho, C, meanR, meanAng };
      }

      // Warm up initial ring at Living Edge K* so initial live readouts match frame 1 identically
      for (let w = 0; w < 85; w++) stepRing(curK);
      let liveCompanion = measureRing();

      // Single source of truth: bridge #eq-home-capital directly to this 32-oscillator ring
      wireEquationBridge('eq-home-capital', {
        onFocus(sym) {
          focusedSym = normalizeSym(sym);
        },
        getLiveValue(sym) {
          const k = normalizeSym(sym);
          if (k === 'Iphi') return `Live (32-oscillator ring): Alignment = ${liveCompanion.Iphi.toFixed(2)}`;
          if (k === 'rho') return `Live (32-oscillator ring): \u03c1 = ${liveCompanion.rho.toFixed(2)}`;
          if (k === 'C') {
            return `Live (32-oscillator ring): C = ${liveCompanion.C.toFixed(2)} (${liveCompanion.Iphi.toFixed(2)} \u00d7 ${liveCompanion.rho.toFixed(2)})`;
          }
          return null;
        },
      });

      const K_MIN = 0.05;
      const K_MAX = 3.20;

      // Analytic-style smooth reference curves matching the 3-regime physics on [0.05, 3.20]
      function curveIphi(kv) {
        return Math.min(0.98, 1 - Math.exp(-kv * 1.95));
      }
      function curveRho(kv) {
        return Math.max(0.03, 1 / (1 + Math.pow(kv / 1.18, 2.75)));
      }
      function curveC(kv) {
        return curveIphi(kv) * curveRho(kv);
      }

      return (ctx, w, h, advance) => {
        // Pull latest K from Home Hero if updated
        if (window.__COH_HOME_STATE__ && typeof window.__COH_HOME_STATE__.K === 'number') {
          curK = window.__COH_HOME_STATE__.K;
        }
        if (advance) {
          stepRing(curK);
          stepRing(curK);
          pulseT += 0.05;
        }

        // Measure live ring metrics (shared identically with EquationBridge live chips!)
        liveCompanion = measureRing();
        const { Iphi: liveIphi, rho: liveRho, C: liveC, meanR, meanAng } = liveCompanion;

        const activeSym = focusedSym || null;
        const hlIphi = activeSym === 'Iphi';
        const hlRho = activeSym === 'rho';
        const hlC = activeSym === 'C';

        const isLight = getTheme() === 'light';
        ctx.fillStyle = wellBg(isLight);
        ctx.fillRect(0, 0, w, h);

        // --- TOP HALF (~55%): 32-Oscillator Ring + Outer Phase-Diversity Spectrum Wheel ---
        const topH = Math.round(h * 0.56);
        const cx = w * 0.5;
        const cy = topH * 0.53;
        const ringR = Math.min(w * 0.25, topH * 0.37);

        // Outer phase-diversity spectrum wheel (lights up vibrantly when rho is focused!)
        const specR = ringR + 15;
        const specSegs = 48;
        for (let k = 0; k < specSegs; k++) {
          const a0 = (k / specSegs) * Math.PI * 2;
          const a1 = ((k + 1) / specSegs) * Math.PI * 2 + 0.02;
          ctx.strokeStyle = phaseColor(a0, isLight, 1);
          ctx.globalAlpha = hlRho ? 0.92 : isLight ? 0.16 : 0.18;
          ctx.lineWidth = hlRho ? 3.2 : 1.1;
          ctx.beginPath();
          ctx.arc(cx, cy, specR, a0, a1);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        const nodePos = Array.from({ length: N }, (_, i) => {
          const a = (i / N) * Math.PI * 2 - Math.PI / 2;
          return [cx + Math.cos(a) * ringR, cy + Math.sin(a) * ringR];
        });

        // Neighbor arcs & chords (flare bright geodesic teal when Iphi is focused!)
        for (let e = 0; e < edges.length; e++) {
          const { a, b, chord } = edges[e];
          const agree = Math.cos(th[b] - th[a]);
          if (agree < 0.32 && !hlIphi) continue;
          const s = Math.max(0, (agree - 0.32) / 0.68);
          const pa = nodePos[a];
          const pb = nodePos[b];
          const midPh = Math.atan2(Math.sin(th[a]) + Math.sin(th[b]), Math.cos(th[a]) + Math.cos(th[b]));
          ctx.strokeStyle = hlIphi ? palette.accent : phaseColor(midPh, isLight, 1);
          ctx.globalAlpha = hlIphi
            ? Math.min(1, 0.28 + s * 0.72)
            : hlRho
            ? 0.16 * s
            : (0.20 + 0.65 * s);
          ctx.lineWidth = (chord ? 1.0 : 1.4) + s * (hlIphi ? 2.4 : 1.4);
          ctx.beginPath();
          if (chord) {
            const mx = (pa[0] + pb[0]) * 0.5;
            const my = (pa[1] + pb[1]) * 0.5;
            ctx.moveTo(pa[0], pa[1]);
            ctx.quadraticCurveTo(mx + (cx - mx) * 0.30, my + (cy - my) * 0.30, pb[0], pb[1]);
          } else {
            ctx.moveTo(pa[0], pa[1]);
            ctx.lineTo(pb[0], pb[1]);
          }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Inner phase-spread wheel showing global unison vector R & spread rho = 1 - |R|
        const wheelR = ringR * 0.44;
        ctx.fillStyle = palette.surface;
        ctx.beginPath();
        ctx.arc(cx, cy, wheelR + 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = hlRho ? palette.burgundy : palette.axis;
        ctx.lineWidth = hlRho ? 2.4 : 1.0;
        ctx.beginPath();
        ctx.arc(cx, cy, wheelR, 0, Math.PI * 2);
        ctx.stroke();

        for (let i = 0; i < N; i++) {
          const px = cx + Math.cos(th[i]) * wheelR;
          const py = cy + Math.sin(th[i]) * wheelR;
          ctx.fillStyle = phaseColor(th[i], isLight, hlRho ? 0.96 : 0.78);
          ctx.beginPath();
          ctx.arc(px, py, hlRho ? 2.8 : 1.9, 0, Math.PI * 2);
          ctx.fill();
        }

        // Mean resultant arrow inside wheel
        const rLen = meanR * (wheelR - 3);
        ctx.strokeStyle = hlRho ? palette.burgundy : palette.brass;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(meanAng) * rLen, cy + Math.sin(meanAng) * rLen);
        ctx.stroke();

        // 32 outer oscillator orbs
        for (let i = 0; i < N; i++) {
          const [nx, ny] = nodePos[i];
          const col = phaseColor(th[i], isLight, 1);
          if (!isLight && (hlIphi || hlRho)) {
            ctx.fillStyle = col;
            ctx.globalAlpha = 0.25;
            ctx.beginPath();
            ctx.arc(nx, ny, 7.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
          }
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(nx, ny, 4.1, 0, Math.PI * 2);
          ctx.fill();
        }

        // Top-left, center system identity, and top-right live badges (real typographic subscripts)
        ctx.font = '600 10px "SF Mono", "IBM Plex Mono", monospace';
        ctx.fillStyle = hlIphi ? palette.accent : palette.textSoft;
        drawMathRuns(ctx, [{ base: 'I', sub: '\u03c6' }, ` = ${liveIphi.toFixed(2)}`], 14, 19, 'left');

        ctx.font = '9.5px "SF Mono", "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = palette.textFaint;
        ctx.fillText('32-oscillator ring', cx, 19);

        ctx.font = '600 10px "SF Mono", "IBM Plex Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillStyle = hlRho ? palette.burgundy : palette.textSoft;
        ctx.fillText(`\u03c1 = ${liveRho.toFixed(2)}`, w - 14, 19);

        // Horizontal hairline divider between ring and C(K) curve
        ctx.strokeStyle = palette.rule;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(14, topH);
        ctx.lineTo(w - 14, topH);
        ctx.stroke();

        // --- BOTTOM HALF (~44%): Live C(K) Bell Curve + Glowing K_BKT Line ---
        const gx = 20;
        const gy = topH + 22;
        const gw = w - 40;
        const gh = h - gy - 26;

        const mapX = (kv) => gx + ((Math.max(K_MIN, Math.min(K_MAX, kv)) - K_MIN) / (K_MAX - K_MIN)) * gw;
        const mapY = (val) => gy + gh - Math.max(0, Math.min(1, val)) * gh;

        // Subtle baseline & plot box
        ctx.strokeStyle = palette.grid;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(gx, gy + gh);
        ctx.lineTo(gx + gw, gy + gh);
        ctx.stroke();

        // I_phi(K) & rho(K) dashed guide curves
        const drawGuide = (fn, col, active) => {
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = col;
          ctx.globalAlpha = active ? 0.95 : 0.36;
          ctx.lineWidth = active ? 2.1 : 1.05;
          ctx.beginPath();
          for (let s = 0; s <= 56; s++) {
            const kv = K_MIN + (s / 56) * (K_MAX - K_MIN);
            const x = mapX(kv);
            const y = mapY(fn(kv));
            if (s === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.restore();
        };
        drawGuide(curveIphi, palette.accent, hlIphi);
        drawGuide(curveRho, palette.burgundy, hlRho);

        // Glowing golden area under C(K) (pulses richly when C is focused!)
        ctx.beginPath();
        for (let s = 0; s <= 56; s++) {
          const kv = K_MIN + (s / 56) * (K_MAX - K_MIN);
          const x = mapX(kv);
          const y = mapY(curveC(kv) * 1.45);
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.lineTo(gx + gw, gy + gh);
        ctx.lineTo(gx, gy + gh);
        ctx.closePath();
        const cFillAlpha = hlC ? (isLight ? 0.28 : 0.34) : (isLight ? 0.12 : 0.16);
        ctx.fillStyle = isLight
          ? `rgba(180, 83, 9, ${cFillAlpha.toFixed(2)})`
          : `rgba(216, 166, 87, ${cFillAlpha.toFixed(2)})`;
        ctx.fill();

        // Main C(K) curve
        ctx.strokeStyle = palette.orange;
        ctx.lineWidth = hlC ? 3.2 : 2.1;
        ctx.beginPath();
        for (let s = 0; s <= 56; s++) {
          const kv = K_MIN + (s / 56) * (K_MAX - K_MIN);
          const x = mapX(kv);
          const y = mapY(curveC(kv) * 1.45);
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Vertical golden Living Edge K* peak line
        const edgeX = mapX(K_EDGE);
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = hlC ? palette.orange : palette.brass;
        ctx.globalAlpha = hlC ? 0.95 : 0.72;
        ctx.lineWidth = hlC ? 2.0 : 1.35;
        ctx.beginPath();
        ctx.moveTo(edgeX, gy - 4);
        ctx.lineTo(edgeX, gy + gh);
        ctx.stroke();
        ctx.restore();

        ctx.font = `${hlC ? '700 ' : '600 '}9.5px "SF Mono", "IBM Plex Mono", monospace`;
        ctx.fillStyle = hlC ? palette.orange : palette.brass;
        drawMathRuns(ctx, [{ base: 'K', sup: '*' }, ' (Living Edge)'], Math.max(gx + 54, edgeX), gy - 7, 'center');

        // Live marker at current Home K
        const liveX = mapX(curK);
        const liveY = mapY(Math.min(0.96, curveC(curK) * 1.45));
        const haloR = hlC ? 11 + 3.5 * Math.sin(pulseT * 2.2) : 8 + 1.5 * Math.sin(pulseT * 1.4);
        ctx.strokeStyle = palette.orange;
        ctx.globalAlpha = hlC ? 0.78 : 0.45;
        ctx.lineWidth = hlC ? 2.0 : 1.3;
        ctx.beginPath();
        ctx.arc(liveX, liveY, haloR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;

        ctx.fillStyle = palette.orange;
        ctx.beginPath();
        ctx.arc(liveX, liveY, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = wellBg(isLight);
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Bottom axis labels & live Capital readout
        ctx.font = '9.5px "SF Mono", "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = palette.textFaint;
        ctx.fillText('Chaos', gx, h - 8);

        ctx.textAlign = 'center';
        ctx.fillStyle = hlC ? palette.orange : palette.textSoft;
        ctx.fillText(`K = ${curK.toFixed(2)} \u00b7 C = ${liveC.toFixed(2)}`, cx, h - 8);

        ctx.textAlign = 'right';
        ctx.fillStyle = palette.textFaint;
        ctx.fillText('Crystal', gx + gw, h - 8);
      };
    },
    {
      heightForWidth: (w) => Math.round(Math.max(290, Math.min(350, w * 0.74))),
    }
  );
}

// --- Auto-boot all matching exhibits on page load ---

function bootHomeVisuals() {
  initHomeAscent();
  initHomeEqCompanion();

  const actHandlers = {
    '01': initActPreview01,
    '02': initActPreview02,
    '03': initActPreview03,
    '04': initActPreview04,
    '05': initActPreview05,
  };
  document.querySelectorAll('canvas[data-act-preview]').forEach((canvas) => {
    const key = canvas.dataset.actPreview;
    if (actHandlers[key]) actHandlers[key](canvas);
  });

  const labHandlers = {
    cosmos: initLabCosmos,
    universe: initLabUniverse,
    metamaterial: initLabMetamaterial,
    'mind-shape': initLabMindShape,
  };
  document.querySelectorAll('canvas[data-lab-preview]').forEach((canvas) => {
    const key = canvas.dataset.labPreview;
    if (labHandlers[key]) labHandlers[key](canvas);
  });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootHomeVisuals, { once: true });
  } else {
    bootHomeVisuals();
  }
}

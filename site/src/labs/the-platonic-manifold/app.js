/* The Platonic Manifold — Five Distinct Real-Data Visual Stories */
(function () {
  "use strict";

  const TOPIC_COLORS = [
    "#0284c7", // Astronomy
    "#059669", // Cell Biology
    "#7c3aed", // Neuroscience
    "#2563eb", // Quantum Physics
    "#dc2626", // Thermodynamics
    "#0891b2", // Optics
    "#d97706", // Cryptography
    "#ea580c", // Compilers
    "#db2777", // NLP
    "#4f46e5", // Number Theory
  ];

  let DATA = null;

  // ---------- Bulletproof Canvas Setup (parent-sized, never self-amplifies) ----------
  function setupCanvas(canvas) {
    const parent = canvas.parentElement;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(10, Math.min(2000, parent ? parent.clientWidth : 720));
    const h = Math.max(10, Math.min(1200, parent ? parent.clientHeight : 500));
    const pw = Math.round(w * dpr);
    const ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  // ---------- Quaternion SLERP & 3D Rigid Rotation Math ----------
  function slerpQuat(qTarget, t) {
    // Interpolate smoothly from identity [1, 0, 0, 0] to unit quaternion qTarget [w, x, y, z]
    let w = qTarget[0], x = qTarget[1], y = qTarget[2], z = qTarget[3];
    if (w < 0) { w = -w; x = -x; y = -y; z = -z; }
    const cosHalf = Math.min(1.0, Math.max(-1.0, w));
    if (cosHalf > 0.9999) {
      const n = Math.hypot(1 - t + t * w, t * x, t * y, t * z) || 1;
      return [(1 - t + t * w) / n, (t * x) / n, (t * y) / n, (t * z) / n];
    }
    const halfTheta = Math.acos(cosHalf);
    const sinHalf = Math.sin(halfTheta);
    const a = Math.sin((1 - t) * halfTheta) / sinHalf;
    const b = Math.sin(t * halfTheta) / sinHalf;
    return [a + b * w, b * x, b * y, b * z];
  }

  function quatToMat3(q) {
    const [w, x, y, z] = q;
    const xx = x * x, yy = y * y, zz = z * z;
    const xy = x * y, xz = x * z, yz = y * z;
    const wx = w * x, wy = w * y, wz = w * z;
    return [
      [1 - 2 * (yy + zz), 2 * (xy - wz), 2 * (xz + wy)],
      [2 * (xy + wz), 1 - 2 * (xx + zz), 2 * (yz - wx)],
      [2 * (xz - wy), 2 * (yz + wx), 1 - 2 * (xx + yy)],
    ];
  }

  function rotMatVec(M, p) {
    return [
      M[0][0] * p[0] + M[0][1] * p[1] + M[0][2] * p[2],
      M[1][0] * p[0] + M[1][1] * p[1] + M[1][2] * p[2],
      M[2][0] * p[0] + M[2][1] * p[1] + M[2][2] * p[2],
    ];
  }

  function rotYMat(a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [[c, 0, -s], [0, 1, 0], [s, 0, c]];
  }

  function projectUnitSphere(p, rotY, rotX, cx, cy, R) {
    const cyA = Math.cos(rotY), syA = Math.sin(rotY);
    const cxA = Math.cos(rotX), sxA = Math.sin(rotX);
    const x1 = p[0] * cyA - p[2] * syA;
    const z1 = p[0] * syA + p[2] * cyA;
    const y2 = p[1] * cxA - z1 * sxA;
    const z2 = p[1] * sxA + z1 * cxA;
    // Orthographic-leaning gentle perspective so unit-sphere points sit crisply ON the circle boundary!
    const persp = 4.6 / (4.6 - z2 * 0.45);
    return { x: cx + x1 * R * persp, y: cy - y2 * R * persp, z: z2, s: persp };
  }

  function drawCrispGlobe(ctx, rotY, rotX, cx, cy, R) {
    ctx.save();
    // Subtle translucent sunlit globe wash on pure white
    const g = ctx.createRadialGradient(cx - R * 0.28, cy - R * 0.28, R * 0.08, cx, cy, R);
    g.addColorStop(0, "rgba(248, 250, 252, 0.72)");
    g.addColorStop(0.78, "rgba(241, 245, 249, 0.36)");
    g.addColorStop(1, "rgba(226, 232, 240, 0.22)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();

    // Crisp outer rim
    ctx.strokeStyle = "rgba(15, 23, 42, 0.14)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();

    // Whisper-light latitude/longitude rings
    ctx.strokeStyle = "rgba(15, 23, 42, 0.065)";
    ctx.lineWidth = 0.9;
    for (let ring = 0; ring < 3; ring++) {
      ctx.beginPath();
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        let p;
        if (ring === 0) p = [Math.cos(a), 0, Math.sin(a)];
        else if (ring === 1) p = [Math.cos(a), Math.sin(a), 0];
        else p = [0, Math.sin(a), Math.cos(a)];
        const q = projectUnitSphere(p, rotY, rotX, cx, cy, R);
        if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function attachOrbitDrag(el, state) {
    let dragging = false, lx = 0, ly = 0;
    const down = (e) => {
      dragging = true;
      const pt = e.touches ? e.touches[0] : e;
      lx = pt.clientX; ly = pt.clientY;
      state.autoSpin = false;
      if (state.onDragStart) state.onDragStart();
    };
    const move = (e) => {
      if (!dragging) return;
      const pt = e.touches ? e.touches[0] : e;
      const dx = pt.clientX - lx;
      const dy = pt.clientY - ly;
      lx = pt.clientX; ly = pt.clientY;
      if (state.dragTarget === "twist") {
        // Step 3: reader drags the physics globe directly against OpenAI's rings!
        state.userTwistY += dx * 0.011;
      } else {
        state.rotY += dx * 0.008;
        state.rotX = Math.max(-1.25, Math.min(1.25, state.rotX + dy * 0.008));
      }
    };
    const up = () => { dragging = false; };
    el.addEventListener("mousedown", down);
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    el.addEventListener("touchstart", down, { passive: true });
    window.addEventListener("touchmove", move, { passive: true });
    window.addEventListener("touchend", up);
  }

  // =========================================================================
  // FIGURE 1: BIG SURFACE GLOBE — TANGLE -> SETTLE -> REAL RIGID ROTATION
  // =========================================================================
  function initHero() {
    const hero = DATA.hero;
    const frames = hero.frames;
    const edges = hero.edges;
    const domIds = DATA.points_meta.dom_ids;
    const texts = DATA.points_meta.texts;
    const topicLabels = DATA.meta.topic_labels;
    const oaiPts = hero.ghost_openai;

    const canvas = document.getElementById("heroCanvas");
    const scoreVal = document.getElementById("heroScoreVal");
    const scoreLbl = document.getElementById("heroScoreLbl");
    const capEl = document.getElementById("heroStepCap");
    const hoverTip = document.getElementById("heroHoverTip");
    const dragHint = document.getElementById("heroDragHint");
    const playBtn = document.getElementById("heroPlayBtn");
    const pills = Array.from(document.querySelectorAll("#heroBar .anim-step"));

    const cam = { rotY: 0.35, rotX: 0.22, autoSpin: true, dragTarget: "cam", userTwistY: 0 };
    attachOrbitDrag(canvas, cam);

    let playing = true;
    let stage = 0; // 0: Tangle, 1: Physics settles, 2: Rigid rotation onto OpenAI
    let stageTime = 0;
    let framePos = 0;
    let rotFrac = 0;      // 0 -> 1 quaternion SLERP turning physics globe onto OpenAI
    let ringsAlpha = 0;   // 0 -> 1 fade-in for OpenAI target rings
    let lastScreenPts = [];
    let hoverIdx = -1;

    function setStage(idx, manual) {
      stage = idx;
      stageTime = 0;
      cam.userTwistY = 0;
      cam.dragTarget = idx === 2 ? "twist" : "cam";
      dragHint.textContent = idx === 2 ? "Drag to twist the globe" : "Drag to rotate";

      if (manual) {
        playing = false;
        playBtn.innerHTML = "&#9654;";
      }
      pills.forEach((p, i) => p.classList.toggle("active", i === stage));

      if (stage === 0) {
        framePos = 0;
        rotFrac = 0;
        ringsAlpha = 0;
        capEl.innerHTML = `<strong>Tangled text.</strong> 400 real science sentences, scattered across a sphere. Thin lines join sentences that share meaningful words.`;
      } else if (stage === 1) {
        framePos = 0; // always animate the physical pull-in smoothly!
        rotFrac = 0;
        ringsAlpha = 0;
        capEl.innerHTML = `<strong>Physics settles.</strong> Shared words pull; crowding pushes. With no neural network, the tangle relaxes into ten topic clusters, and the match to OpenAI climbs from 10.8% to 97.5% on these 400 sentences.`;
      } else {
        framePos = frames.length - 1;
        rotFrac = 0; // always animate the REAL rigid 3-D turn onto OpenAI!
        ringsAlpha = 1;
        capEl.innerHTML = `<strong>Rotate onto OpenAI.</strong> Open rings mark where OpenAI’s <code>text-embedding-3-large</code> puts each sentence. The physics globe starts 112&deg; away, then turns as one rigid body until every dot sits in its ring. Drag to twist it yourself.`;
      }
    }

    pills.forEach((b) => b.addEventListener("click", () => setStage(parseInt(b.dataset.step, 10), true)));
    playBtn.addEventListener("click", () => {
      playing = !playing;
      playBtn.innerHTML = playing ? "&#10074;&#10074;" : "&#9654;";
      if (playing && stage === 2 && stageTime > 3.5) setStage(0, false);
    });

    // Hover any dot on the globe to read its real sentence!
    canvas.addEventListener("mousemove", (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      let best = -1, bestD2 = 144; // 12px radius
      for (let i = 0; i < lastScreenPts.length; i++) {
        const sp = lastScreenPts[i];
        if (sp.z < -0.15) continue; // prioritize front hemisphere
        const dx = sp.x - mx, dy = sp.y - my;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestD2) { bestD2 = d2; best = sp.i; }
      }
      hoverIdx = best;
      if (best >= 0) {
        const d = domIds[best];
        hoverTip.innerHTML = `<strong style="color:${TOPIC_COLORS[d]}">${topicLabels[d]}:</strong> ${texts[best]}`;
        hoverTip.classList.add("show");
      } else {
        hoverTip.classList.remove("show");
      }
    });
    canvas.addEventListener("mouseleave", () => {
      hoverIdx = -1;
      hoverTip.classList.remove("show");
    });

    setStage(0, false);

    let last = performance.now();
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (cam.autoSpin && stage !== 2) cam.rotY += dt * 0.20;
      else if (cam.autoSpin && stage === 2) cam.rotY += dt * 0.08;

      stageTime += dt;
      if (stage === 0) {
        framePos = 0;
        rotFrac = 0;
        ringsAlpha = Math.max(0, ringsAlpha - dt * 3);
        if (playing && stageTime >= 2.2) setStage(1, false);
      } else if (stage === 1) {
        const frac = Math.min(1, stageTime / 4.2);
        const eased = 1 - Math.pow(1 - frac, 1.55);
        framePos = eased * (frames.length - 1);
        rotFrac = 0;
        ringsAlpha = Math.max(0, ringsAlpha - dt * 3);
        if (playing && stageTime >= 5.3) setStage(2, false);
      } else {
        framePos = frames.length - 1;
        ringsAlpha = Math.min(1, stageTime / 0.55);
        // Pause 0.7s so reader SEES the two globes sitting misaligned, then perform smooth rigid turn over 2.0s!
        const turnT = Math.max(0, Math.min(1, (stageTime - 0.7) / 2.0));
        // Smooth cubic ease-in-out
        rotFrac = turnT < 0.5 ? 4 * turnT * turnT * turnT : 1 - Math.pow(-2 * turnT + 2, 3) / 2;
        if (playing && stageTime >= 6.4) setStage(0, false);
      }

      const i0 = Math.floor(framePos);
      const i1 = Math.min(frames.length - 1, i0 + 1);
      const a = framePos - i0;
      const f0 = frames[i0], f1 = frames[i1];

      // Build current rigid 3-D rotation matrix for physics globe (SLERP + optional manual twist!)
      const qCur = slerpQuat(hero.align_quat, rotFrac);
      let Mrot = quatToMat3(qCur);
      if (Math.abs(cam.userTwistY) > 1e-4) {
        const Mt = rotYMat(cam.userTwistY);
        // Mt * Mrot
        const C = [[0,0,0],[0,0,0],[0,0,0]];
        for (let r = 0; r < 3; r++)
          for (let c = 0; c < 3; c++)
            C[r][c] = Mt[r][0]*Mrot[0][c] + Mt[r][1]*Mrot[1][c] + Mt[r][2]*Mrot[2][c];
        Mrot = C;
      }

      // Interpolate surface points & keep unit length on S^2
      const N = f0.pts.length;
      const curPts = new Array(N);
      for (let i = 0; i < N; i++) {
        const p0 = f0.pts[i], p1 = f1.pts[i];
        let vx = p0[0] + (p1[0] - p0[0]) * a;
        let vy = p0[1] + (p1[1] - p0[1]) * a;
        let vz = p0[2] + (p1[2] - p0[2]) * a;
        const vn = Math.hypot(vx, vy, vz) || 1;
        vx /= vn; vy /= vn; vz /= vn;
        curPts[i] = rotMatVec(Mrot, [vx, vy, vz]);
      }

      const { ctx, w, h } = setupCanvas(canvas);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5, cy = h * 0.50;
      const R = Math.min(w, h) * 0.44;
      drawCrispGlobe(ctx, cam.rotY, cam.rotX, cx, cy, R);

      // Project all points
      const proj = new Array(N);
      for (let i = 0; i < N; i++) {
        const pr = projectUnitSphere(curPts[i], cam.rotY, cam.rotX, cx, cy, R);
        proj[i] = { x: pr.x, y: pr.y, z: pr.z, s: pr.s, d: domIds[i], i };
      }

      // Draw real coupling threads (dramatic hairball on Step 1 -> pull tight into knots on Step 2 -> fade out cleanly on Step 3!)
      const edgeAlpha = stage === 0 ? 0.24 : stage === 1 ? Math.max(0.08, 0.24 - (framePos / frames.length) * 0.14) : 0.0;
      if (edgeAlpha > 0.01) {
        ctx.save();
        ctx.lineWidth = 0.85;
        for (let k = 0; k < edges.length; k++) {
          const pa = proj[edges[k][0]];
          const pb = proj[edges[k][1]];
          const front = (pa.z + pb.z) * 0.5;
          const al = front > -0.1 ? edgeAlpha : edgeAlpha * 0.28;
          ctx.strokeStyle = `rgba(15, 118, 110, ${al.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Step 3: Draw OpenAI target open rings + leftover residual tethers once rotated close!
      if (ringsAlpha > 0.01) {
        ctx.save();
        const tetherAlpha = ringsAlpha * Math.max(0, (rotFrac - 0.55) / 0.45) * 0.24;
        if (tetherAlpha > 0.01 && Math.abs(cam.userTwistY) < 0.2) {
          ctx.lineWidth = 0.75;
          ctx.strokeStyle = `rgba(37, 99, 235, ${tetherAlpha.toFixed(3)})`;
          for (let i = 0; i < N; i += 2) {
            const g = projectUnitSphere(oaiPts[i], cam.rotY, cam.rotX, cx, cy, R);
            if (g.z < -0.05 && proj[i].z < -0.05) continue;
            ctx.beginPath();
            ctx.moveTo(proj[i].x, proj[i].y);
            ctx.lineTo(g.x, g.y);
            ctx.stroke();
          }
        }
        for (let i = 0; i < N; i++) {
          const g = projectUnitSphere(oaiPts[i], cam.rotY, cam.rotX, cx, cy, R);
          const front = g.z >= 0;
          ctx.strokeStyle = TOPIC_COLORS[domIds[i] % TOPIC_COLORS.length];
          ctx.globalAlpha = ringsAlpha * (front ? 0.56 : 0.14);
          ctx.lineWidth = front ? 1.25 : 0.8;
          ctx.beginPath();
          ctx.arc(g.x, g.y, 4.9 * g.s, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Depth-sorted unit-sphere dots (front hemisphere solid, back hemisphere soft faint!)
      const sorted = proj.slice().sort((a, b) => a.z - b.z);
      lastScreenPts = sorted;
      for (let k = 0; k < sorted.length; k++) {
        const it = sorted[k];
        const isFront = it.z >= 0;
        const isHov = it.i === hoverIdx;
        ctx.globalAlpha = isHov ? 1.0 : (isFront ? 0.62 + 0.34 * it.z : 0.13 + 0.14 * (it.z + 1));
        ctx.fillStyle = TOPIC_COLORS[it.d % TOPIC_COLORS.length];
        ctx.beginPath();
        ctx.arc(it.x, it.y, (isHov ? 6.2 : 3.55) * it.s, 0, Math.PI * 2);
        ctx.fill();
        if (isHov) {
          ctx.strokeStyle = "#111827";
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1.0;

      // Direct ON-GLOBE topic labels (fade in smoothly as knots form — NO separate legend!)
      const labelAlpha = stage === 0 ? 0.0 : stage === 1 ? Math.max(0, (framePos / frames.length - 0.35) / 0.65) : 1.0;
      if (labelAlpha > 0.02) {
        ctx.save();
        ctx.font = "600 12px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (let tid = 0; tid < hero.topic_centers_own.length; tid++) {
          const pRot = rotMatVec(Mrot, hero.topic_centers_own[tid]);
          const q = projectUnitSphere(pRot, cam.rotY, cam.rotX, cx, cy, R);
          if (q.z < -0.05) continue; // only label patches on the visible front hemisphere!
          const al = labelAlpha * Math.min(1, (q.z + 0.15) * 1.4);
          ctx.globalAlpha = al;
          // Crisp white halo behind ink label
          ctx.lineWidth = 3.6;
          ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
          ctx.strokeText(topicLabels[tid], q.x, q.y);
          ctx.fillStyle = TOPIC_COLORS[tid];
          ctx.fillText(topicLabels[tid], q.x, q.y);
        }
        ctx.restore();
      }

      // Live single ticking score in top-right corner
      const curT10 = f0.openai_t10 + (f1.openai_t10 - f0.openai_t10) * a;
      if (stage === 2 && Math.abs(cam.userTwistY) > 0.08) {
        const twistDeg = Math.round(Math.abs(((cam.userTwistY * 180 / Math.PI) % 360 + 540) % 360 - 180));
        scoreVal.textContent = `${twistDeg}° off`;
        scoreVal.style.color = "#c2410c";
        scoreLbl.textContent = "manual rotation offset";
      } else {
        scoreVal.textContent = `${curT10.toFixed(1)}%`;
        scoreVal.style.color = curT10 > 70 ? "#0f766e" : "#6b7280";
        scoreLbl.textContent = stage === 2 && rotFrac < 0.98 ? "rotating rigid body…" : "top-10 match to OpenAI";
      }

      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // =========================================================================
  // FIGURE 2: 100x100 SENTENCE SIMILARITY TILES (NO GLOBE!) + 1x -> 1Mx SLIDER
  // =========================================================================
  function decodeU8(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function renderSimilarityTile(canvas, u8, size, palette, hoverRow) {
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    const img = ctx.createImageData(size, size);
    const d = img.data;

    // Pure white at low similarity -> deep editorial teal (or muted terracotta for collapsed smear!)
    for (let i = 0; i < size * size; i++) {
      const v = u8[i] / 255.0; // mapped from [-0.15, 0.75]
      // Zero cosine sits around v = 0.167; enhance contrast cleanly above baseline
      const t = Math.max(0, Math.min(1, (v - 0.14) / 0.72));
      const p = Math.pow(t, 0.85);
      let r, g, b;
      if (palette === "danger") {
        // Warm white -> terracotta coral smear
        r = Math.round(255 - p * (255 - 194));
        g = Math.round(255 - p * (255 - 65));
        b = Math.round(255 - p * (255 - 12));
      } else {
        // Pure white -> crisp deep oceanic teal (#0f766e)
        r = Math.round(255 - p * (255 - 15));
        g = Math.round(255 - p * (255 - 118));
        b = Math.round(255 - p * (255 - 110));
      }
      const k = i * 4;
      d[k] = r; d[k + 1] = g; d[k + 2] = b; d[k + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);

    // Subtle hairline crosshair on hovered row
    if (hoverRow >= 0 && hoverRow < size) {
      ctx.fillStyle = "rgba(17, 24, 39, 0.22)";
      ctx.fillRect(0, hoverRow, size, 1);
    }
  }

  function initTiles() {
    const T = DATA.tiles;
    const size = T.size;
    const subIdx = T.sub_indices;
    const texts = DATA.points_meta.texts;
    const domIds = DATA.points_meta.dom_ids;
    const topicLabels = DATA.meta.topic_labels;

    const stageEl = document.getElementById("tilesStage");
    const scaleWrap = document.getElementById("tileScaleWrap");
    const scaleSlider = document.getElementById("tileScaleSlider");
    const scaleVal = document.getElementById("tileScaleVal");
    const hoverOut = document.getElementById("tileHoverReadout");
    const capEl = document.getElementById("tileCap");
    const pills = Array.from(document.querySelectorAll("#tileBar .anim-step"));

    const u8Collapsed = decodeU8(T.collapsed.b64);
    const u8Balanced = decodeU8(T.balanced.b64);
    const u8Flat = decodeU8(T.flat.b64);
    const u8CCRef = decodeU8(T.cc_ref_b64);
    const u8ScaleFixed = T.scale_sweep.map((s) => decodeU8(s.fixed_b64));

    let mode = "three";
    let scaleIdx = 6;

    function attachTileHover(canvas, u8, palette, top4, regimeLabel) {
      canvas.addEventListener("mousemove", (e) => {
        const rect = canvas.getBoundingClientRect();
        const row = Math.max(0, Math.min(size - 1, Math.floor(((e.clientY - rect.top) / rect.height) * size)));
        renderSimilarityTile(canvas, u8, size, palette, row);
        const origIdx = subIdx[row];
        const tName = topicLabels[domIds[origIdx]];
        const nbrs = top4[row].slice(0, 3).map((rIdx) => {
          const ni = subIdx[rIdx];
          const nd = domIds[ni];
          return `<span style="color:${TOPIC_COLORS[nd]};font-weight:600">${topicLabels[nd]}</span>`;
        }).join(", ");
        hoverOut.innerHTML = `<strong>${regimeLabel}</strong> &middot; <span style="color:${TOPIC_COLORS[domIds[origIdx]]};font-weight:600">${tName}:</span> “${texts[origIdx].slice(0, 78)}…” &rarr; nearest neighbors: ${nbrs}`;
      });
      canvas.addEventListener("mouseleave", () => {
        renderSimilarityTile(canvas, u8, size, palette, -1);
      });
    }

    function renderView() {
      if (mode === "three") {
        scaleWrap.style.display = "none";
        stageEl.innerHTML = `<div class="tiles-row-3">
          <div class="tile-col">
            <div class="tile-head bad">Too much pull</div>
            <div class="tile-sub">${T.collapsed.pr} dirs &middot; smeared</div>
            <div class="tile-canvas-wrap"><canvas id="tileCol"></canvas></div>
          </div>
          <div class="tile-col">
            <div class="tile-head good">Balanced (Coherence Capital)</div>
            <div class="tile-sub">${T.balanced.pr} dirs &middot; 10 clean tiles</div>
            <div class="tile-canvas-wrap"><canvas id="tileBal"></canvas></div>
          </div>
          <div class="tile-col">
            <div class="tile-head">Forced flat</div>
            <div class="tile-sub">${T.flat.pr} dirs &middot; washed out</div>
            <div class="tile-canvas-wrap"><canvas id="tileFlat"></canvas></div>
          </div>
        </div>`;

        const cCol = document.getElementById("tileCol");
        const cBal = document.getElementById("tileBal");
        const cFlat = document.getElementById("tileFlat");
        renderSimilarityTile(cCol, u8Collapsed, size, "danger", -1);
        renderSimilarityTile(cBal, u8Balanced, size, "teal", -1);
        renderSimilarityTile(cFlat, u8Flat, size, "teal", -1);
        attachTileHover(cCol, u8Collapsed, "danger", T.collapsed.top4, "Too much pull");
        attachTileHover(cBal, u8Balanced, "teal", T.balanced.top4, "Coherence Capital");
        attachTileHover(cFlat, u8Flat, "teal", T.flat.top4, "Forced flat");

        capEl.innerHTML = `<strong>Three regimes.</strong> Similarity among 100 real sentences, sorted by topic. Too much pull: one smeared block (${T.collapsed.pr} effective directions). Coherence Capital: ten clean topic tiles (${T.balanced.pr}). Every direction forced equal: the tiles fade into static.`;
      } else {
        scaleWrap.style.display = "flex";
        const s = T.scale_sweep[scaleIdx];
        scaleVal.textContent = s.label;
        const collapsed = s.fixed_pr < 20;
        stageEl.innerHTML = `<div class="tiles-row-2">
          <div class="tile-col">
            <div class="tile-head good">Self-tuning (Coherence Capital)</div>
            <div class="tile-sub">${s.cc_pr} directions &middot; drift ${s.cc_drift.toExponential(1)}</div>
            <div class="tile-canvas-wrap"><canvas id="tileScaleCC"></canvas></div>
          </div>
          <div class="tile-col">
            <div class="tile-head ${collapsed ? "bad" : ""}">Hand-set strength</div>
            <div class="tile-sub">${s.fixed_pr} directions${collapsed ? " &middot; collapsed" : ""}</div>
            <div class="tile-canvas-wrap"><canvas id="tileScaleFix"></canvas></div>
          </div>
        </div>`;

        const cCC = document.getElementById("tileScaleCC");
        const cFix = document.getElementById("tileScaleFix");
        renderSimilarityTile(cCC, u8CCRef, size, "teal", -1);
        renderSimilarityTile(cFix, u8ScaleFixed[scaleIdx], size, collapsed ? "danger" : "teal", -1);
        attachTileHover(cCC, u8CCRef, "teal", T.cc_ref_top4, "Coherence Capital");
        attachTileHover(cFix, u8ScaleFixed[scaleIdx], collapsed ? "danger" : "teal", s.fixed_top4, `Hand-set (${s.label})`);

        capEl.innerHTML = `<strong>Scale test (${s.label}).</strong> Drag the slider. Coherence Capital (left) doesn’t move, to machine precision (${s.cc_pr} directions). The hand-set push (right) ${collapsed ? "melts into one smeared block" : "begins to degrade"} (${s.fixed_pr} directions).`;
      }
    }

    pills.forEach((b) => b.addEventListener("click", () => {
      mode = b.dataset.tmode;
      pills.forEach((p) => p.classList.toggle("active", p === b));
      renderView();
    }));

    scaleSlider.addEventListener("input", () => {
      scaleIdx = parseInt(scaleSlider.value, 10);
      renderView();
    });

    renderView();
  }

  // =========================================================================
  // FIGURE 3: DROP ONE IDEA IN VS REDRAW THE WHOLE MAP (SHATTER)
  // =========================================================================
  function initLiveEngine() {
    const eng = DATA.live_engine;
    const domIds = DATA.points_meta.dom_ids;
    const texts = DATA.points_meta.texts;
    const topicLabels = DATA.meta.topic_labels;
    const anchorsS2 = DATA.frozen_key.live_anchors_s2;
    const eighS2 = DATA.frozen_key.eigh_shattered_s2;
    const ringsS2 = DATA.frozen_key.openai_rings_s2;

    const canvas = document.getElementById("liveCanvas");
    const input = document.getElementById("liveInput");
    const goBtn = document.getElementById("liveGoBtn");
    const sampleLinks = document.getElementById("sampleLinks");
    const readout = document.getElementById("liveReadout");
    const nbrList = document.getElementById("liveNeighbors");
    const pills = Array.from(document.querySelectorAll("#liveBar .anim-step"));

    const cam = { rotY: 0.45, rotX: 0.24, autoSpin: true, dragTarget: "cam" };
    attachOrbitDrag(canvas, cam);

    let redrawMode = false;
    let redrawAnim = 0.0; // 0 = locked in rings, 1 = streaked out into shattered rebuilt positions!
    let activeTrail = []; // ONLY genuine physical descent positions on S^2 (no invented center!)
    let pullAnchorIds = []; // real anchor sentences sharing words with user query!
    let animProgress = 1.0;
    let activeNeighbors = [];
    let highlightSet = null;

    function projectZToUnitS2(z) {
      const D = eng.dim;
      const chartVec = new Float64Array(D);
      let normSq = 0;
      for (let j = 0; j < D; j++) {
        let s = 0;
        for (let i = 0; i < D; i++) s += (z[i] - eng.z_mu[i]) * eng.M_z_to_chart[i][j];
        chartVec[j] = s;
        normSq += s * s;
      }
      const invN = 1.0 / Math.max(Math.sqrt(normSq), 1e-12);
      const out = [0, 0, 0];
      for (let c = 0; c < 3; c++) {
        let s = 0;
        for (let j = 0; j < D; j++) s += (chartVec[j] * invN) * eng.U3_chart[j][c];
        out[c] = s - eng.live_center3[c];
      }
      const n3 = Math.hypot(out[0], out[1], out[2]) || 1;
      return [out[0] / n3, out[1] / n3, out[2] / n3];
    }

    function settleSentenceLive(sentence) {
      const t0 = performance.now();
      const D = eng.dim;
      const N = eng.Z_anchors.length;

      // 1. Real sparse word-overlap TF-IDF coupling to 400 fixed sentences
      const toks = (sentence.toLowerCase().match(/[a-z]{3,}/g) || []);
      const counts = Object.create(null);
      for (const w of toks) {
        if (eng.idf[w] !== undefined) counts[w] = (counts[w] || 0) + 1;
      }
      const qWeights = Object.create(null);
      let qNormSq = 0;
      for (const w in counts) {
        const val = Math.log1p(counts[w]) * eng.idf[w];
        qWeights[w] = val;
        qNormSq += val * val;
      }

      const wCoupling = new Float64Array(N);
      let matchedWords = 0;
      if (qNormSq > 0) {
        const invQ = 1.0 / Math.sqrt(qNormSq);
        for (const w in qWeights) {
          const qw = qWeights[w] * invQ;
          const postings = eng.inv_index[w];
          if (!postings) continue;
          matchedWords++;
          for (let k = 0; k < postings.length; k++) {
            wCoupling[postings[k][0]] += qw * postings[k][1];
          }
        }
      }

      // Collect the strongest real word-sharing anchors to draw genuine glowing pull threads!
      const pulled = [];
      let degQ = 0;
      for (let i = 0; i < N; i++) {
        degQ += wCoupling[i];
        if (wCoupling[i] > 0) pulled.push({ i, w: wCoupling[i] });
      }
      pulled.sort((a, b) => b.w - a.w);
      pullAnchorIds = pulled.slice(0, 14).map((x) => x.i);

      if (degQ <= 1e-12) {
        for (let i = 0; i < N; i++) wCoupling[i] = 1e-3;
        degQ = N * 1e-3;
      }
      const invSqrtQ = 1.0 / Math.sqrt(degQ);

      // 2. Exact dimensionless pull_u = (k_cross / pull_scale) @ Z_anchors
      const invPullScale = 1.0 / eng.pull_scale;
      const pullU = new Float64Array(D);
      for (let i = 0; i < N; i++) {
        const kc = wCoupling[i] * invSqrtQ * eng.inv_sqrt_deg[i];
        if (kc === 0) continue;
        const scaled = kc * invPullScale;
        const zi = eng.Z_anchors[i];
        for (let d = 0; d < D; d++) pullU[d] += scaled * zi[d];
      }

      // 3. Exact insert_online_coherence_capital: initialize at normalized pull_u & trace ONLY true Armijo steps!
      const z = new Float64Array(D);
      let pNormSq = 0;
      for (let d = 0; d < D; d++) pNormSq += pullU[d] * pullU[d];
      const invP = 1.0 / Math.max(Math.sqrt(pNormSq), 1e-12);
      for (let d = 0; d < D; d++) z[d] = pullU[d] * invP;

      const trail = [projectZToUnitS2(z)];

      const C = eng.C_cov;
      const coefU = eng.coef_u;
      const zc = new Float64Array(D);
      for (let d = 0; d < D; d++) {
        let s = 0;
        const Cd = C[d];
        for (let j = 0; j < D; j++) s += Cd[j] * z[j];
        zc[d] = s;
      }

      let eta = 0.5;
      const c1 = 1e-4;
      const gU = new Float64Array(D);
      const gTan = new Float64Array(D);
      const zCand = new Float64Array(D);
      const dZ = new Float64Array(D);
      const dZC = new Float64Array(D);

      for (let st = 0; st < 40; st++) {
        let dotZG = 0;
        for (let d = 0; d < D; d++) {
          gU[d] = pullU[d] - coefU * zc[d];
          dotZG += z[d] * gU[d];
        }
        let gNormSq = 0;
        for (let d = 0; d < D; d++) {
          gTan[d] = gU[d] - dotZG * z[d];
          gNormSq += gTan[d] * gTan[d];
        }
        const gNorm = Math.sqrt(gNormSq);
        if (gNorm <= 1e-10) break;

        const invG = 1.0 / gNorm;
        let etaTry = st > 0 ? Math.min(eta * 1.25, 2.0) : eta;
        let accepted = false;
        let dispSq = 0;

        for (let bt = 0; bt < 20; bt++) {
          let cN2 = 0;
          for (let d = 0; d < D; d++) {
            const v = z[d] + etaTry * gTan[d] * invG;
            zCand[d] = v;
            cN2 += v * v;
          }
          const invC = 1.0 / Math.max(Math.sqrt(cN2), 1e-12);
          let term1 = 0;
          dispSq = 0;
          for (let d = 0; d < D; d++) {
            zCand[d] *= invC;
            const dv = zCand[d] - z[d];
            dZ[d] = dv;
            term1 += gU[d] * dv;
            dispSq += dv * dv;
          }
          let term2 = 0;
          for (let d = 0; d < D; d++) {
            let s = 0;
            const Cd = C[d];
            for (let j = 0; j < D; j++) s += Cd[j] * dZ[j];
            dZC[d] = s;
            term2 += dZ[d] * s;
          }
          const dE = -term1 + 0.5 * coefU * term2;
          if (dE <= 0.0 && (dE <= -c1 * etaTry * gNorm || bt === 19)) {
            for (let d = 0; d < D; d++) {
              z[d] = zCand[d];
              zc[d] += dZC[d];
            }
            eta = etaTry;
            accepted = true;
            break;
          }
          etaTry *= 0.5;
          if (etaTry < 1e-12) break;
        }
        if (accepted) trail.push(projectZToUnitS2(z));
        if (!accepted || Math.sqrt(dispSq) < 1e-6) break;
      }

      const elapsedMs = performance.now() - t0;

      // Rotate camera gently toward the settled star so it is always front-and-center on the globe!
      const final3 = trail[trail.length - 1];
      cam.rotY = Math.atan2(final3[0], final3[2]);
      cam.rotX = Math.max(-0.85, Math.min(0.85, Math.asin(Math.max(-0.95, Math.min(0.95, final3[1])))));

      const sims = new Array(N);
      for (let i = 0; i < N; i++) {
        let dot = 0;
        const zi = eng.Z_anchors[i];
        for (let d = 0; d < D; d++) dot += z[d] * zi[d];
        sims[i] = { i, dot };
      }
      sims.sort((a, b) => b.dot - a.dot);
      const top3 = sims.slice(0, 3);
      const topLabel = topicLabels[domIds[top3[0].i]];

      activeTrail = trail;
      animProgress = 0.0;
      activeNeighbors = top3.map((x) => x.i);
      highlightSet = new Set(activeNeighbors);
      redrawMode = false;
      redrawAnim = 0.0;
      pills.forEach((p) => p.classList.toggle("active", p.dataset.live === "frozen"));

      readout.classList.remove("broken");
      readout.innerHTML = matchedWords > 0
        ? `Settled in <strong>${elapsedMs.toFixed(2)} ms</strong> &middot; <strong>400 anchors held fixed</strong> &middot; ${pullAnchorIds.length} word-sharing pulls &middot; Pocket: <strong>${topLabel}</strong>`
        : `Low vocabulary overlap with the 400 fixed sentences &middot; Settled in <strong>${elapsedMs.toFixed(2)} ms</strong>`;

      nbrList.innerHTML = top3.map((item) => {
        const dIdx = domIds[item.i];
        const col = TOPIC_COLORS[dIdx % TOPIC_COLORS.length];
        return `<li><span class="nbr-topic" style="color:${col}">${topicLabels[dIdx]}</span>${texts[item.i]}</li>`;
      }).join("");
    }

    sampleLinks.innerHTML = `<span>Try:</span>` + eng.sample_prompts.map((s, idx) =>
      `<button type="button" class="sample-link" data-idx="${idx}">${s.label}</button>`
    ).join("");
    sampleLinks.querySelectorAll(".sample-link").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = eng.sample_prompts[parseInt(btn.dataset.idx, 10)];
        input.value = s.text;
        settleSentenceLive(s.text);
      });
    });

    goBtn.addEventListener("click", () => {
      const txt = input.value.trim();
      if (txt) settleSentenceLive(txt);
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const txt = input.value.trim();
        if (txt) settleSentenceLive(txt);
      }
    });

    pills.forEach((btn) => {
      btn.addEventListener("click", () => {
        redrawMode = btn.dataset.live === "redraw";
        pills.forEach((p) => p.classList.toggle("active", p === btn));
        if (redrawMode) {
          redrawAnim = 0.0;
          readout.classList.add("broken");
          readout.innerHTML = `Benchmark replay (2.6 s to redraw vs. 0.171 ms per sentence) &middot; <strong>Every dot leaves its ring</strong> &middot; Matches fall <strong>98.2% &rarr; 6.7%</strong>`;
        } else {
          settleSentenceLive(input.value.trim() || eng.sample_prompts[0].text);
        }
      });
    });

    input.value = eng.sample_prompts[0].text;
    settleSentenceLive(eng.sample_prompts[0].text);

    let last = performance.now();
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (cam.autoSpin) cam.rotY += dt * 0.12;
      if (!redrawMode && animProgress < 1.0) animProgress = Math.min(1.0, animProgress + dt * 1.1);
      if (redrawMode && redrawAnim < 1.0) redrawAnim = Math.min(1.0, redrawAnim + dt * 0.9);

      const { ctx, w, h } = setupCanvas(canvas);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5, cy = h * 0.5;
      const R = Math.min(w, h) * 0.43;
      drawCrispGlobe(ctx, cam.rotY, cam.rotX, cx, cy, R);

      const N = anchorsS2.length;

      if (redrawMode) {
        // ACT 2: Every dot streaks smoothly out of its locked ring into the rebuilt flipped position!
        const eased = 1 - Math.pow(1 - redrawAnim, 2.2);
        // Locked target rings stay behind (empty!)
        ctx.save();
        for (let i = 0; i < N; i += 2) {
          const g = projectUnitSphere(ringsS2[i], cam.rotY, cam.rotX, cx, cy, R);
          if (g.z < 0) continue;
          ctx.strokeStyle = "rgba(15, 23, 42, 0.22)";
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.arc(g.x, g.y, 4.6 * g.s, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Streaking coral trails + flying dots!
        for (let i = 0; i < N; i++) {
          const a = anchorsS2[i], b = eighS2[i];
          let vx = a[0] + (b[0] - a[0]) * eased;
          let vy = a[1] + (b[1] - a[1]) * eased;
          let vz = a[2] + (b[2] - a[2]) * eased;
          const vn = Math.hypot(vx, vy, vz) || 1;
          const p0 = projectUnitSphere(a, cam.rotY, cam.rotX, cx, cy, R);
          const p1 = projectUnitSphere([vx / vn, vy / vn, vz / vn], cam.rotY, cam.rotX, cx, cy, R);
          if (i % 3 === 0 && (p0.z > -0.1 || p1.z > -0.1)) {
            ctx.strokeStyle = `rgba(194, 65, 12, ${(0.24 * eased).toFixed(3)})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
          }
          const isFront = p1.z >= 0;
          ctx.globalAlpha = isFront ? 0.85 : 0.16;
          ctx.fillStyle = TOPIC_COLORS[domIds[i] % TOPIC_COLORS.length];
          ctx.beginPath();
          ctx.arc(p1.x, p1.y, 3.2 * p1.s, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else {
        // ACT 1: 400 fixed anchors stay completely motionless; word-sharing pull threads light up to the star!
        const items = new Array(N);
        for (let i = 0; i < N; i++) {
          const pr = projectUnitSphere(anchorsS2[i], cam.rotY, cam.rotX, cx, cy, R);
          items[i] = { x: pr.x, y: pr.y, z: pr.z, s: pr.s, d: domIds[i], i };
        }
        const sorted = items.slice().sort((a, b) => a.z - b.z);
        for (let k = 0; k < sorted.length; k++) {
          const it = sorted[k];
          const isHi = highlightSet && highlightSet.has(it.i);
          const isFront = it.z >= 0;
          ctx.globalAlpha = isHi ? 1.0 : (isFront ? 0.34 : 0.09);
          ctx.fillStyle = TOPIC_COLORS[it.d % TOPIC_COLORS.length];
          ctx.beginPath();
          ctx.arc(it.x, it.y, (isHi ? 5.4 : 3.0) * it.s, 0, Math.PI * 2);
          ctx.fill();
          if (isHi) {
            ctx.strokeStyle = "#111827";
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }
        }
        ctx.globalAlpha = 1.0;

        if (activeTrail.length > 0) {
          const endIdx = Math.max(0, Math.min(activeTrail.length - 1, Math.round(animProgress * (activeTrail.length - 1))));
          const headPos = projectUnitSphere(activeTrail[endIdx], cam.rotY, cam.rotX, cx, cy, R);

          ctx.save();
          // Real glowing pull threads from the sentences sharing words with your query!
          for (let k = 0; k < pullAnchorIds.length; k++) {
            const aid = pullAnchorIds[k];
            const ap = items[aid];
            const strength = 1 - k / Math.max(pullAnchorIds.length, 1);
            ctx.strokeStyle = `rgba(217, 119, 6, ${(0.14 + 0.38 * strength).toFixed(3)})`;
            ctx.lineWidth = 0.8 + 1.0 * strength;
            ctx.beginPath();
            ctx.moveTo(ap.x, ap.y);
            ctx.lineTo(headPos.x, headPos.y);
            ctx.stroke();
          }

          // True physical descent path on the sphere surface (no fake center path!)
          if (endIdx > 0) {
            for (let t = 1; t <= endIdx; t++) {
              const pa = projectUnitSphere(activeTrail[t - 1], cam.rotY, cam.rotX, cx, cy, R);
              const pb = projectUnitSphere(activeTrail[t], cam.rotY, cam.rotX, cx, cy, R);
              ctx.strokeStyle = "rgba(217, 119, 6, 0.9)";
              ctx.lineWidth = 2.6;
              ctx.lineCap = "round";
              ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
            }
          }

          // Glowing gold star at exact real position
          const grad = ctx.createRadialGradient(headPos.x, headPos.y, 1, headPos.x, headPos.y, 20);
          grad.addColorStop(0, "rgba(245, 158, 11, 0.95)");
          grad.addColorStop(0.45, "rgba(217, 119, 6, 0.36)");
          grad.addColorStop(1, "rgba(217, 119, 6, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath(); ctx.arc(headPos.x, headPos.y, 20, 0, Math.PI * 2); ctx.fill();

          ctx.fillStyle = "#d97706";
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.arc(headPos.x, headPos.y, 6.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.restore();
        }
      }

      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // =========================================================================
  // FIGURE 4: SCHEMATIC + POOLED CLASS BOUNDARY + BLANK GLOBE PINS
  // =========================================================================
  function initFig4() {
    const svgHost = document.getElementById("fig4Svg");
    const capEl = document.getElementById("fig4Cap");
    const pinRow = document.getElementById("pinRow");
    const playBtn = document.getElementById("fig4PlayBtn");
    const pills = Array.from(document.querySelectorAll("#fig4Bar .anim-step"));
    const pinBtns = Array.from(document.querySelectorAll("#pinRow .pin-btn"));
    const models = DATA.steering.models;
    const pooled = DATA.steering.pooled;
    const anchors = DATA.steering.anchors;

    let chart = "steering";
    let activePinIdx = 1; // 16 pins
    let timer = null;

    function renderSteeringSVG() {
      const W = 720, H = 370;
      const left = 138, right = 656;
      const maxVal = 35;
      const xOf = (v) => left + (v / maxVal) * (right - left);

      let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Schematic of pure-physics donor swap into five frozen LLMs with measured steering accuracy">`;

      // --- TOP SCHEMATIC: [Small physics globe] -> [Rotate R] -> [Layer stack entering ~1/4 up] ---
      // Small physics globe (cx=102, cy=50, r=30)
      svg += `<circle cx="102" cy="50" r="30" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.2"/>`;
      svg += `<ellipse cx="102" cy="50" rx="30" ry="10" fill="none" stroke="#e2e8f0" stroke-width="1"/>`;
      const sDots = [[90,42,"#0284c7"],[111,38,"#059669"],[117,55,"#d97706"],[93,61,"#7c3aed"],[105,50,"#0f766e"]];
      for (const [dx, dy, c] of sDots) svg += `<circle cx="${dx}" cy="${dy}" r="3.4" fill="${c}"/>`;
      svg += `<text x="102" y="96" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="600" fill="#0f766e">Physics map (no neural net)</text>`;

      // Arrow + Rotate glyph
      svg += `<line x1="142" y1="50" x2="310" y2="50" stroke="#94a3b8" stroke-width="1.4"/>`;
      svg += `<polygon points="310,46 318,50 310,54" fill="#94a3b8"/>`;
      svg += `<circle cx="232" cy="50" r="15" fill="#ffffff" stroke="#0f766e" stroke-width="1.4"/>`;
      svg += `<text x="232" y="54" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="13" font-weight="600" fill="#0f766e">R</text>`;
      svg += `<text x="232" y="96" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" fill="#6b7280">One rigid rotation</text>`;

      // Frozen LLM stack of horizontal layer lines (x=332..474), entry ~1/4 up!
      const lx1 = 332, lx2 = 474;
      for (let i = 0; i < 8; i++) {
        const ly = 78 - i * 8;
        const isEntry = i === 2;
        svg += `<line x1="${lx1}" y1="${ly}" x2="${lx2}" y2="${ly}" stroke="${isEntry ? "#0f766e" : "#cbd5e1"}" stroke-width="${isEntry ? 2.8 : 1.4}" stroke-linecap="round"/>`;
      }
      svg += `<circle cx="${lx1}" cy="${78 - 16}" r="4" fill="#0f766e"/>`;
      svg += `<text x="403" y="96" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="600" fill="#1b1f23">Frozen LLM, &frac14; of the way up</text>`;

      // Output arrow -> Answer
      svg += `<line x1="486" y1="50" x2="546" y2="50" stroke="#94a3b8" stroke-width="1.4"/>`;
      svg += `<polygon points="546,46 554,50 546,54" fill="#94a3b8"/>`;
      svg += `<text x="564" y="46" font-family="Inter, sans-serif" font-size="12.5" font-weight="600" fill="#0f766e">Steered answer</text>`;
      svg += `<text x="564" y="63" font-family="IBM Plex Mono, monospace" font-size="11.5" fill="#6b7280">24.6% vs. 2.9% control</text>`;

      // Subtle hairline divider between schematic and measured results
      svg += `<line x1="20" y1="114" x2="${W - 20}" y2="114" stroke="#f1f5f9" stroke-width="1.2"/>`;

      // --- MEASURED DUMBBELL ROWS + POOLED CLASS-AVERAGE ROW ---
      const top = 148, rowH = 32;
      // Legend (generous collision-free spacing across left=138..656)
      svg += `<circle cx="${left + 6}" cy="130" r="4.5" fill="#0f766e"/>
              <text x="${left + 16}" y="134" font-family="Inter, sans-serif" font-size="11.5" fill="#1b1f23">Physics map (no neural net)</text>
              <polygon points="${left + 188},125 ${left + 193},130 ${left + 188},135 ${left + 183},130" fill="#ffffff" stroke="#1b1f23" stroke-width="1.5"/>
              <text x="${left + 200}" y="134" font-family="Inter, sans-serif" font-size="11.5" fill="#374151">Answer-class average (24.8%)</text>
              <circle cx="${left + 382}" cy="130" r="4.2" fill="#e5e7eb" stroke="#6b7280" stroke-width="1.2"/>
              <text x="${left + 392}" y="134" font-family="Inter, sans-serif" font-size="11.5" fill="#6b7280">Same-subject control</text>`;

      for (const tick of [0, 10, 20, 30]) {
        const x = xOf(tick);
        svg += `<line x1="${x}" y1="${top - 4}" x2="${x}" y2="${top + 6 * rowH + 4}" stroke="#f3f4f6" stroke-width="1"/>`;
        svg += `<text x="${x}" y="${top + 6 * rowH + 18}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#9ca3af">${tick}%</text>`;
      }

      // Pooled row FIRST with all 3 marks (putting the answer-class scope visually right inside the chart!)
      {
        const y = top + 12;
        const xC = xOf(pooled.control), xP = xOf(pooled.physics), xA = xOf(pooled.class_avg);
        svg += `<text x="${left - 14}" y="${y + 4}" text-anchor="end" font-family="Inter, sans-serif" font-size="13" font-weight="700" fill="#1b1f23">All 5 pooled</text>`;
        svg += `<line x1="${xC}" y1="${y}" x2="${xP}" y2="${y}" stroke="#0f766e" stroke-width="3" stroke-opacity="0.4"/>`;
        svg += `<circle cx="${xC}" cy="${y}" r="4.5" fill="#e5e7eb" stroke="#6b7280" stroke-width="1.2"/>`;
        svg += `<circle cx="${xP}" cy="${y}" r="5.8" fill="#0f766e"/>`;
        // Hollow diamond right beside at 24.8%
        svg += `<polygon points="${xA},${y - 5.5} ${xA + 5.5},${y} ${xA},${y + 5.5} ${xA - 5.5},${y}" fill="#ffffff" stroke="#1b1f23" stroke-width="1.6"/>`;
        svg += `<text x="${xA + 12}" y="${y + 4}" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="600" fill="#0f766e">24.6% (class average 24.8%)</text>`;
      }

      models.forEach((m, i) => {
        const y = top + (i + 1) * rowH + 16;
        const xNull = xOf(m.null), xPri = xOf(m.primary);
        svg += `<text x="${left - 14}" y="${y + 4}" text-anchor="end" font-family="Inter, sans-serif" font-size="13" fill="#374151">${m.name}</text>`;
        svg += `<line x1="${xNull}" y1="${y}" x2="${xPri}" y2="${y}" stroke="#0f766e" stroke-width="2.2" stroke-opacity="0.32"/>`;
        svg += `<circle cx="${xNull}" cy="${y}" r="4.2" fill="#e5e7eb" stroke="#6b7280" stroke-width="1.1"/>`;
        svg += `<circle cx="${xPri}" cy="${y}" r="5.0" fill="#0f766e"/>`;
        svg += `<text x="${xPri + 10}" y="${y + 4}" font-family="IBM Plex Mono, monospace" font-size="11.5" fill="#0f766e">${m.primary.toFixed(1)}%</text>`;
      });

      svg += `</svg>`;
      svgHost.innerHTML = svg;
      capEl.innerHTML = `<strong>Steer five live models.</strong> Blindfolded physics coordinates flip answers in all five models far more often than a same-subject control (24.6% vs. 2.9%), and about as often as their answer-class average (24.8%): the right kind of answer, not yet the specific one.`;
    }

    function renderAnchorsSVG() {
      const W = 720, H = 285;
      const cur = anchors[activePinIdx];
      const locked = cur.n > 0;

      let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Blank globe schematic showing how 16 labelled example pairs lock domain labels across five LLMs">`;

      // --- LEFT: SCHEMATIC BLANK GLOBE WITH 10 PATCHES & PINS ---
      const gcx = 135, gcy = 132, gR = 88;
      svg += `<circle cx="${gcx}" cy="${gcy}" r="${gR}" fill="#f8fafc" stroke="${locked ? "#0f766e" : "#c2410c"}" stroke-width="1.5" stroke-opacity="0.45"/>`;
      svg += `<ellipse cx="${gcx}" cy="${gcy}" rx="${gR}" ry="28" fill="none" stroke="#e2e8f0" stroke-width="1"/>`;
      svg += `<ellipse cx="${gcx}" cy="${gcy}" rx="34" ry="${gR}" fill="none" stroke="#e2e8f0" stroke-width="1"/>`;

      const patches = [
        [-44, -46, "Astro"], [14, -56, "Bio"], [54, -22, "Neuro"], [-58, -4, "Quant"], [0, -10, "Thermo"],
        [52, 24, "Optics"], [-46, 42, "Crypto"], [10, 48, "Comp"], [-16, 18, "NLP"], [32, -4, "Num"],
      ];
      patches.forEach(([dx, dy, short], i) => {
        const px = gcx + dx, py = gcy + dy;
        svg += `<circle cx="${px}" cy="${py}" r="12" fill="${TOPIC_COLORS[i]}" fill-opacity="${locked ? 0.18 : 0.12}" stroke="${TOPIC_COLORS[i]}" stroke-width="1.1" stroke-opacity="${locked ? 0.75 : 0.35}"/>`;
        if (!locked) {
          svg += `<text x="${px}" y="${py + 4}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#c2410c">?</text>`;
        } else {
          svg += `<text x="${px}" y="${py + 3.5}" text-anchor="middle" font-family="Inter, sans-serif" font-size="9.2" font-weight="600" fill="#1b1f23">${short}</text>`;
          // Pin head on locked patches!
          if (cur.n >= 128 || i % 2 === 0) {
            svg += `<circle cx="${px + 8}" cy="${py - 8}" r="3" fill="#0f766e" stroke="#ffffff" stroke-width="1"/>`;
          }
        }
      });
      svg += `<text x="${gcx}" y="244" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.5" font-weight="600" fill="${locked ? "#0f766e" : "#c2410c"}">${locked ? `${cur.n} pins lock the patches` : "0 pins: patches unlabelled"}</text>`;
      svg += `<text x="${gcx}" y="262" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11.5" fill="#6b7280">${cur.lift >= 0 ? "+" : ""}${cur.lift.toFixed(1)} points net lift</text>`;

      // --- RIGHT: CLEAN THRESHOLD CURVE (ZERO OVERLAPPING LABELS!) ---
      const left = 296, right = 682, top = 36, bottom = 222;
      const xs = anchors.map((_, i) => left + (i / (anchors.length - 1)) * (right - left));
      const yOf = (v) => bottom - ((v + 2) / 24) * (bottom - top);
      const yZero = yOf(0);

      svg += `<line x1="${left}" y1="${yZero}" x2="${right}" y2="${yZero}" stroke="#e5e7eb" stroke-width="1.2" stroke-dasharray="4 4"/>`;
      svg += `<text x="${left - 10}" y="${yZero + 4}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="#9ca3af">0</text>`;
      for (const tick of [10, 20]) {
        const y = yOf(tick);
        svg += `<line x1="${left}" y1="${y}" x2="${right}" y2="${y}" stroke="#f3f4f6" stroke-width="1"/>`;
        svg += `<text x="${left - 10}" y="${y + 4}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="#9ca3af">+${tick}</text>`;
      }

      const ptsStr = anchors.map((a, i) => `${xs[i].toFixed(1)},${yOf(a.lift).toFixed(1)}`).join(" ");
      svg += `<polyline points="${ptsStr}" fill="none" stroke="#0f766e" stroke-width="2.4"/>`;

      // Clean non-overlapping callout strictly above the +5.4 label (put +5.4 cleanly below dot!)
      const x16 = xs[1], y16 = yOf(anchors[1].lift);
      svg += `<line x1="${x16}" y1="${y16 - 10}" x2="${x16}" y2="${top + 14}" stroke="#0f766e" stroke-width="1" stroke-dasharray="2 3"/>`;
      svg += `<text x="${x16 + 6}" y="${top + 20}" font-family="Inter, sans-serif" font-size="12" font-weight="600" fill="#0f766e">16 pins breaks symmetry (5/5 LLMs)</text>`;

      anchors.forEach((a, i) => {
        const x = xs[i], y = yOf(a.lift);
        const col = a.n === 0 ? "#c2410c" : "#0f766e";
        const isSel = i === activePinIdx;
        if (isSel) {
          svg += `<circle cx="${x}" cy="${y}" r="10.5" fill="${col}" fill-opacity="0.16"/>`;
        }
        svg += `<circle cx="${x}" cy="${y}" r="${isSel ? 6.2 : 4.8}" fill="${col}" stroke="#ffffff" stroke-width="2"/>`;
        const lblY = i === 1 ? y + 20 : y - 12;
        svg += `<text x="${x}" y="${lblY}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="${isSel ? 700 : 500}" fill="${col}">${a.lift >= 0 ? "+" : ""}${a.lift.toFixed(1)}</text>`;
        svg += `<text x="${x}" y="${bottom + 20}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="${isSel ? 700 : 400}" fill="${isSel ? "#1b1f23" : "#6b7280"}">${a.n}</text>`;
      });
      svg += `<text x="${(left + right) / 2}" y="${H - 8}" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" fill="#9ca3af">Labelled example pairs (pins)</text>`;

      svg += `</svg>`;
      svgHost.innerHTML = svg;
      capEl.innerHTML = `<strong>How many labelled pairs?</strong> With none, the map knows the angles between its regions but not which region is which, so steering sits at chance (&minus;0.3 points). Sixteen pairs lock it in (+5.4), rising to +12.9 at 128 and +19.8 at 900.`;
    }

    function setChart(c) {
      chart = c;
      pills.forEach((p) => p.classList.toggle("active", p.dataset.chart === chart));
      pinRow.classList.toggle("visible", chart === "anchors");
      if (chart === "steering") renderSteeringSVG();
      else renderAnchorsSVG();
    }

    pinBtns.forEach((b) => b.addEventListener("click", () => {
      activePinIdx = parseInt(b.dataset.pidx, 10);
      pinBtns.forEach((p) => p.classList.toggle("active", p === b));
      renderAnchorsSVG();
    }));

    pills.forEach((p) => p.addEventListener("click", () => {
      if (timer) { clearInterval(timer); timer = null; playBtn.innerHTML = "&#9654;"; }
      setChart(p.dataset.chart);
    }));

    playBtn.addEventListener("click", () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
        playBtn.innerHTML = "&#9654;";
      } else {
        playBtn.innerHTML = "&#10074;&#10074;";
        setChart(chart === "steering" ? "anchors" : "steering");
        timer = setInterval(() => setChart(chart === "steering" ? "anchors" : "steering"), 4500);
      }
    });

    setChart("steering");
  }

  // =========================================================================
  // FIGURE 5: ZERO-NN SCALING LAWS (1M -> 300M x D = 32 -> 768 -> LIVE STEERING)
  // =========================================================================
  // FIGURE 5: ZERO-NN SCALING LAWS (RECEIPT-DRIVEN, RESPONSIVE, INTERACTIVE)
  // Exported verbatim from results_zero_nn_scaling_laws_300m.json &
  // results_zero_nn_scaling_steering_5llm.json via DATA.scaling
  // =========================================================================
  function initFig5() {
    const svgHost = document.getElementById("fig5Svg");
    const capEl = document.getElementById("fig5Cap");
    const playBtn = document.getElementById("fig5PlayBtn");
    const pills = Array.from(document.querySelectorAll("#fig5Bar .anim-step"));
    if (!svgHost || !capEl || !DATA || !DATA.scaling) return;

    const SC = DATA.scaling;
    const nObsStr = (SC.n_obs || 2185).toLocaleString();
    const VIEWS = SC.models ? ["dim", "tokens", "models", "oracle"] : ["dim", "tokens", "oracle"];
    let curView = "dim";
    let timer = null;

    svgHost.style.position = "relative";
    const chartSlot = document.createElement("div");
    const tipEl = document.createElement("div");
    tipEl.className = "tile-hover-readout";
    tipEl.id = "fig5HoverTip";
    tipEl.style.minHeight = "22px";
    tipEl.style.marginTop = "4px";
    tipEl.style.textAlign = "center";
    tipEl.textContent = "Hover, focus, or tap any marker or bar to inspect exact per-model ranges.";
    svgHost.innerHTML = "";
    svgHost.appendChild(chartSlot);
    svgHost.appendChild(tipEl);

    function wireTips() {
      const nodes = chartSlot.querySelectorAll("[data-tip]");
      const defaultTip = "Hover, focus, or tap any marker or bar to inspect exact per-model ranges.";
      const showTip = (el) => {
        const html = el.getAttribute("data-tip");
        if (!html) return;
        tipEl.innerHTML = html;
        tipEl.classList.add("show");
      };
      const hideTip = () => {
        tipEl.textContent = defaultTip;
        tipEl.classList.remove("show");
      };
      nodes.forEach((el) => {
        el.style.cursor = "pointer";
        el.addEventListener("mouseenter", () => showTip(el));
        el.addEventListener("focus", () => showTip(el));
        el.addEventListener("click", (ev) => { ev.stopPropagation(); showTip(el); });
        el.addEventListener("mouseleave", hideTip);
        el.addEventListener("blur", hideTip);
      });
      chartSlot.addEventListener("click", hideTip);
    }

    function fmtTip(series, axisLbl, pt, isSteering) {
      const rng = (pt.min != null && pt.max != null) ? ` &middot; 5-LLM range ${pt.min.toFixed(1)}&ndash;${pt.max.toFixed(1)}%` : "";
      const ctrl = (pt.null_b != null) ? ` &middot; control ${pt.null_b.toFixed(1)}%` : "";
      const nPart = isSteering ? ` &middot; n=${nObsStr}` : "";
      return `<strong>${series}</strong> (${axisLbl}): <strong>${pt.val.toFixed(1)}%</strong>${rng}${ctrl}${nPart}`;
    }

    function isNarrow() {
      return (svgHost.clientWidth || 720) < 520;
    }

    function renderDimSVG() {
      const narrow = isNarrow();
      const W = narrow ? 400 : 720;
      const H = narrow ? 330 : 320;
      const left = narrow ? 46 : 56;
      const right = narrow ? 386 : 692;
      const padX = 18;
      const top = narrow ? 62 : 44;
      const bottom = narrow ? 270 : 262;
      const fBody = narrow ? 13 : 11.5;
      const fMono = narrow ? 12.5 : 11;

      const dims = [32, 64, 128, 256, 512, 768];
      const lMin = Math.log2(32), lMax = Math.log2(768);
      const xOf = (d) => (left + padX) + ((Math.log2(d) - lMin) / (lMax - lMin)) * ((right - padX) - (left + padX));
      const yOf = (v) => bottom - ((v - 8) / 44) * (bottom - top);

      const s300u = SC.dim.s300u;
      const sCCu = SC.dim.sCCu;
      const s1mu = SC.dim.s1mu;
      const s300r = SC.dim.s300r;

      let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Live five-LLM causal steering scaling across 32 to 768 dimensions at 300M versus 1M tokens">`;

      if (narrow) {
        svg += `<circle cx="${left + 5}" cy="16" r="4" fill="#0f766e"/><text x="${left + 14}" y="20" font-family="Inter, sans-serif" font-size="${fBody}" font-weight="600" fill="#1b1f23">300M English</text>
                <polygon points="${left + 145},11 ${left + 150},16 ${left + 145},21 ${left + 140},16" fill="#ffffff" stroke="#0284c7" stroke-width="2"/><text x="${left + 156}" y="20" font-family="Inter, sans-serif" font-size="${fBody}" fill="#0284c7">Oscillator solver</text>
                <line x1="${left}" y1="38" x2="${left + 16}" y2="38" stroke="#64748b" stroke-width="2" stroke-dasharray="3 3"/><text x="${left + 22}" y="42" font-family="Inter, sans-serif" font-size="${fBody}" fill="#64748b">1M English</text>
                <circle cx="${left + 145}" cy="38" r="4" fill="#d97706"/><text x="${left + 156}" y="42" font-family="Inter, sans-serif" font-size="${fBody}" fill="#b45309">300M Blindfolded</text>`;
      } else {
        svg += `<circle cx="${left + 6}" cy="18" r="4" fill="#0f766e"/><text x="${left + 16}" y="22" font-family="Inter, sans-serif" font-size="11.5" font-weight="600" fill="#1b1f23">300M English</text>
                <polygon points="${left + 128},13 ${left + 133},18 ${left + 128},23 ${left + 123},18" fill="#ffffff" stroke="#0284c7" stroke-width="2"/><text x="${left + 140}" y="22" font-family="Inter, sans-serif" font-size="11.5" fill="#0284c7">Oscillator solver</text>
                <line x1="${left + 266}" y1="18" x2="${left + 284}" y2="18" stroke="#64748b" stroke-width="2" stroke-dasharray="3 3"/><text x="${left + 290}" y="22" font-family="Inter, sans-serif" font-size="11.5" fill="#64748b">1M English</text>
                <circle cx="${left + 390}" cy="18" r="4" fill="#d97706"/><text x="${left + 400}" y="22" font-family="Inter, sans-serif" font-size="11.5" fill="#b45309">300M Blindfolded</text>`;
      }

      for (const tick of [10, 20, 30, 40, 50]) {
        const y = yOf(tick);
        svg += `<line x1="${left}" y1="${y}" x2="${right}" y2="${y}" stroke="#f3f4f6" stroke-width="1"/>`;
        svg += `<text x="${left - 8}" y="${y + 4}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="${fMono}" fill="#9ca3af">${tick}%</text>`;
      }
      for (const d of dims) {
        const x = xOf(d);
        svg += `<line x1="${x}" y1="${top}" x2="${x}" y2="${bottom}" stroke="#f8fafc" stroke-width="1"/>`;
        svg += `<text x="${x}" y="${bottom + 18}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="${fMono}" fill="#6b7280">${d}</text>`;
      }
      svg += `<line x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}" stroke="#e5e7eb" stroke-width="1.2"/>`;
      svg += `<text x="${(left + right) / 2}" y="${H - 10}" text-anchor="middle" font-family="Inter, sans-serif" font-size="${fBody}" fill="#9ca3af">${narrow ? "Dimensions (2,185 swaps/pt)" : "Map width in dimensions (2,185 live swaps per point)"}</text>`;

      const polyTop = s300u.slice(0, 5).map((p) => `${xOf(p.x).toFixed(1)},${yOf(p.val).toFixed(1)}`).join(" ");
      const polyBot = s1mu.slice().reverse().map((p) => `${xOf(p.x).toFixed(1)},${yOf(p.val).toFixed(1)}`).join(" ");
      svg += `<polygon points="${polyTop} ${polyBot}" fill="#0f766e" fill-opacity="0.09"/>`;

      const drawLine = (pts, color, w, dash) => {
        const pStr = pts.map((p) => `${xOf(p.x).toFixed(1)},${yOf(p.val).toFixed(1)}`).join(" ");
        svg += `<polyline points="${pStr}" fill="none" stroke="${color}" stroke-width="${w}" ${dash ? `stroke-dasharray="${dash}"` : ""} stroke-linecap="round" stroke-linejoin="round"/>`;
      };
      drawLine(s1mu, "#64748b", 2.0, "3 3");
      drawLine(s300r, "#d97706", 2.1, "");
      drawLine(s300u, "#0f766e", 2.6, "");

      // Collision-free vertical gap brackets at D=32 (+1.5) and D=512 (+7.8)
      const x512 = xOf(512) + 10;
      const y512Hi = yOf(s300u[4].val), y512Lo = yOf(s1mu[4].val);
      svg += `<line x1="${x512}" y1="${y512Hi.toFixed(1)}" x2="${x512}" y2="${y512Lo.toFixed(1)}" stroke="#0f766e" stroke-width="1.3"/>`;
      svg += `<line x1="${x512 - 3}" y1="${y512Hi.toFixed(1)}" x2="${x512 + 3}" y2="${y512Hi.toFixed(1)}" stroke="#0f766e" stroke-width="1.3"/>`;
      svg += `<line x1="${x512 - 3}" y1="${y512Lo.toFixed(1)}" x2="${x512 + 3}" y2="${y512Lo.toFixed(1)}" stroke="#0f766e" stroke-width="1.3"/>`;
      svg += `<text x="${x512 + 6}" y="${((y512Hi + y512Lo) / 2 + 4).toFixed(1)}" font-family="IBM Plex Mono, monospace" font-size="${fMono}" font-weight="500" fill="#0f766e">+7.8</text>`;

      if (!narrow) {
        const x32 = xOf(32) + 12;
        const y32Hi = yOf(s300u[0].val), y32Lo = yOf(s1mu[0].val);
        svg += `<line x1="${x32}" y1="${y32Hi.toFixed(1)}" x2="${x32}" y2="${y32Lo.toFixed(1)}" stroke="#0f766e" stroke-width="1.2"/>`;
        svg += `<text x="${x32 + 5}" y="${((y32Hi + y32Lo) / 2 + 4).toFixed(1)}" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#0f766e">+1.5</text>`;
      }

      s1mu.forEach((p) => {
        const cx = xOf(p.x).toFixed(1), cy = yOf(p.val).toFixed(1);
        const tip = fmtTip("1M English", `width ${p.x}`, p, true);
        svg += `<circle cx="${cx}" cy="${cy}" r="3.6" fill="#64748b" stroke="#ffffff" stroke-width="1.4"/>`;
        svg += `<circle cx="${cx}" cy="${cy}" r="12" fill="transparent" tabindex="0" data-tip="${tip.replace(/"/g, "&quot;")}"><title>1M English (${p.x}D): ${p.val.toFixed(1)}%</title></circle>`;
      });
      s300r.forEach((p) => {
        const cx = xOf(p.x).toFixed(1), cy = yOf(p.val).toFixed(1);
        const tip = fmtTip("300M Blindfolded", `width ${p.x}`, p, true);
        svg += `<circle cx="${cx}" cy="${cy}" r="3.8" fill="#d97706" stroke="#ffffff" stroke-width="1.4"/>`;
        svg += `<circle cx="${cx}" cy="${cy}" r="12" fill="transparent" tabindex="0" data-tip="${tip.replace(/"/g, "&quot;")}"><title>300M Blindfolded (${p.x}D): ${p.val.toFixed(1)}%</title></circle>`;
        if (p.x === 768) {
          svg += `<text x="${xOf(768) - 6}" y="${yOf(p.val) + 18}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="${fMono}" font-weight="500" fill="#b45309">${narrow ? "28.3%" : "28.3% (levels off)"}</text>`;
        }
      });
      s300u.forEach((p) => {
        const cx = xOf(p.x).toFixed(1), cy = yOf(p.val).toFixed(1);
        const tip = fmtTip("300M English", `width ${p.x}`, p, true);
        svg += `<circle cx="${cx}" cy="${cy}" r="4.5" fill="#0f766e" stroke="#ffffff" stroke-width="1.6"/>`;
        svg += `<circle cx="${cx}" cy="${cy}" r="12" fill="transparent" tabindex="0" data-tip="${tip.replace(/"/g, "&quot;")}"><title>300M English (${p.x}D): ${p.val.toFixed(1)}%</title></circle>`;
        if ((!narrow && (p.x === 32 || p.x === 256 || p.x === 768)) || (narrow && p.x === 768)) {
          svg += `<text x="${xOf(p.x) - (p.x === 768 ? 6 : 0)}" y="${yOf(p.val) - 10}" text-anchor="${p.x === 768 ? "end" : "middle"}" font-family="IBM Plex Mono, monospace" font-size="${fMono}" font-weight="500" fill="#0f766e">${p.val.toFixed(1)}%</text>`;
        }
      });
      sCCu.forEach((p) => {
        const cx = xOf(p.x), cy = yOf(p.val);
        const tip = fmtTip("Oscillator solver", `width ${p.x}`, p, true);
        svg += `<polygon points="${cx.toFixed(1)},${(cy - 5.2).toFixed(1)} ${(cx + 5.2).toFixed(1)},${cy.toFixed(1)} ${cx.toFixed(1)},${(cy + 5.2).toFixed(1)} ${(cx - 5.2).toFixed(1)},${cy.toFixed(1)}" fill="#ffffff" stroke="#0284c7" stroke-width="2"/>`;
        svg += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="12" fill="transparent" tabindex="0" data-tip="${tip.replace(/"/g, "&quot;")}"><title>Oscillator solver (${p.x}D): ${p.val.toFixed(1)}%</title></circle>`;
      });

      svg += `</svg>`;
      chartSlot.innerHTML = svg;
      wireTips();
      capEl.innerHTML = `<strong>Wider map.</strong> Steering across five live models rises from 20.7% at 32 dimensions to <strong>45.8%</strong> at 768. The oscillator solver (hollow diamonds) stays within a fraction of a point of its one-shot twin (43.5% at 512). The gain from more text grows with width (+1.5 points at 32, +7.8 at 512). At 768 dimensions the blindfolded result is <strong>28.3%</strong> and self-swap reaches 57.4%.`;
    }

    function renderTokensSVG() {
      const narrow = isNarrow();
      const W = narrow ? 400 : 720;
      const H = narrow ? 390 : 370;
      const left = narrow ? 46 : 58;
      const right = narrow ? 386 : 692;
      const padX = 18;
      const fBody = narrow ? 12.5 : 11.5;
      const fMono = narrow ? 12 : 11;

      const tLabs = ["1M", "5M", "20M", "50M", "100M", "300M"];
      const tVals = [1, 5, 20, 50, 100, 300];
      const lMin = Math.log10(1), lMax = Math.log10(300);
      const xOf = (t) => (left + padX) + ((Math.log10(t) - lMin) / (lMax - lMin)) * ((right - padX) - (left + padX));

      const top1 = narrow ? 48 : 42, bot1 = narrow ? 168 : 160;
      const top2 = narrow ? 208 : 196, bot2 = narrow ? 334 : 316;
      const y1 = (v) => bot1 - ((v - 60) / 44) * (bot1 - top1);
      const y2 = (v) => bot2 - ((v - 0) / 45) * (bot2 - top2);

      const gpt2 = SC.tokens.gpt2_768;
      const oai = SC.tokens.oai_512;
      const ccU = SC.tokens.ccU_256;
      const ccR = SC.tokens.ccR_256;

      let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Two-panel view of static alignment and live five-LLM steering across 1M to 300M English tokens">`;

      svg += `<text x="${left}" y="16" font-family="Inter, sans-serif" font-size="${fBody}" font-weight="600" fill="#1b1f23">True match in top ten, after one rotation</text>`;
      if (narrow) {
        svg += `<circle cx="${left + 5}" cy="34" r="3.8" fill="#0f766e"/><text x="${left + 13}" y="38" font-family="Inter, sans-serif" font-size="11.5" fill="#0f766e">GPT-2 (768D)</text>
                <circle cx="${left + 125}" cy="34" r="3.8" fill="#0284c7"/><text x="${left + 133}" y="38" font-family="Inter, sans-serif" font-size="11.5" fill="#0284c7">OpenAI (512D)</text>`;
      } else {
        svg += `<circle cx="${right - 255}" cy="13" r="4" fill="#0f766e"/><text x="${right - 245}" y="17" font-family="Inter, sans-serif" font-size="11.5" fill="#0f766e">GPT-2 word table (768D)</text>
                <circle cx="${right - 102}" cy="13" r="4" fill="#0284c7"/><text x="${right - 92}" y="17" font-family="Inter, sans-serif" font-size="11.5" fill="#0284c7">OpenAI (512D)</text>`;
      }

      for (const tk of [60, 80, 100]) {
        const y = y1(tk);
        svg += `<line x1="${left}" y1="${y}" x2="${right}" y2="${y}" stroke="#f3f4f6" stroke-width="1"/>`;
        svg += `<text x="${left - 8}" y="${y + 4}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="${fMono}" fill="#9ca3af">${tk}%</text>`;
      }
      tVals.forEach((t) => {
        svg += `<line x1="${xOf(t)}" y1="${top1}" x2="${xOf(t)}" y2="${bot1}" stroke="#f8fafc" stroke-width="1"/>`;
      });
      svg += `<line x1="${left}" y1="${bot1}" x2="${right}" y2="${bot1}" stroke="#e5e7eb" stroke-width="1.1"/>`;

      const drawPanelSeries = (pts, yFn, col, w, dash, sName, isSt) => {
        const pStr = pts.map((p) => `${xOf(p.x).toFixed(1)},${yFn(p.val).toFixed(1)}`).join(" ");
        svg += `<polyline points="${pStr}" fill="none" stroke="${col}" stroke-width="${w}" ${dash ? `stroke-dasharray="${dash}"` : ""} stroke-linecap="round" stroke-linejoin="round"/>`;
        pts.forEach((p) => {
          const cx = xOf(p.x).toFixed(1), cy = yFn(p.val).toFixed(1);
          const tip = fmtTip(sName, `T=${p.x}M`, p, isSt);
          svg += `<circle cx="${cx}" cy="${cy}" r="4" fill="${col}" stroke="#ffffff" stroke-width="1.5"/>`;
          svg += `<circle cx="${cx}" cy="${cy}" r="12" fill="transparent" tabindex="0" data-tip="${tip.replace(/"/g, "&quot;")}"><title>${sName} ${p.x}M: ${p.val.toFixed(1)}%</title></circle>`;
        });
      };

      drawPanelSeries(oai, y1, "#0284c7", 2.0, "5 3", "OpenAI-3-large (512D)", false);
      drawPanelSeries(gpt2, y1, "#0f766e", 2.5, "", "GPT-2 word table (768D)", false);
      svg += `<text x="${xOf(300) - 6}" y="${y1(99.65) + 18}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="${fMono}" font-weight="500" fill="#0f766e">${narrow ? "99.7% / 100%" : "99.7% GPT-2 · 100% OAI"}</text>`;

      svg += `<text x="${left}" y="${top2 - 14}" font-family="Inter, sans-serif" font-size="${fBody}" font-weight="600" fill="#1b1f23">${narrow ? "Live steering: oscillator solver (256D)" : "Live steering, five models: oscillator solver (256D)"}</text>`;
      if (!narrow) {
        svg += `<circle cx="${right - 238}" cy="${top2 - 17}" r="4" fill="#0f766e"/><text x="${right - 228}" y="${top2 - 13}" font-family="Inter, sans-serif" font-size="11.5" fill="#0f766e">With article text</text>
                <circle cx="${right - 112}" cy="${top2 - 17}" r="4" fill="#d97706"/><text x="${right - 102}" y="${top2 - 13}" font-family="Inter, sans-serif" font-size="11.5" fill="#b45309">Blindfolded</text>`;
      }

      for (const tk of [0, 15, 30, 45]) {
        const y = y2(tk);
        svg += `<line x1="${left}" y1="${y}" x2="${right}" y2="${y}" stroke="#f3f4f6" stroke-width="1"/>`;
        svg += `<text x="${left - 8}" y="${y + 4}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="${fMono}" fill="#9ca3af">${tk}%</text>`;
      }
      tVals.forEach((t, i) => {
        const x = xOf(t);
        svg += `<line x1="${x}" y1="${top2}" x2="${x}" y2="${bot2}" stroke="#f8fafc" stroke-width="1"/>`;
        svg += `<text x="${x}" y="${bot2 + 17}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="${fMono}" fill="#6b7280">${tLabs[i]}</text>`;
      });
      svg += `<line x1="${left}" y1="${bot2}" x2="${right}" y2="${bot2}" stroke="#e5e7eb" stroke-width="1.2"/>`;

      drawPanelSeries(ccU, y2, "#0f766e", 2.4, "", "With article text (oscillator, 256D)", true);
      drawPanelSeries(ccR, y2, "#d97706", 2.2, "", "Blindfolded (oscillator, 256D)", true);

      svg += `<text x="${xOf(300) - 6}" y="${y2(38.63) - 9}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="${fMono}" font-weight="500" fill="#0f766e">${narrow ? "38.6% (+7.9)" : "38.6% (+7.9 pp, p < .001)"}</text>`;
      svg += `<text x="${xOf(300) - 6}" y="${y2(25.03) - 9}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="${fMono}" font-weight="500" fill="#b45309">${narrow ? "25.0% (+10.1)" : "25.0% (+10.1 pp, p < .001)"}</text>`;
      svg += `<line x1="${left}" y1="${y2(1.5)}" x2="${right}" y2="${y2(1.5)}" stroke="#c2410c" stroke-width="1.1" stroke-dasharray="4 4"/>`;
      svg += `<text x="${left + 6}" y="${y2(4.2)}" font-family="Inter, sans-serif" font-size="${narrow ? 11 : 10.5}" fill="#c2410c">Same-subject-area control: 0.6&ndash;2.0%</text>`;

      svg += `<text x="${(left + right) / 2}" y="${H - 10}" text-anchor="middle" font-family="Inter, sans-serif" font-size="${fBody}" fill="#9ca3af">${narrow ? "English tokens read" : "English tokens read (books, web, math + WikiText-103, 2:1)"}</text>`;
      svg += `</svg>`;
      chartSlot.innerHTML = svg;
      wireTips();
      capEl.innerHTML = `<strong>More text.</strong> Top: the true match lands in the top ten for <strong>99.7%</strong> of held-out GPT-2 words and <strong>100%</strong> of OpenAI sentences. Bottom: the oscillator solver’s steering rises 7.9 points with article text and 10.1 blindfolded from 1M to 300M tokens, with one small dip (0.3 points) at 100M.`;
    }

    function renderModelsSVG() {
      const MD = SC.models;
      if (!MD) return;
      const narrow = isNarrow();
      const W = narrow ? 400 : 720;
      const H = narrow ? 440 : 412;
      const left = narrow ? 44 : 58;
      const right = narrow ? 386 : 692;
      const padX = narrow ? 16 : 18;
      const fBody = narrow ? 12 : 11.5;
      const fMono = narrow ? 11.5 : 11;

      const py = MD.pythia;
      const qw = MD.qwen_steer;
      const pyMin = Math.log10(py[0].params_m), pyMax = Math.log10(py[py.length - 1].params_m);
      const xPy = (m) => (left + padX) + ((Math.log10(m) - pyMin) / (pyMax - pyMin)) * ((right - padX) - (left + padX));

      const qwMin = Math.log10(qw[0].params_b), qwMax = Math.log10(qw[qw.length - 1].params_b);
      const xQw = (b) => (left + padX) + ((Math.log10(b) - qwMin) / (qwMax - qwMin)) * ((right - padX) - (left + padX));

      const top1 = 48, bot1 = narrow ? 172 : 170;
      const top2 = narrow ? 250 : 246, bot2 = narrow ? 378 : 364;
      const y1 = (v) => bot1 - (v / 104) * (bot1 - top1);
      const y2 = (v) => bot2 - (v / 55) * (bot2 - top2);

      let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Two-panel model size ladder showing Pythia 70M to 6.9B converging toward a fixed zero-Wikipedia physics map and Qwen2.5 0.5B to 7B live causal steering">`;

      // --- TOP PANEL: PYTHIA 70M -> 6.9B ---
      svg += `<text x="${left}" y="16" font-family="Inter, sans-serif" font-size="${fBody}" font-weight="600" fill="#1b1f23">${narrow ? "Pythia 70M–6.9B · entity match (192D)" : "Pythia 70M–6.9B (identical data) · held-out entity match, locked 192D"}</text>`;
      if (narrow) {
        svg += `<line x1="${left}" y1="32" x2="${left + 14}" y2="32" stroke="#64748b" stroke-width="2" stroke-dasharray="4 3"/><text x="${left + 19}" y="36" font-family="Inter, sans-serif" font-size="11" fill="#64748b">Qwen-7B ref</text>
                <circle cx="${left + 114}" cy="32" r="3.6" fill="#0f766e"/><text x="${left + 122}" y="36" font-family="Inter, sans-serif" font-size="11" fill="#0f766e">0%-Wiki map</text>
                <circle cx="${left + 216}" cy="32" r="3.6" fill="#d97706"/><text x="${left + 224}" y="36" font-family="Inter, sans-serif" font-size="11" fill="#b45309">Blindfolded</text>`;
      } else {
        svg += `<line x1="${left}" y1="33" x2="${left + 18}" y2="33" stroke="#64748b" stroke-width="2" stroke-dasharray="4 3"/><text x="${left + 24}" y="37" font-family="Inter, sans-serif" font-size="11.5" fill="#64748b">Qwen2.5-7B reference</text>
                <circle cx="${left + 186}" cy="33" r="4" fill="#0f766e"/><text x="${left + 196}" y="37" font-family="Inter, sans-serif" font-size="11.5" fill="#0f766e">Fixed 0%-Wiki physics map</text>
                <circle cx="${left + 382}" cy="33" r="4" fill="#d97706"/><text x="${left + 392}" y="37" font-family="Inter, sans-serif" font-size="11.5" fill="#b45309">Fixed blindfolded physics (1B)</text>`;
      }

      for (const tk of [0, 50, 100]) {
        const y = y1(tk);
        svg += `<line x1="${left}" y1="${y}" x2="${right}" y2="${y}" stroke="#f3f4f6" stroke-width="1"/>`;
        svg += `<text x="${left - 8}" y="${y + 4}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="${fMono}" fill="#9ca3af">${tk}%</text>`;
      }
      py.forEach((p) => {
        const x = xPy(p.params_m);
        svg += `<line x1="${x}" y1="${top1}" x2="${x}" y2="${bot1}" stroke="#f8fafc" stroke-width="1"/>`;
        svg += `<text x="${x}" y="${bot1 + 17}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="${fMono}" fill="#6b7280">${p.label}</text>`;
      });
      svg += `<line x1="${left}" y1="${bot1}" x2="${right}" y2="${bot1}" stroke="#e5e7eb" stroke-width="1.1"/>`;
      svg += `<line x1="${left}" y1="${y1(3.1)}" x2="${right}" y2="${y1(3.1)}" stroke="#c2410c" stroke-width="1.0" stroke-dasharray="4 4"/>`;
      svg += `<text x="${left + 6}" y="${y1(7.5)}" font-family="Inter, sans-serif" font-size="${narrow ? 10.5 : 10}" fill="#c2410c">Random rotation: 1.6&ndash;4.4%</text>`;

      const drawPySeries = (field, col, w, dash, sName) => {
        const pStr = py.map((p) => `${xPy(p.params_m).toFixed(1)},${y1(p[field]).toFixed(1)}`).join(" ");
        svg += `<polyline points="${pStr}" fill="none" stroke="${col}" stroke-width="${w}" ${dash ? `stroke-dasharray="${dash}"` : ""} stroke-linecap="round" stroke-linejoin="round"/>`;
        py.forEach((p) => {
          const cx = xPy(p.params_m).toFixed(1), cy = y1(p[field]).toFixed(1);
          const tip = `<strong>${sName}</strong> (Pythia-${p.label}, L${p.layer}): <strong>${p[field].toFixed(1)}%</strong> top-10 &middot; ${MD.n_entities} held-out entities &middot; 192D`;
          svg += `<circle cx="${cx}" cy="${cy}" r="4" fill="${col}" stroke="#ffffff" stroke-width="1.5"/>`;
          svg += `<circle cx="${cx}" cy="${cy}" r="12" fill="transparent" tabindex="0" data-tip="${tip.replace(/"/g, "&quot;")}"><title>${sName} Pythia-${p.label}: ${p[field].toFixed(1)}%</title></circle>`;
        });
      };

      drawPySeries("xf_nn", "#64748b", 2.0, "5 3", "Qwen2.5-7B reference");
      drawPySeries("zero_blind", "#d97706", 2.2, "", "Fixed blindfolded physics (1B)");
      drawPySeries("zero_0w", "#0f766e", 2.6, "", "Fixed 0%-Wiki physics map");

      const pyLast = py[py.length - 1];
      const pyFirst = py[0];
      const d0w = (pyLast.zero_0w - pyFirst.zero_0w).toFixed(1);
      const dBld = (pyLast.zero_blind - pyFirst.zero_blind).toFixed(1);
      svg += `<text x="${xPy(pyLast.params_m) - 6}" y="${(y1(pyLast.xf_nn) - 9).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="${fMono}" fill="#64748b">${pyLast.xf_nn.toFixed(1)}%</text>`;
      svg += `<text x="${xPy(pyLast.params_m) - 6}" y="${(y1(pyLast.zero_0w) - (narrow ? 6 : 9)).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="${fMono}" font-weight="500" fill="#0f766e">${narrow ? `${pyLast.zero_0w.toFixed(1)}% (+${d0w})` : `${pyLast.zero_0w.toFixed(1)}% (+${d0w} pp)`}</text>`;
      svg += `<text x="${xPy(pyLast.params_m) - 6}" y="${(y1(pyLast.zero_blind) + 16).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="${fMono}" font-weight="500" fill="#b45309">${narrow ? `${pyLast.zero_blind.toFixed(1)}% (+${dBld})` : `${pyLast.zero_blind.toFixed(1)}% (+${dBld} pp)`}</text>`;

      // --- BOTTOM PANEL: QWEN2.5 0.5B -> 7B LIVE STEERING ---
      svg += `<text x="${left}" y="${top2 - 32}" font-family="Inter, sans-serif" font-size="${fBody}" font-weight="600" fill="#1b1f23">${narrow ? "Qwen2.5 0.5B–7B · live steering (192D)" : `Qwen2.5 0.5B–7B · live causal steering (locked 192D, ${MD.n_qwen_pairs} swaps)`}</text>`;
      if (narrow) {
        svg += `<line x1="${left}" y1="${top2 - 15}" x2="${left + 14}" y2="${top2 - 15}" stroke="#1b1f23" stroke-width="2" stroke-dasharray="4 3"/><text x="${left + 19}" y="${top2 - 11}" font-family="Inter, sans-serif" font-size="11" fill="#1b1f23">Self-swap</text>
                <circle cx="${left + 100}" cy="${top2 - 15}" r="3.6" fill="#0f766e"/><text x="${left + 108}" y="${top2 - 11}" font-family="Inter, sans-serif" font-size="11" fill="#0f766e">0%-Wiki map</text>
                <circle cx="${left + 204}" cy="${top2 - 15}" r="3.6" fill="#d97706"/><text x="${left + 212}" y="${top2 - 11}" font-family="Inter, sans-serif" font-size="11" fill="#b45309">Blindfolded</text>`;
      } else {
        svg += `<line x1="${left}" y1="${top2 - 14}" x2="${left + 18}" y2="${top2 - 14}" stroke="#1b1f23" stroke-width="2" stroke-dasharray="4 3"/><text x="${left + 24}" y="${top2 - 10}" font-family="Inter, sans-serif" font-size="11.5" fill="#1b1f23">Self-swap (own hidden state)</text>
                <circle cx="${left + 224}" cy="${top2 - 14}" r="4" fill="#0f766e"/><text x="${left + 234}" y="${top2 - 10}" font-family="Inter, sans-serif" font-size="11.5" fill="#0f766e">Fixed 0%-Wiki physics</text>
                <circle cx="${left + 394}" cy="${top2 - 14}" r="4" fill="#d97706"/><text x="${left + 404}" y="${top2 - 10}" font-family="Inter, sans-serif" font-size="11.5" fill="#b45309">Fixed blindfolded physics (1B)</text>`;
      }

      for (const tk of [0, 25, 50]) {
        const y = y2(tk);
        svg += `<line x1="${left}" y1="${y}" x2="${right}" y2="${y}" stroke="#f3f4f6" stroke-width="1"/>`;
        svg += `<text x="${left - 8}" y="${y + 4}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="${fMono}" fill="#9ca3af">${tk}%</text>`;
      }
      qw.forEach((p) => {
        const x = xQw(p.params_b);
        svg += `<line x1="${x}" y1="${top2}" x2="${x}" y2="${bot2}" stroke="#f8fafc" stroke-width="1"/>`;
        svg += `<text x="${x}" y="${bot2 + 17}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="${fMono}" fill="#6b7280">${p.label}</text>`;
      });
      svg += `<line x1="${left}" y1="${bot2}" x2="${right}" y2="${bot2}" stroke="#e5e7eb" stroke-width="1.2"/>`;
      svg += `<line x1="${left}" y1="${y2(2.2)}" x2="${right}" y2="${y2(2.2)}" stroke="#c2410c" stroke-width="1.0" stroke-dasharray="4 4"/>`;
      svg += `<text x="${left + 6}" y="${y2(5.2)}" font-family="Inter, sans-serif" font-size="${narrow ? 10.5 : 10}" fill="#c2410c">Random rotation: 1.8&ndash;2.6%</text>`;

      const drawQwSeries = (field, col, w, dash, sName) => {
        const pStr = qw.map((p) => `${xQw(p.params_b).toFixed(1)},${y2(p[field]).toFixed(1)}`).join(" ");
        svg += `<polyline points="${pStr}" fill="none" stroke="${col}" stroke-width="${w}" ${dash ? `stroke-dasharray="${dash}"` : ""} stroke-linecap="round" stroke-linejoin="round"/>`;
        qw.forEach((p) => {
          const cx = xQw(p.params_b).toFixed(1), cy = y2(p[field]).toFixed(1);
          const tip = `<strong>${sName}</strong> (Qwen2.5-${p.label}, L${p.layer}): <strong>${p[field].toFixed(1)}%</strong> live steering &middot; n=${MD.n_qwen_pairs} swaps &middot; 192D`;
          svg += `<circle cx="${cx}" cy="${cy}" r="4" fill="${col}" stroke="#ffffff" stroke-width="1.5"/>`;
          svg += `<circle cx="${cx}" cy="${cy}" r="12" fill="transparent" tabindex="0" data-tip="${tip.replace(/"/g, "&quot;")}"><title>${sName} Qwen2.5-${p.label}: ${p[field].toFixed(1)}%</title></circle>`;
        });
      };

      drawQwSeries("self_swap", "#1b1f23", 2.1, "5 3", "Self-swap (own hidden state)");
      drawQwSeries("zero_0w", "#0f766e", 2.5, "", "Fixed 0%-Wiki physics map");
      drawQwSeries("zero_blind", "#d97706", 2.4, "", "Fixed blindfolded physics (1B)");

      const qwLast = qw[qw.length - 1];
      svg += `<text x="${xQw(qwLast.params_b) - 6}" y="${(y2(qwLast.self_swap) - 9).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="${fMono}" font-weight="500" fill="#1b1f23">${narrow ? `${qwLast.self_swap.toFixed(1)}% self` : `${qwLast.self_swap.toFixed(1)}% self-swap`}</text>`;
      svg += `<text x="${xQw(qwLast.params_b) - 6}" y="${(y2(qwLast.zero_0w) + 16).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="${fMono}" font-weight="500" fill="#0f766e">${qwLast.zero_0w.toFixed(1)}% 0%-Wiki</text>`;
      svg += `<text x="${xQw(qwLast.params_b) - 6}" y="${(y2(qwLast.zero_blind) + 16).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="${fMono}" font-weight="500" fill="#b45309">${narrow ? `${qwLast.zero_blind.toFixed(1)}% (+9.1)` : `${qwLast.zero_blind.toFixed(1)}% (+9.1 pp, p < .001)`}</text>`;

      svg += `<text x="${(left + right) / 2}" y="${H - 10}" text-anchor="middle" font-family="Inter, sans-serif" font-size="${fBody}" fill="#9ca3af">${narrow ? "Frozen model size (locked 192D)" : "Frozen model size (parameters, log scale · locked 192D rotation width)"}</text>`;
      svg += `</svg>`;
      chartSlot.innerHTML = svg;
      wireTips();
      capEl.innerHTML = `<strong>Bigger AI, fixed physics map.</strong> Top: scaling Pythia 100&times; on identical text pulls it monotonically closer to our fixed 0%-Wikipedia map (<strong>43.8% &rarr; 70.6%</strong>, +26.8 points), while cross-model alignment to Qwen2.5-7B stays higher (87.6%). Bottom: across Qwen2.5 (already near 70% statically), live blindfolded steering climbs monotonically from <strong>18.3% to 27.4%</strong> (+9.1 points, <em>p</em> = 0.00025), and the 0%-Wikipedia map tracks self-swap across all four sizes.`;
    }

    function renderOracleSVG() {
      const narrow = isNarrow();
      const rows = SC.oracle;
      const COLOR_BY_GROUP = {
        oracle: "#475569",
        self: "#1b1f23",
        unred: "#0f766e",
        blind: "#d97706",
        ctrl: "#94a3b8",
      };

      let svg = "";
      if (narrow) {
        const W = 400;
        const rowH = 38;
        const H = 22 + rows.length * rowH + 34;
        const left = 10, right = 384;
        const maxVal = 66;
        const xOf = (v) => left + (v / maxVal) * (right - left);

        svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Horizontal comparison of Zero-NN 300M steering accuracy against the curated graph, class averages, and self-swap reference">`;
        rows.forEach((r, i) => {
          const y = 14 + i * rowH;
          const col = COLOR_BY_GROUP[r.group] || "#0f766e";
          const bold = r.group === "self" || r.arm === "FUSED_300M_plus_E6v4_unred" || r.arm === "spec_300M_D768_unred";
          const tip = fmtTip(r.label, "5-LLM pooled", r, true);
          svg += `<text x="${left}" y="${y + 11}" font-family="Inter, sans-serif" font-size="12.5" font-weight="${bold ? 600 : 400}" fill="${bold ? "#1b1f23" : "#4b5563"}">${r.label}</text>`;
          svg += `<text x="${right}" y="${y + 11}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="12" font-weight="${bold ? 500 : 400}" fill="${bold ? "#1b1f23" : "#6b7280"}">${r.val.toFixed(1)}%</text>`;
          svg += `<rect x="${left}" y="${y + 17}" width="${(right - left).toFixed(1)}" height="10" rx="3" fill="#f3f4f6"/>`;
          svg += `<rect x="${left}" y="${y + 17}" width="${Math.max(3, xOf(r.val) - left).toFixed(1)}" height="10" rx="3" fill="${col}" ${r.group === "oracle" ? 'fill-opacity="0.72"' : ""}/>`;
          svg += `<rect x="${left}" y="${y}" width="${right - left}" height="${rowH - 2}" fill="transparent" tabindex="0" data-tip="${tip.replace(/"/g, "&quot;")}"><title>${r.label}: ${r.val.toFixed(1)}%</title></rect>`;
        });
        svg += `<text x="${W / 2}" y="${H - 10}" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" fill="#9ca3af">Pooled accuracy across 5 LLMs (${nObsStr} swaps/arm)</text>`;
        svg += `</svg>`;
      } else {
        const W = 720;
        const rowH = 26;
        const H = 22 + rows.length * rowH + 42;
        const left = 250, right = 560;
        const maxVal = 66;
        const xOf = (v) => left + (v / maxVal) * (right - left);

        svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Horizontal comparison of Zero-NN 300M steering accuracy against the curated graph, class averages, and self-swap reference">`;
        for (const tick of [0, 20, 40, 60]) {
          const x = xOf(tick);
          svg += `<line x1="${x}" y1="10" x2="${x}" y2="${H - 42}" stroke="#f3f4f6" stroke-width="1"/>`;
          svg += `<text x="${x}" y="${H - 24}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#9ca3af">${tick}%</text>`;
        }
        rows.forEach((r, i) => {
          const y = 14 + i * rowH;
          const col = COLOR_BY_GROUP[r.group] || "#0f766e";
          const bold = r.group === "self" || r.arm === "FUSED_300M_plus_E6v4_unred" || r.arm === "spec_300M_D768_unred";
          const tip = fmtTip(r.label, "5-LLM pooled", r, true);
          svg += `<text x="${left - 12}" y="${y + 14}" text-anchor="end" font-family="Inter, sans-serif" font-size="12" font-weight="${bold ? 600 : 400}" fill="${bold ? "#1b1f23" : "#4b5563"}">${r.label}</text>`;
          svg += `<rect x="${left}" y="${y + 3}" width="${Math.max(3, xOf(r.val) - left).toFixed(1)}" height="14" rx="3" fill="${col}" ${r.group === "oracle" ? 'fill-opacity="0.72"' : ""}/>`;
          svg += `<text x="${(xOf(r.val) + 8).toFixed(1)}" y="${y + 14}" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="${bold ? 500 : 400}" fill="${bold ? "#1b1f23" : "#6b7280"}">${r.note}</text>`;
          svg += `<rect x="4" y="${y}" width="${W - 8}" height="${rowH}" fill="transparent" tabindex="0" data-tip="${tip.replace(/"/g, "&quot;")}"><title>${r.label}: ${r.val.toFixed(1)}%</title></rect>`;
        });
        svg += `<text x="${(left + right) / 2}" y="${H - 8}" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" fill="#9ca3af">Pooled live steering accuracy across 5 frozen 7B&ndash;9B LLMs (${nObsStr} swaps/arm)</text>`;
        svg += `</svg>`;
      }
      chartSlot.innerHTML = svg;
      wireTips();
      capEl.innerHTML = `<strong>Against self-swap.</strong> On the same 437 swaps, the English map reaches <strong>45.8%</strong>, 80% of splicing in the model’s own hidden state (57.4%). It reads each entity’s Wikipedia article, which can name the answer; blindfolded, it reaches 28.3%. The small curated graph scores 48.6% and an answer-class oracle scores 60.4%. <strong>PRELIMINARY / EXPLORATORY.</strong> Fusing the graph and map reaches 51.6%.`;
    }

    function renderCurrent() {
      tipEl.classList.remove("show");
      if (curView === "dim") renderDimSVG();
      else if (curView === "tokens") renderTokensSVG();
      else if (curView === "models") renderModelsSVG();
      else renderOracleSVG();
    }

    function setView(v) {
      curView = v;
      pills.forEach((p) => p.classList.toggle("active", p.dataset.sview === curView));
      renderCurrent();
    }

    pills.forEach((p) => p.addEventListener("click", () => {
      if (timer) { clearInterval(timer); timer = null; playBtn.innerHTML = "&#9654;"; }
      setView(p.dataset.sview);
    }));
    playBtn.addEventListener("click", () => {
      if (timer) {
        clearInterval(timer); timer = null; playBtn.innerHTML = "&#9654;";
      } else {
        playBtn.innerHTML = "&#10074;&#10074;";
        const next = () => setView(VIEWS[(VIEWS.indexOf(curView) + 1) % VIEWS.length]);
        next();
        timer = setInterval(next, 4800);
      }
    });

    if (typeof ResizeObserver !== "undefined") {
      let lastNarrow = isNarrow();
      const ro = new ResizeObserver(() => {
        const nowNarrow = isNarrow();
        if (nowNarrow !== lastNarrow) {
          lastNarrow = nowNarrow;
          requestAnimationFrame(() => renderCurrent());
        }
      });
      ro.observe(svgHost);
    }

    setView("dim");
  }

  // ---------- Boot ----------
  fetch("data/manifold_demo_data.json")
    .then((r) => r.json())
    .then((json) => {
      DATA = json;
      initHero();
      initTiles();
      initLiveEngine();
      initFig4();
      initFig5();
    })
    .catch((err) => {
      console.error("Failed to load manifold_demo_data.json:", err);
      const cap = document.getElementById("heroStepCap");
      if (cap) cap.textContent = "Unable to load manifold_demo_data.json — please serve this site via HTTP.";
    });
})();

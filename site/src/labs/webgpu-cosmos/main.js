import {
    INIT_WGSL,
    BRUSH_WGSL,
    FLUX_PASS_WGSL,
    STEP_PASS_WGSL,
    PACK_TEX_WGSL,
    REDUCE_ROW_WGSL,
    REDUCE_FINAL_WGSL,
    RENDER_WGSL,
} from './shaders.js?v=3';
import { createWebGL2Backend } from './webgl2_backend.js?v=3';

// ============================================================================
// Coherence Cosmos (v3 — 4-Law Continuous Field Physics):
//   1. Frictionless Thermal O(3) Baby Skyrmion Nuclei (gamma_n -> 0)
//   2. Long-Range Hyperbolic EM Wave Field (A0, PiA) + Gauge-Invariant +Q*E Force
//   3. Cubic-Quintic Quantum Electron Solitons psi_e (-g2*|psi|^2 + g4*|psi|^4)
//   4. Live Magnetic Field Bz (packed in V.w) + Exact Work-Free Gyrotropic Rotation
// ============================================================================

const PRESETS = [
    'Genesis',
    'Reaction Lab',
    'H₂ Bond Lab',
    'Collider',
];

const BRUSH_MODES = [
    { id: 0, label: '+ Proton', rad: 4.0 },
    { id: 1, label: '− Anti', rad: 4.0 },
    { id: 2, label: 'e⁻ Electron', rad: 6.0 },
    { id: 3, label: '⚛ 2p Atom', rad: 4.0 },
    { id: 4, label: '〰 Photon', rad: 10.0 },
];

const isCompactScreen = () => Math.min(window.innerWidth, window.innerHeight) < 760;

const state = {
    L: 1024,          // 512 (262k, mobile default), 1024 (1.05M, WebGPU default), 1536 (2.36M)
    preset: 0,
    seed: 2026,
    paused: false,
    substeps: 5,

    // Calibrated 4-Law Continuous-Field Physics Parameters (v11b verified!)
    dt: 0.052,
    gamma_n: 0.62,
    autoQuench: true,
    k4: 9.0,
    m_pi2: 0.028,
    qp_force: 7.0,
    qe: 1.05,
    alpha_p: 4.4,
    alpha_e: 0.055,
    cA2: 0.88,
    kD2: 0.0018,
    gamma_A: 0.052,
    inv_2me: 0.92,
    g2: 0.88,
    g4: 1.15,
    mu_e: -0.045,
    eta_e: 0.028,
    qB: 0.45,
    B0: 0.14,
    alpha_B: 1.80,
    baryon_bias: 0.34,

    // Visual settings
    exposure: 1.18,
    ringGain: 1.05,
    rippleGain: 0.95,
    nucGain: 1.12,
    orbGain: 1.15,
    palette: 0,

    // Interactive brush
    brushMode: 0,
    paintActive: false,

    // Runtime counters
    stepCount: 0,
    frameCount: 0,
    fps: 0,
    stepsPerSec: 0,
    hasStats: false,
    stats: { q_pos: 0, q_neg: 0, q_net: 0, e_total: 0, a0_max: 0, psi_max: 0 },
};

// Smooth infinite-plane microscope camera (pan in [0,1)^2 UV, zoom in [0.55, 14.0])
const view = {
    panX: 0.5,
    panY: 0.5,
    zoom: 1.0,
    targetZoom: 1.0,
    vPanX: 0,
    vPanY: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
};

let canvas = null;
let backend = null; // unified { name, resize, allocate, reset, applyBrush, stepAndRender }
let pendingBrush = null;

let lastFpsMs = performance.now();
let framesSince = 0;
let stepsSince = 0;

function showError(title, detail) {
    const el = document.getElementById('error-overlay');
    document.getElementById('error-title').textContent = title;
    document.getElementById('error-detail').textContent = detail;
    el.classList.remove('hidden');
}

function fmtInt(n) {
    return Math.round(n).toLocaleString('en-US');
}

function resizeCanvas() {
    if (!canvas) return;
    const maxDpr = isCompactScreen() ? 1.5 : 2.0;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const w = Math.max(1, Math.floor(window.innerWidth * dpr));
    const h = Math.max(1, Math.floor(window.innerHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
    }
    if (backend) backend.resize();
}

// ============================================================================
// WebGPU Backend (1M - 2.36M Live Oscillators on Desktop Chrome/Safari/Edge)
// ============================================================================
async function tryCreateWebGPUBackend(canvasEl) {
    if (!navigator.gpu) return null;
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter) return null;

    const desiredStorage = Math.min(adapter.limits.maxStorageBufferBindingSize, 268435456);
    const desiredBuffer = Math.min(adapter.limits.maxBufferSize, 536870912);
    const device = await adapter.requestDevice({
        requiredLimits: {
            maxStorageBufferBindingSize: desiredStorage,
            maxBufferSize: desiredBuffer,
        },
    });

    const canvasFormat = navigator.gpu.getPreferredCanvasFormat();

    async function makeMod(label, code) {
        const mod = device.createShaderModule({ label, code });
        const info = await mod.getCompilationInfo();
        const errs = info.messages.filter((m) => m.type === 'error');
        if (errs.length > 0) {
            throw new Error(`WGSL error in ${label}:\n` + errs.map((e) => `L${e.lineNum}:${e.linePos} ${e.message}`).join('\n'));
        }
        return mod;
    }

    const [mInit, mBrush, mFlux, mStep, mPack, mRedRow, mRedFin, mRender] = await Promise.all([
        makeMod('INIT', INIT_WGSL),
        makeMod('BRUSH', BRUSH_WGSL),
        makeMod('FLUX', FLUX_PASS_WGSL),
        makeMod('STEP', STEP_PASS_WGSL),
        makeMod('PACK_TEX', PACK_TEX_WGSL),
        makeMod('REDUCE_ROW', REDUCE_ROW_WGSL),
        makeMod('REDUCE_FINAL', REDUCE_FINAL_WGSL),
        makeMod('RENDER', RENDER_WGSL),
    ]);

    const pipelines = {
        init: device.createComputePipeline({ layout: 'auto', compute: { module: mInit, entryPoint: 'main' } }),
        brush: device.createComputePipeline({ layout: 'auto', compute: { module: mBrush, entryPoint: 'main' } }),
        flux: device.createComputePipeline({ layout: 'auto', compute: { module: mFlux, entryPoint: 'main' } }),
        step: device.createComputePipeline({ layout: 'auto', compute: { module: mStep, entryPoint: 'main' } }),
        pack: device.createComputePipeline({ layout: 'auto', compute: { module: mPack, entryPoint: 'main' } }),
        redRow: device.createComputePipeline({ layout: 'auto', compute: { module: mRedRow, entryPoint: 'main' } }),
        redFin: device.createComputePipeline({ layout: 'auto', compute: { module: mRedFin, entryPoint: 'main' } }),
        render: device.createRenderPipeline({
            layout: 'auto',
            vertex: { module: mRender, entryPoint: 'vs_main' },
            fragment: { module: mRender, entryPoint: 'fs_main', targets: [{ format: canvasFormat }] },
            primitive: { topology: 'triangle-list' },
        }),
        sampler: device.createSampler({
            magFilter: 'linear',
            minFilter: 'linear',
            mipmapFilter: 'nearest',
            addressModeU: 'repeat',
            addressModeV: 'repeat',
        }),
    };

    const context = canvasEl.getContext('webgpu');
    if (!context) return null;
    context.configure({ device, format: canvasFormat, alphaMode: 'opaque' });

    const maxS = device.limits.maxStorageBufferBindingSize;
    document.querySelectorAll('[data-size]').forEach((btn) => {
        const Lval = parseInt(btn.dataset.size, 10);
        if (Lval * Lval * 48 > maxS) btn.disabled = true;
    });

    let res = null;
    let ping = 0;
    let readbackPending = false;
    const simBuf = new ArrayBuffer(112);
    const simU32 = new Uint32Array(simBuf);
    const simF32 = new Float32Array(simBuf);
    const viewArr = new Float32Array(12);

    function writeSimUniform(st, brushCfg = null) {
        simU32[0] = st.L;
        simU32[1] = st.preset;
        simU32[2] = st.seed >>> 0;
        simU32[3] = st.stepCount >>> 0;
        simF32[4] = st.dt;
        simF32[5] = st.gamma_n;
        simF32[6] = st.k4;
        simF32[7] = st.m_pi2;
        simF32[8] = st.qp_force;
        simF32[9] = st.qe;
        simF32[10] = st.alpha_p;
        simF32[11] = st.alpha_e;
        simF32[12] = st.cA2;
        simF32[13] = st.kD2;
        simF32[14] = st.gamma_A;
        simF32[15] = st.inv_2me;
        simF32[16] = st.g2;
        simF32[17] = st.mu_e;
        simF32[18] = st.eta_e;
        simF32[19] = st.baryon_bias;
        simF32[20] = st.g4;
        simF32[21] = st.qB;
        simF32[22] = st.B0;
        simF32[23] = st.alpha_B;
        if (brushCfg) {
            simF32[24] = brushCfg.x; simF32[25] = brushCfg.y;
            simF32[26] = brushCfg.mode; simF32[27] = brushCfg.rad;
        } else {
            simF32[24] = 0; simF32[25] = 0; simF32[26] = 0; simF32[27] = 0;
        }
        device.queue.writeBuffer(res.simUniform, 0, simBuf);
    }

    function destroy() {
        if (!res) return;
        res.N[0].destroy(); res.N[1].destroy();
        res.F[0].destroy(); res.F[1].destroy();
        res.FLUX.destroy();
        res.rowStats.destroy();
        res.globalStats.destroy();
        res.readbackBuf.destroy();
        res.simUniform.destroy();
        res.viewUniform.destroy();
        res.texN.destroy();
        res.texE.destroy();
        res = null;
    }

    function allocate(L) {
        destroy();
        ping = 0;
        readbackPending = false;
        const total = L * L;
        const mk = (label, size, extra = 0) =>
            device.createBuffer({ label, size, usage: GPUBufferUsage.STORAGE | extra });

        const N = [mk('N0', total * 32), mk('N1', total * 32)];
        const F = [mk('F0', total * 16), mk('F1', total * 16)];
        const FLUX = mk('FLUX', total * 48);
        const rowStats = mk('rowStats', L * 32);
        const globalStats = mk('globalStats', 32, GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST);
        const readbackBuf = device.createBuffer({
            label: 'readbackBuf', size: 32,
            usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
        });
        const simUniform = device.createBuffer({ label: 'simUniform', size: 112, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
        const viewUniform = device.createBuffer({ label: 'viewUniform', size: 48, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });

        const texDesc = (label) => ({
            label, size: [L, L, 1], format: 'rgba16float', dimension: '2d',
            usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING,
        });
        const texN = device.createTexture(texDesc('texN'));
        const texE = device.createTexture(texDesc('texE'));
        const viewN = texN.createView();
        const viewE = texE.createView();

        const bgInit = [0, 1].map((p) => device.createBindGroup({
            layout: pipelines.init.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: simUniform } },
                { binding: 1, resource: { buffer: N[p] } },
                { binding: 2, resource: { buffer: F[p] } },
            ],
        }));
        const bgBrush = [0, 1].map((p) => device.createBindGroup({
            layout: pipelines.brush.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: simUniform } },
                { binding: 1, resource: { buffer: N[p] } },
                { binding: 2, resource: { buffer: F[p] } },
            ],
        }));
        const bgFlux = [0, 1].map((p) => device.createBindGroup({
            layout: pipelines.flux.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: simUniform } },
                { binding: 1, resource: { buffer: N[p] } },
                { binding: 2, resource: { buffer: F[p] } },
                { binding: 3, resource: { buffer: FLUX } },
            ],
        }));
        const bgStep = [0, 1].map((p) => {
            const q = 1 - p;
            return device.createBindGroup({
                layout: pipelines.step.getBindGroupLayout(0),
                entries: [
                    { binding: 0, resource: { buffer: simUniform } },
                    { binding: 1, resource: { buffer: N[p] } },
                    { binding: 2, resource: { buffer: F[p] } },
                    { binding: 3, resource: { buffer: FLUX } },
                    { binding: 4, resource: { buffer: N[q] } },
                    { binding: 5, resource: { buffer: F[q] } },
                ],
            });
        });
        const bgPack = [0, 1].map((p) => device.createBindGroup({
            layout: pipelines.pack.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: simUniform } },
                { binding: 1, resource: { buffer: N[p] } },
                { binding: 2, resource: { buffer: F[p] } },
                { binding: 3, resource: viewN },
                { binding: 4, resource: viewE },
            ],
        }));
        const bgRedRow = [0, 1].map((p) => device.createBindGroup({
            layout: pipelines.redRow.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: simUniform } },
                { binding: 1, resource: { buffer: N[p] } },
                { binding: 2, resource: { buffer: F[p] } },
                { binding: 3, resource: { buffer: rowStats } },
            ],
        }));
        const bgRedFin = device.createBindGroup({
            layout: pipelines.redFin.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: simUniform } },
                { binding: 1, resource: { buffer: rowStats } },
                { binding: 2, resource: { buffer: globalStats } },
            ],
        });
        const bgRender = device.createBindGroup({
            layout: pipelines.render.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: viewUniform } },
                { binding: 1, resource: viewN },
                { binding: 2, resource: viewE },
                { binding: 3, resource: pipelines.sampler },
            ],
        });

        res = {
            L, total, N, F, FLUX, rowStats, globalStats, readbackBuf,
            simUniform, viewUniform, texN, texE,
            bgInit, bgBrush, bgFlux, bgStep, bgPack, bgRedRow, bgRedFin, bgRender,
        };
    }

    return {
        name: 'WebGPU',
        isMobileDefault: false,
        resize() {
            context.configure({ device, format: canvasFormat, alphaMode: 'opaque' });
        },
        allocate,
        reset(st) {
            ping = 0;
            const L = res.L;
            const wg = L >> 4;
            writeSimUniform(st, null);
            const enc = device.createCommandEncoder();
            const pass = enc.beginComputePass();
            pass.setPipeline(pipelines.init);
            pass.setBindGroup(0, res.bgInit[0]);
            pass.dispatchWorkgroups(wg, wg, 1);

            pass.setPipeline(pipelines.flux);
            pass.setBindGroup(0, res.bgFlux[0]);
            pass.dispatchWorkgroups(wg, wg, 1);

            pass.setPipeline(pipelines.step);
            pass.setBindGroup(0, res.bgStep[0]);
            pass.dispatchWorkgroups(wg, wg, 1);

            pass.setPipeline(pipelines.pack);
            pass.setBindGroup(0, res.bgPack[1]);
            pass.dispatchWorkgroups(wg, wg, 1);

            pass.setPipeline(pipelines.redRow);
            pass.setBindGroup(0, res.bgRedRow[1]);
            pass.dispatchWorkgroups(L, 1, 1);

            pass.setPipeline(pipelines.redFin);
            pass.setBindGroup(0, res.bgRedFin);
            pass.dispatchWorkgroups(1, 1, 1);
            pass.end();
            device.queue.submit([enc.finish()]);
            ping = 1;
        },
        applyBrush(st, brushCfg) {
            const L = res.L;
            const wg = L >> 4;
            writeSimUniform(st, brushCfg);
            const enc = device.createCommandEncoder();
            const bPass = enc.beginComputePass();
            bPass.setPipeline(pipelines.brush);
            bPass.setBindGroup(0, res.bgBrush[ping]);
            bPass.dispatchWorkgroups(wg, wg, 1);
            bPass.setPipeline(pipelines.pack);
            bPass.setBindGroup(0, res.bgPack[ping]);
            bPass.dispatchWorkgroups(wg, wg, 1);
            bPass.end();
            device.queue.submit([enc.finish()]);
        },
        stepAndRender(st, vw, nSub, nowSec, onStats) {
            const L = res.L;
            const wg = L >> 4;
            if (nSub > 0) writeSimUniform(st, null);

            const enc = device.createCommandEncoder();
            if (nSub > 0) {
                const cPass = enc.beginComputePass();
                for (let s = 0; s < nSub; s++) {
                    cPass.setPipeline(pipelines.flux);
                    cPass.setBindGroup(0, res.bgFlux[ping]);
                    cPass.dispatchWorkgroups(wg, wg, 1);

                    cPass.setPipeline(pipelines.step);
                    cPass.setBindGroup(0, res.bgStep[ping]);
                    cPass.dispatchWorkgroups(wg, wg, 1);

                    ping = 1 - ping;
                    st.stepCount += 1;
                }
                cPass.setPipeline(pipelines.pack);
                cPass.setBindGroup(0, res.bgPack[ping]);
                cPass.dispatchWorkgroups(wg, wg, 1);

                if (!readbackPending && (st.frameCount % 12 === 0)) {
                    cPass.setPipeline(pipelines.redRow);
                    cPass.setBindGroup(0, res.bgRedRow[ping]);
                    cPass.dispatchWorkgroups(L, 1, 1);

                    cPass.setPipeline(pipelines.redFin);
                    cPass.setBindGroup(0, res.bgRedFin);
                    cPass.dispatchWorkgroups(1, 1, 1);
                }
                cPass.end();
            }

            const doReadback = !readbackPending && nSub > 0 && (st.frameCount % 12 === 0);
            if (doReadback) {
                enc.copyBufferToBuffer(res.globalStats, 0, res.readbackBuf, 0, 32);
            }

            const aspect = canvasEl.width / Math.max(1, canvasEl.height);
            viewArr[0] = vw.panX;
            viewArr[1] = vw.panY;
            viewArr[2] = vw.zoom;
            viewArr[3] = aspect;
            viewArr[4] = st.exposure;
            viewArr[5] = st.ringGain;
            viewArr[6] = st.rippleGain;
            viewArr[7] = nowSec;
            viewArr[8] = st.nucGain;
            viewArr[9] = st.orbGain;
            viewArr[10] = st.palette;
            viewArr[11] = L;
            device.queue.writeBuffer(res.viewUniform, 0, viewArr);

            const rPass = enc.beginRenderPass({
                colorAttachments: [{
                    view: context.getCurrentTexture().createView(),
                    loadOp: 'clear',
                    storeOp: 'store',
                    clearValue: { r: 0, g: 0, b: 0, a: 1 },
                }],
            });
            rPass.setPipeline(pipelines.render);
            rPass.setBindGroup(0, res.bgRender);
            rPass.draw(3, 1, 0, 0);
            rPass.end();

            device.queue.submit([enc.finish()]);

            if (doReadback) {
                readbackPending = true;
                const targetBuf = res.readbackBuf;
                targetBuf.mapAsync(GPUMapMode.READ).then(() => {
                    if (!res || res.readbackBuf !== targetBuf) return;
                    const v = new Float32Array(targetBuf.getMappedRange());
                    onStats({
                        q_pos: v[0], q_neg: v[1], q_net: v[2],
                        e_total: v[3], a0_max: v[4], psi_max: v[5],
                    });
                    targetBuf.unmap();
                    readbackPending = false;
                }).catch(() => {
                    readbackPending = false;
                });
            }
        },
    };
}

// ============================================================================
// Simulation Controls & Preset Reset
// ============================================================================
function resetSimulation(presetIdx = state.preset, newSeed = false) {
    state.preset = presetIdx;
    if (newSeed) {
        state.seed = (state.seed * 1664525 + 1013904223) >>> 0;
    }
    state.stepCount = 0;

    // Aspect-aware framing so portrait iPhones & widescreen desktops both center every preset cleanly!
    const aspect = canvas.width / Math.max(1, canvas.height);
    const fitScale = Math.min(1.0, aspect);

    if (presetIdx === 0) {
        state.autoQuench = true;
        state.gamma_n = 0.62;
        state.qp_force = 7.0;
        view.panX = 0.5; view.panY = 0.5;
        view.targetZoom = (state.L >= 1024 ? 1.45 : 1.05) * Math.max(0.65, fitScale);
    } else if (presetIdx === 1) {
        state.autoQuench = false;
        state.gamma_n = 0.000;
        state.qp_force = 7.0;
        view.panX = 0.5; view.panY = 0.5;
        view.targetZoom = (state.L >= 1024 ? 1.85 : 1.15) * Math.max(0.65, fitScale);
    } else if (presetIdx === 2) {
        state.autoQuench = false;
        state.gamma_n = 0.000;
        state.qp_force = 7.0;
        view.panX = 0.5; view.panY = 0.5;
        view.targetZoom = (state.L / 210.0) * fitScale;
    } else {
        state.autoQuench = false;
        state.gamma_n = 0.000;
        state.qp_force = 8.0;
        view.panX = 0.5; view.panY = 0.5;
        view.targetZoom = (state.L >= 1024 ? 1.25 : 1.0) * Math.max(0.65, fitScale);
    }
    view.zoom = view.targetZoom;
    view.vPanX = 0; view.vPanY = 0;

    syncControls();
    updatePresetButtons();
    backend.reset(state);
    updateTopLine();
}

function screenToWorldUV(clientX, clientY) {
    const aspect = canvas.width / Math.max(1, canvas.height);
    const sx = clientX / Math.max(1, window.innerWidth);
    const sy = 1.0 - clientY / Math.max(1, window.innerHeight);
    const cx = (sx - 0.5) * aspect;
    const cy = sy - 0.5;
    const u = ((view.panX + cx / view.zoom) % 1 + 1) % 1;
    const v = ((view.panY + cy / view.zoom) % 1 + 1) % 1;
    return [u, v];
}

function triggerBrushAt(clientX, clientY) {
    const [u, v] = screenToWorldUV(clientX, clientY);
    const bm = BRUSH_MODES[state.brushMode];
    pendingBrush = {
        x: u * state.L,
        y: v * state.L,
        mode: bm.id,
        rad: bm.rad,
    };
}

// ============================================================================
// Main Real-Time Loop
// ============================================================================
let lastFrameMs = performance.now();

function frame(nowMs) {
    requestAnimationFrame(frame);
    if (!backend) return;

    const dtSec = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) * 0.001));
    lastFrameMs = nowMs;

    if (!view.dragging) {
        view.panX = ((view.panX + view.vPanX) % 1 + 1) % 1;
        view.panY = ((view.panY + view.vPanY) % 1 + 1) % 1;
        const damp = Math.exp(-8.5 * dtSec);
        view.vPanX *= damp;
        view.vPanY *= damp;
    }
    view.zoom += (view.targetZoom - view.zoom) * (1.0 - Math.exp(-14.0 * dtSec));

    if (!state.paused && state.autoQuench && state.preset === 0) {
        if (state.stepCount < 200) {
            state.gamma_n = 0.62;
        } else if (state.stepCount < 480) {
            const u = (state.stepCount - 200) / 280;
            state.gamma_n = 0.62 * (1.0 - u) * (1.0 - u);
        } else {
            state.gamma_n = 0.000;
        }
        const gEl = document.getElementById('slider-gamma');
        if (gEl) gEl.value = state.gamma_n.toFixed(3);
        const gLbl = document.getElementById('val-gamma');
        if (gLbl) gLbl.textContent = state.gamma_n.toFixed(3);
    }

    if (pendingBrush) {
        backend.applyBrush(state, pendingBrush);
        pendingBrush = null;
    }

    const nSub = state.paused ? 0 : state.substeps;
    backend.stepAndRender(state, view, nSub, nowMs * 0.001, (s) => {
        if (s) {
            state.hasStats = true;
            state.stats = s;
            updateTopLine();
        }
    });

    if (nSub > 0) stepsSince += nSub;
    state.frameCount += 1;
    framesSince += 1;
    const elapsed = nowMs - lastFpsMs;
    if (elapsed >= 320) {
        state.fps = (framesSince * 1000) / elapsed;
        state.stepsPerSec = (stepsSince * 1000) / elapsed;
        lastFpsMs = nowMs;
        framesSince = 0;
        stepsSince = 0;
        updateTopLine();
    }
}

function updateTopLine() {
    const line = document.getElementById('hud-line');
    if (!line || !backend) return;
    const s = state.stats;
    const total = state.L * state.L;
    const qStr = state.hasStats ? `  H⁺=${s.q_pos.toFixed(1)} H⁻=${s.q_neg.toFixed(1)}` : '';
    const modeTag = state.paused ? 'paused' : backend.name;
    line.textContent =
        `zoom=${view.zoom.toFixed(1)}x  osc=${fmtInt(total)}  ${state.stepsPerSec.toFixed(0)} steps/s  ${state.fps.toFixed(0)} fps${qStr}  [${PRESETS[state.preset]} · ${modeTag}]`;
}

// ============================================================================
// Minimal UI, Mouse & Native Multi-Touch Pinch-Zoom Wiring
// ============================================================================
function updatePresetButtons() {
    document.querySelectorAll('[data-preset]').forEach((b) => {
        b.classList.toggle('active', parseInt(b.dataset.preset, 10) === state.preset);
    });
}

function updateSizeButtons() {
    document.querySelectorAll('[data-size]').forEach((b) => {
        b.classList.toggle('active', parseInt(b.dataset.size, 10) === state.L);
    });
}

function syncControls() {
    const pairs = [
        ['substeps', state.substeps, (v) => `${v}`],
        ['gamma', state.gamma_n, (v) => v.toFixed(3)],
        ['coulomb', state.qp_force, (v) => v.toFixed(1)],
        ['electron', state.qe, (v) => v.toFixed(2)],
        ['mag', state.B0, (v) => v.toFixed(2)],
        ['exposure', state.exposure, (v) => v.toFixed(2)],
        ['rings', state.ringGain, (v) => v.toFixed(2)],
        ['ripples', state.rippleGain, (v) => v.toFixed(2)],
    ];
    for (const [id, val, fmt] of pairs) {
        const el = document.getElementById(`slider-${id}`);
        const lbl = document.getElementById(`val-${id}`);
        if (el) el.value = val;
        if (lbl) lbl.textContent = fmt(val);
    }
}

function bindUI() {
    document.querySelectorAll('[data-preset]').forEach((b) => {
        b.addEventListener('click', () => {
            const p = parseInt(b.dataset.preset, 10);
            resetSimulation(p, p === 0 || p === 1);
        });
    });

    document.querySelectorAll('[data-size]').forEach((b) => {
        b.addEventListener('click', () => {
            const Lval = parseInt(b.dataset.size, 10);
            if (Lval === state.L) return;
            state.L = Lval;
            state.substeps = Lval >= 1536 ? 3 : (Lval >= 1024 ? (backend.isMobileDefault ? 3 : 5) : (Lval <= 256 ? 6 : 4));
            backend.allocate(Lval);
            updateSizeButtons();
            resetSimulation(state.preset, false);
        });
    });

    document.getElementById('btn-snow').addEventListener('click', () => resetSimulation(0, true));

    const pauseBtn = document.getElementById('btn-pause');
    const togglePause = () => {
        state.paused = !state.paused;
        pauseBtn.textContent = state.paused ? '▶' : '⏸';
        pauseBtn.classList.toggle('active', state.paused);
        updateTopLine();
    };
    pauseBtn.addEventListener('click', togglePause);

    // Touch-friendly Brush button: tap toggles drop mode, cycle pill switches particle type!
    const brushBtn = document.getElementById('btn-brush');
    const brushNext = document.getElementById('btn-brush-next');
    const updateBrushLabel = () => {
        brushBtn.textContent = BRUSH_MODES[state.brushMode].label;
        brushBtn.classList.toggle('active', state.paintActive);
        canvas.style.cursor = state.paintActive ? 'crosshair' : 'grab';
    };
    brushBtn.addEventListener('click', () => {
        state.paintActive = !state.paintActive;
        updateBrushLabel();
    });
    brushNext.addEventListener('click', () => {
        state.brushMode = (state.brushMode + 1) % BRUSH_MODES.length;
        state.paintActive = true;
        updateBrushLabel();
    });
    brushBtn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        state.brushMode = (state.brushMode + 1) % BRUSH_MODES.length;
        state.paintActive = true;
        updateBrushLabel();
    });

    const drawer = document.getElementById('settings-drawer');
    const gearBtn = document.getElementById('btn-gear');
    const helpDrawer = document.getElementById('help-drawer');
    const helpBtn = document.getElementById('btn-help');
    gearBtn.addEventListener('click', () => {
        const willOpen = !drawer.classList.contains('open');
        drawer.classList.toggle('open', willOpen);
        gearBtn.classList.toggle('active', willOpen);
        if (willOpen && helpDrawer) {
            helpDrawer.classList.remove('open');
            helpBtn.classList.remove('active');
        }
    });
    if (helpBtn && helpDrawer) {
        helpBtn.addEventListener('click', () => {
            const willOpen = !helpDrawer.classList.contains('open');
            helpDrawer.classList.toggle('open', willOpen);
            helpBtn.classList.toggle('active', willOpen);
            if (willOpen) {
                drawer.classList.remove('open');
                gearBtn.classList.remove('active');
            }
        });
    }

    const bindSlider = (id, fn, fmt) => {
        const el = document.getElementById(`slider-${id}`);
        const lbl = document.getElementById(`val-${id}`);
        if (!el || !lbl) return;
        el.addEventListener('input', () => {
            const v = parseFloat(el.value);
            fn(v);
            lbl.textContent = fmt(v);
        });
    };
    bindSlider('substeps', (v) => { state.substeps = Math.round(v); }, (v) => `${Math.round(v)}`);
    bindSlider('gamma', (v) => { state.gamma_n = v; state.autoQuench = false; }, (v) => v.toFixed(3));
    bindSlider('coulomb', (v) => { state.qp_force = v; }, (v) => v.toFixed(1));
    bindSlider('electron', (v) => { state.qe = v; }, (v) => v.toFixed(2));
    bindSlider('mag', (v) => { state.B0 = v; }, (v) => v.toFixed(2));
    bindSlider('exposure', (v) => { state.exposure = v; }, (v) => v.toFixed(2));
    bindSlider('rings', (v) => { state.ringGain = v; }, (v) => v.toFixed(2));
    bindSlider('ripples', (v) => { state.rippleGain = v; }, (v) => v.toFixed(2));

    document.getElementById('btn-palette').addEventListener('click', (e) => {
        state.palette = 1 - state.palette;
        e.currentTarget.textContent = state.palette === 0 ? 'Palette: Abyss' : 'Palette: Nebula';
    });

    // Multi-touch + Pointer tracking (1-finger pan / tap-drop, 2-finger pinch-zoom!)
    const activePtrs = new Map();
    let pinchLastDist = 0;
    let pinchLastMid = null;

    canvas.addEventListener('pointerdown', (e) => {
        canvas.setPointerCapture(e.pointerId);
        activePtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (activePtrs.size === 2) {
            // Switch cleanly into 2-finger pinch zoom
            view.dragging = false;
            const pts = [...activePtrs.values()];
            pinchLastDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
            pinchLastMid = { x: 0.5 * (pts[0].x + pts[1].x), y: 0.5 * (pts[0].y + pts[1].y) };
            return;
        }

        if (e.button === 2 || e.shiftKey || state.paintActive) {
            triggerBrushAt(e.clientX, e.clientY);
            return;
        }
        view.dragging = true;
        view.lastX = e.clientX;
        view.lastY = e.clientY;
        view.vPanX = 0;
        view.vPanY = 0;
    });

    canvas.addEventListener('pointermove', (e) => {
        if (!activePtrs.has(e.pointerId)) return;
        activePtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (activePtrs.size === 2) {
            const pts = [...activePtrs.values()];
            const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
            const mid = { x: 0.5 * (pts[0].x + pts[1].x), y: 0.5 * (pts[0].y + pts[1].y) };
            const aspect = canvas.width / Math.max(1, canvas.height);

            // Pan with midpoint motion
            if (pinchLastMid) {
                const dx = mid.x - pinchLastMid.x;
                const dy = mid.y - pinchLastMid.y;
                view.panX = ((view.panX - (dx / Math.max(1, window.innerWidth)) * aspect / view.zoom) % 1 + 1) % 1;
                view.panY = ((view.panY + (dy / Math.max(1, window.innerHeight)) / view.zoom) % 1 + 1) % 1;
            }
            // Pinch zoom anchored on midpoint!
            if (pinchLastDist > 8 && dist > 8) {
                const sx = mid.x / Math.max(1, window.innerWidth);
                const sy = 1.0 - mid.y / Math.max(1, window.innerHeight);
                const cx = (sx - 0.5) * aspect;
                const cy = sy - 0.5;
                const newZoom = Math.max(0.55, Math.min(14.0, view.zoom * (dist / pinchLastDist)));
                view.panX = ((view.panX + cx * (1.0 / view.zoom - 1.0 / newZoom)) % 1 + 1) % 1;
                view.panY = ((view.panY + cy * (1.0 / view.zoom - 1.0 / newZoom)) % 1 + 1) % 1;
                view.zoom = newZoom;
                view.targetZoom = newZoom;
                updateTopLine();
            }
            pinchLastDist = dist;
            pinchLastMid = mid;
            return;
        }

        if (!view.dragging) return;
        const dx = e.clientX - view.lastX;
        const dy = e.clientY - view.lastY;
        view.lastX = e.clientX;
        view.lastY = e.clientY;

        const aspect = canvas.width / Math.max(1, canvas.height);
        const du = -(dx / Math.max(1, window.innerWidth)) * aspect / view.zoom;
        const dv = (dy / Math.max(1, window.innerHeight)) / view.zoom;
        view.panX = ((view.panX + du) % 1 + 1) % 1;
        view.panY = ((view.panY + dv) % 1 + 1) % 1;
        view.vPanX = du * 0.72;
        view.vPanY = dv * 0.72;
    });

    const endPtr = (e) => {
        activePtrs.delete(e.pointerId);
        if (activePtrs.size < 2) {
            pinchLastDist = 0;
            pinchLastMid = null;
        }
        if (activePtrs.size === 0) view.dragging = false;
    };
    canvas.addEventListener('pointerup', endPtr);
    canvas.addEventListener('pointercancel', endPtr);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const aspect = canvas.width / Math.max(1, canvas.height);
        const sx = e.clientX / Math.max(1, window.innerWidth);
        const sy = 1.0 - e.clientY / Math.max(1, window.innerHeight);
        const cx = (sx - 0.5) * aspect;
        const cy = sy - 0.5;

        const factor = Math.exp(-e.deltaY * 0.0014);
        const newZoom = Math.max(0.55, Math.min(14.0, view.targetZoom * factor));
        view.panX = ((view.panX + cx * (1.0 / view.zoom - 1.0 / newZoom)) % 1 + 1) % 1;
        view.panY = ((view.panY + cy * (1.0 / view.zoom - 1.0 / newZoom)) % 1 + 1) % 1;
        view.targetZoom = newZoom;
        view.zoom = newZoom;
        updateTopLine();
    }, { passive: false });

    canvas.addEventListener('dblclick', (e) => {
        const [u, v] = screenToWorldUV(e.clientX, e.clientY);
        view.panX = u;
        view.panY = v;
        view.targetZoom = view.zoom > 5.0 ? 1.2 : Math.min(12.0, view.zoom * 2.4);
    });

    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('keydown', (e) => {
        if (e.target.tagName === 'INPUT') return;
        if (e.code === 'Space') { e.preventDefault(); togglePause(); }
        else if (e.key === 's' || e.key === 'S') { resetSimulation(0, true); }
        else if (e.key === 'h' || e.key === 'H') { document.body.classList.toggle('cinema'); }
        else if (e.key === 'b' || e.key === 'B') {
            state.brushMode = (state.brushMode + 1) % BRUSH_MODES.length;
            state.paintActive = true;
            updateBrushLabel();
        }
        else if (e.key === 'Escape') {
            state.paintActive = false;
            drawer.classList.remove('open');
            gearBtn.classList.remove('active');
            if (helpDrawer) helpDrawer.classList.remove('open');
            if (helpBtn) helpBtn.classList.remove('active');
            updateBrushLabel();
        }
        else if (e.key >= '1' && e.key <= '4') {
            const p = parseInt(e.key, 10) - 1;
            resetSimulation(p, p === 0 || p === 1);
        }
    });
}

(async function boot() {
    try {
        canvas = document.getElementById('cosmos-canvas');
        resizeCanvas();

        // Try WebGPU first; automatically fall back to universal WebGL2 MRT (iPhone / Android / HTTP LAN)!
        try {
            backend = await tryCreateWebGPUBackend(canvas);
        } catch (gpuErr) {
            console.warn('WebGPU unavailable, falling back to WebGL2:', gpuErr);
            backend = null;
        }
        if (!backend) {
            backend = createWebGL2Backend(canvas);
        }

        // Smart default resolution: 512^2 (262k, silky 60 FPS) on phones/WebGL2; 1024^2 (1.05M) on desktop WebGPU!
        if (backend.isMobileDefault || isCompactScreen()) {
            state.L = 512;
            state.substeps = 4;
        } else {
            state.L = 1024;
            state.substeps = 5;
        }

        backend.allocate(state.L);
        updateSizeButtons();
        bindUI();
        resetSimulation(0, false);
        requestAnimationFrame(frame);
    } catch (err) {
        console.error(err);
        showError('GPU Initialization Failed', String(err.message || err));
    }
})();

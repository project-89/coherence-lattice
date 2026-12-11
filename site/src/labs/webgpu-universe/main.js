import {
    INIT_WGSL,
    PHOTON_INJECT_WGSL,
    HEX_PASS_WGSL,
    SITE_STEP_WGSL,
    PACK_VOLUME_WGSL,
    REDUCE_SLICE_WGSL,
    REDUCE_FINAL_WGSL,
    RAYMARCH_WGSL,
} from './shaders.js';

// ============================================================================
// 3D Diamond Crystal WebGPU Universe Engine
// Exact SU(2) Chair-Hexagon Skyrmions + Live Sakharov Gravity + Curved Photons
// ============================================================================

const PRESET_NAMES = [
    'Cosmic Snow (Big Bang)',
    'Helium-4 Cube Fusion',
    'Binary GW Merger',
    'Matter / Antimatter',
    'Nuclear Soup',
];

const state = {
    M: 32,              // 24 (110k), 32 (262k), 48 (885k), 56 (1.40M), 64 (2.10M)
    preset: 0,
    seed: 1337,
    paused: false,
    substeps: 6,
    dt: 0.012,
    k_hex: 14.0,
    m_pi2: 0.45,
    gamma: 1.45,
    autoQuench: true,
    grav_G: 1.25,
    sigma0: 55.0,
    photonDamp: 0.018,
    quenchBias: 0.16,

    // Visual layers
    layerMatter: 1.0,
    layerGrav: 1.0,
    layerWave: 0.85,
    layerPhoton: 1.2,
    showBox: true,
    exposure: 1.22,
    sliceZ: 1.0,
    isoGloss: 0.85,

    // Runtime counters
    stepCount: 0,
    frameCount: 0,
    simTime: 0.0,
    fps: 0.0,
    oscStepsPerSec: 0.0,

    // Live telemetry readback
    stats: {
        q_net: 0,
        q_pos: 0,
        q_neg: 0,
        wave_e: 0,
        phi_mean: 0,
        phi_min: 0,
        grav_src_mean: 0,
        max_rho: 0,
    },
};

// Camera spherical orbit with fluid inertia
const cam = {
    theta: 0.62,
    phi: 0.46,
    dist: 1.92,
    target: [0, 0, 0],
    vTheta: 0,
    vPhi: 0,
    vDist: 0,
    autoOrbit: true,
    dragging: false,
    panning: false,
    lastX: 0,
    lastY: 0,
};

let device = null;
let context = null;
let canvas = null;
let canvasFormat = null;
let pipelines = null;
let res = null; // resolution-dependent GPU buffers & bind groups
let ping = 0;   // ping-pong buffer selector (0 or 1)
let readbackPending = false;
let pendingPhoton = null;
let photonShotIndex = 0;

// Performance timing
let lastFpsTime = performance.now();
let framesSinceFps = 0;
let substepsSinceFps = 0;

function showError(title, detail) {
    const el = document.getElementById('error-overlay');
    document.getElementById('error-title').textContent = title;
    document.getElementById('error-detail').textContent = detail;
    el.classList.remove('hidden');
}

function fmtInt(n) {
    return Math.round(n).toLocaleString('en-US');
}

function fmtRate(oscSteps) {
    if (oscSteps >= 1e9) return `${(oscSteps / 1e9).toFixed(2)}B /s`;
    if (oscSteps >= 1e6) return `${(oscSteps / 1e6).toFixed(1)}M /s`;
    if (oscSteps >= 1e3) return `${(oscSteps / 1e3).toFixed(0)}k /s`;
    return `${Math.round(oscSteps)} /s`;
}

// ============================================================================
// WebGPU Initialization & Pipeline Compilation
// ============================================================================
async function initWebGPU() {
    if (!navigator.gpu) {
        showError(
            'WebGPU Not Available',
            'This real-time 3D diamond crystal simulation requires WebGPU (Chrome 113+, Edge 113+, or Safari 18+ with hardware acceleration enabled).'
        );
        return false;
    }

    const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter) {
        showError('No WebGPU Adapter Found', 'Your browser could not acquire a hardware WebGPU adapter.');
        return false;
    }

    // Request higher storage buffer limits if supported (at M=64, max buffer is 100.6 MB < 128 MB default!)
    const desiredStorage = Math.min(adapter.limits.maxStorageBufferBindingSize, 268435456);
    const desiredBuffer = Math.min(adapter.limits.maxBufferSize, 536870912);

    device = await adapter.requestDevice({
        requiredLimits: {
            maxStorageBufferBindingSize: desiredStorage,
            maxBufferSize: desiredBuffer,
        },
    });

    device.lost.then((info) => {
        showError('WebGPU Device Lost', info.message || 'The GPU device was reset.');
    });

    canvas = document.getElementById('gpu-canvas');
    context = canvas.getContext('webgpu');
    canvasFormat = navigator.gpu.getPreferredCanvasFormat();
    resizeCanvas();

    // Compile all shaders with validation error reporting
    async function makeModule(label, code) {
        const mod = device.createShaderModule({ label, code });
        const info = await mod.getCompilationInfo();
        const errs = info.messages.filter((m) => m.type === 'error');
        if (errs.length > 0) {
            const msg = errs.map((e) => `L${e.lineNum}:${e.linePos} ${e.message}`).join('\n');
            throw new Error(`WGSL compile error in ${label}:\n${msg}`);
        }
        return mod;
    }

    const [
        mInit, mPhoton, mHex, mStep, mPack, mRedSlice, mRedFinal, mRay
    ] = await Promise.all([
        makeModule('INIT', INIT_WGSL),
        makeModule('PHOTON', PHOTON_INJECT_WGSL),
        makeModule('HEX_PASS', HEX_PASS_WGSL),
        makeModule('SITE_STEP', SITE_STEP_WGSL),
        makeModule('PACK_VOLUME', PACK_VOLUME_WGSL),
        makeModule('REDUCE_SLICE', REDUCE_SLICE_WGSL),
        makeModule('REDUCE_FINAL', REDUCE_FINAL_WGSL),
        makeModule('RAYMARCH', RAYMARCH_WGSL),
    ]);

    pipelines = {
        init: device.createComputePipeline({ layout: 'auto', compute: { module: mInit, entryPoint: 'main' } }),
        photon: device.createComputePipeline({ layout: 'auto', compute: { module: mPhoton, entryPoint: 'main' } }),
        hex: device.createComputePipeline({ layout: 'auto', compute: { module: mHex, entryPoint: 'main' } }),
        step: device.createComputePipeline({ layout: 'auto', compute: { module: mStep, entryPoint: 'main' } }),
        pack: device.createComputePipeline({ layout: 'auto', compute: { module: mPack, entryPoint: 'main' } }),
        redSlice: device.createComputePipeline({ layout: 'auto', compute: { module: mRedSlice, entryPoint: 'main' } }),
        redFinal: device.createComputePipeline({ layout: 'auto', compute: { module: mRedFinal, entryPoint: 'main' } }),
        raymarch: device.createRenderPipeline({
            layout: 'auto',
            vertex: { module: mRay, entryPoint: 'vs_main' },
            fragment: {
                module: mRay,
                entryPoint: 'fs_main',
                targets: [{ format: canvasFormat }],
            },
            primitive: { topology: 'triangle-list' },
        }),
        sampler: device.createSampler({
            magFilter: 'linear',
            minFilter: 'linear',
            mipmapFilter: 'nearest',
            addressModeU: 'repeat',
            addressModeV: 'repeat',
            addressModeW: 'repeat',
        }),
    };

    // Disable scale options if device maxStorageBufferBindingSize is too small (SiteState = 48 bytes * 8 * M^3)
    const maxS = device.limits.maxStorageBufferBindingSize;
    document.querySelectorAll('[data-scale]').forEach((btn) => {
        const mVal = parseInt(btn.dataset.scale, 10);
        const stateBytes = 8 * mVal * mVal * mVal * 48;
        if (stateBytes > maxS) {
            btn.disabled = true;
            btn.title = `Requires ${(stateBytes / 1e6).toFixed(0)} MB binding (GPU limit ${(maxS / 1e6).toFixed(0)} MB)`;
        }
    });

    return true;
}

function resizeCanvas() {
    if (!canvas || !context || !device) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const w = Math.max(1, Math.floor(window.innerWidth * dpr));
    const h = Math.max(1, Math.floor(window.innerHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
    }
    context.configure({
        device,
        format: canvasFormat,
        alphaMode: 'opaque',
    });
}

// ============================================================================
// Resolution-Dependent GPU Resource Allocation (110k -> 2.1M Oscillators!)
// ============================================================================
function destroyResources() {
    if (!res) return;
    res.STATE[0].destroy(); res.STATE[1].destroy();
    res.OBS.destroy();
    res.HEX_G0.destroy(); res.HEX_G1.destroy(); res.HEX_G2.destroy();
    res.sliceStats.destroy();
    res.globalStats.destroy();
    res.readbackBuf.destroy();
    res.simUniform.destroy();
    res.renderUniform.destroy();
    res.volTex.destroy();
    res = null;
}

function allocateResources(M) {
    destroyResources();
    state.M = M;
    ping = 0;
    readbackPending = false;

    const N = 8 * M * M * M;
    const H = 16 * M * M * M;
    const stateBytes = N * 48; // SiteState = 3 x vec4<f32> = 48 bytes (100.6 MB at M = 64!)
    const obsBytes = N * 16;
    const hexBytes = H * 16;

    const makeStorage = (label, size, extra = 0) =>
        device.createBuffer({
            label,
            size,
            usage: GPUBufferUsage.STORAGE | extra,
        });

    const STATE = [makeStorage('STATE0', stateBytes), makeStorage('STATE1', stateBytes)];
    const OBS = makeStorage('OBS', obsBytes);

    const HEX_G0 = makeStorage('HEX_G0', hexBytes);
    const HEX_G1 = makeStorage('HEX_G1', hexBytes);
    const HEX_G2 = makeStorage('HEX_G2', hexBytes);

    const sliceStats = makeStorage('sliceStats', M * 32);
    const globalStats = makeStorage('globalStats', 32, GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST);
    const readbackBuf = device.createBuffer({
        label: 'readbackBuf',
        size: 32,
        usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
    });

    const simUniform = device.createBuffer({
        label: 'simUniform',
        size: 80,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });

    const renderUniform = device.createBuffer({
        label: 'renderUniform',
        size: 96,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });

    const volDim = 2 * M;
    const volTex = device.createTexture({
        label: 'volTex',
        size: [volDim, volDim, volDim],
        format: 'rgba16float',
        dimension: '3d',
        usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING,
    });
    const volView = volTex.createView();

    // Create bind groups for both ping-pong directions (0 -> 1 and 1 -> 0), <= 7 storage buffers per stage!
    const bgInit = [0, 1].map((p) =>
        device.createBindGroup({
            layout: pipelines.init.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: simUniform } },
                { binding: 1, resource: { buffer: STATE[p] } },
                { binding: 2, resource: { buffer: OBS } },
            ],
        })
    );

    const bgPhoton = [0, 1].map((p) =>
        device.createBindGroup({
            layout: pipelines.photon.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: simUniform } },
                { binding: 1, resource: { buffer: STATE[p] } },
            ],
        })
    );

    const bgHex = [0, 1].map((p) =>
        device.createBindGroup({
            layout: pipelines.hex.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: simUniform } },
                { binding: 1, resource: { buffer: STATE[p] } },
                { binding: 2, resource: { buffer: HEX_G0 } },
                { binding: 3, resource: { buffer: HEX_G1 } },
                { binding: 4, resource: { buffer: HEX_G2 } },
            ],
        })
    );

    const bgStep = [0, 1].map((p) => {
        const q = 1 - p;
        return device.createBindGroup({
            layout: pipelines.step.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: simUniform } },
                { binding: 1, resource: { buffer: STATE[p] } },
                { binding: 2, resource: { buffer: HEX_G0 } },
                { binding: 3, resource: { buffer: HEX_G1 } },
                { binding: 4, resource: { buffer: HEX_G2 } },
                { binding: 5, resource: { buffer: globalStats } },
                { binding: 6, resource: { buffer: STATE[q] } },
                { binding: 7, resource: { buffer: OBS } },
            ],
        });
    });

    const bgPack = device.createBindGroup({
        layout: pipelines.pack.getBindGroupLayout(0),
        entries: [
            { binding: 0, resource: { buffer: simUniform } },
            { binding: 1, resource: { buffer: OBS } },
            { binding: 2, resource: volView },
        ],
    });

    const bgRedSlice = [0, 1].map((p) =>
        device.createBindGroup({
            layout: pipelines.redSlice.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: simUniform } },
                { binding: 1, resource: { buffer: OBS } },
                { binding: 2, resource: { buffer: STATE[p] } },
                { binding: 3, resource: { buffer: sliceStats } },
            ],
        })
    );

    const bgRedFinal = device.createBindGroup({
        layout: pipelines.redFinal.getBindGroupLayout(0),
        entries: [
            { binding: 0, resource: { buffer: simUniform } },
            { binding: 1, resource: { buffer: sliceStats } },
            { binding: 2, resource: { buffer: globalStats } },
        ],
    });

    const bgRay = device.createBindGroup({
        layout: pipelines.raymarch.getBindGroupLayout(0),
        entries: [
            { binding: 0, resource: { buffer: renderUniform } },
            { binding: 1, resource: volView },
            { binding: 2, resource: pipelines.sampler },
        ],
    });

    res = {
        M, N, H, volDim,
        STATE, OBS, HEX_G0, HEX_G1, HEX_G2,
        sliceStats, globalStats, readbackBuf,
        simUniform, renderUniform, volTex, volView,
        bgInit, bgPhoton, bgHex, bgStep, bgPack, bgRedSlice, bgRedFinal, bgRay,
    };

    // Update static oscillator readout
    document.getElementById('hud-osc').textContent = fmtInt(N);
    document.getElementById('hud-hex').textContent = `${fmtInt(H)} hexes · ${M}³ cells`;
    updateScaleButtons();
}

// ============================================================================
// Uniform Writers & Simulation Actions
// ============================================================================
const simBufArr = new ArrayBuffer(80);
const simU32 = new Uint32Array(simBufArr);
const simF32 = new Float32Array(simBufArr);

function writeSimUniform(isObsStep, photonCfg = null) {
    simU32[0] = state.M;
    simU32[1] = state.preset;
    simU32[2] = state.seed >>> 0;
    simU32[3] = isObsStep ? 1 : 0;

    simF32[4] = state.dt;
    simF32[5] = state.k_hex;
    simF32[6] = state.m_pi2;
    simF32[7] = state.gamma;

    simF32[8] = state.grav_G;
    simF32[9] = state.sigma0;
    simF32[10] = state.photonDamp;
    simF32[11] = state.quenchBias;

    if (photonCfg) {
        simF32[12] = photonCfg.pos[0];
        simF32[13] = photonCfg.pos[1];
        simF32[14] = photonCfg.pos[2];
        simF32[15] = photonCfg.rad;
        simF32[16] = photonCfg.k[0];
        simF32[17] = photonCfg.k[1];
        simF32[18] = photonCfg.k[2];
        simF32[19] = photonCfg.amp;
    } else {
        simF32[12] = 0; simF32[13] = 0; simF32[14] = 0; simF32[15] = 1;
        simF32[16] = 0; simF32[17] = 0; simF32[18] = 0; simF32[19] = 0;
    }
    device.queue.writeBuffer(res.simUniform, 0, simBufArr);
}

function resetSimulation(presetIdx = state.preset, newSeed = false) {
    state.preset = presetIdx;
    if (newSeed) {
        state.seed = (state.seed * 1664525 + 1013904223) >>> 0;
    }
    state.stepCount = 0;
    state.simTime = 0.0;
    ping = 0;

    // Preset-appropriate initial quench / physics tuning (all pure physics!)
    if (presetIdx === 0) {
        // Cosmic Snow: starts with Kibble-Zurek cooling quench, smoothly cools to gamma = 0!
        state.autoQuench = true;
        state.gamma = 1.45;
        state.grav_G = 1.25;
        state.m_pi2 = 0.45;
    } else if (presetIdx === 1) {
        // Helium-4 Fusion: gentle cooling lets 4 nucleons radiate binding energy into a crisp cube!
        state.autoQuench = true;
        state.gamma = 0.28;
        state.grav_G = 1.35;
        state.m_pi2 = 0.45;
    } else if (presetIdx === 2) {
        // Binary GW Merger: pure conservative orbit + live gravity!
        state.autoQuench = false;
        state.gamma = 0.0;
        state.grav_G = 1.65;
        state.m_pi2 = 0.45;
    } else if (presetIdx === 3) {
        // Matter/Antimatter Collider: pure conservative annihilation fireball!
        state.autoQuench = false;
        state.gamma = 0.0;
        state.grav_G = 1.15;
        state.m_pi2 = 0.45;
    } else {
        // Nuclear Soup: gentle cooling -> long-lived clustering & fusion!
        state.autoQuench = true;
        state.gamma = 0.32;
        state.grav_G = 1.45;
        state.m_pi2 = 0.45;
    }

    syncSlidersFromState();
    updatePresetButtons();

    // Clear globalStats to zero before init
    device.queue.writeBuffer(res.globalStats, 0, new Float32Array(8));

    const M = res.M;
    writeSimUniform(true);
    const enc = device.createCommandEncoder();

    // 1. Run GPU initializer into slot 0
    {
        const pass = enc.beginComputePass();
        pass.setPipeline(pipelines.init);
        pass.setBindGroup(0, res.bgInit[0]);
        pass.dispatchWorkgroups(M, M >> 2, M >> 1);
        pass.end();
    }

    // 2. Run 1 tiny warmup step (0 -> 1) so OBS, volTex, and globalStats are 100% populated immediately!
    {
        const pass = enc.beginComputePass();
        pass.setPipeline(pipelines.hex);
        pass.setBindGroup(0, res.bgHex[0]);
        pass.dispatchWorkgroups(M, M >> 1, M >> 1);

        pass.setPipeline(pipelines.step);
        pass.setBindGroup(0, res.bgStep[0]);
        pass.dispatchWorkgroups(M, M >> 2, M >> 1);

        pass.setPipeline(pipelines.pack);
        pass.setBindGroup(0, res.bgPack);
        pass.dispatchWorkgroups(M >> 1, M >> 1, M >> 1);

        pass.setPipeline(pipelines.redSlice);
        pass.setBindGroup(0, res.bgRedSlice[1]);
        pass.dispatchWorkgroups(M, 1, 1);

        pass.setPipeline(pipelines.redFinal);
        pass.setBindGroup(0, res.bgRedFinal);
        pass.dispatchWorkgroups(1, 1, 1);
        pass.end();
    }
    device.queue.submit([enc.finish()]);
    ping = 1;
}

function firePhoton() {
    const L = 4.0 * state.M;
    // Alternate crisp grazing impact parameters around the center so you watch Einstein lensing bend the pulse!
    const angle = (photonShotIndex * 1.15) % (Math.PI * 2);
    photonShotIndex += 1;
    const dir = [Math.cos(angle), Math.sin(angle) * 0.72, Math.sin(angle * 0.5) * 0.45];
    const dlen = Math.hypot(dir[0], dir[1], dir[2]);
    const dx = dir[0] / dlen, dy = dir[1] / dlen, dz = dir[2] / dlen;
    // Perpendicular offset (grazing impact parameter ~ 0.10 L)
    let px = -dy, py = dx, pz = 0;
    const plen = Math.hypot(px, py, pz) || 1;
    px /= plen; py /= plen;

    const startDist = 0.36 * L;
    const impact = 0.085 * L;
    const pos = [
        0.5 * L - dx * startDist + px * impact,
        0.5 * L - dy * startDist + py * impact,
        0.5 * L - dz * startDist + pz * impact,
    ];
    const kmag = 0.55; // clean diamond acoustic wavepacket (wavelength ~ 11 lattice units)
    pendingPhoton = {
        pos,
        rad: Math.max(4.5, 0.055 * L),
        k: [dx * kmag, dy * kmag, dz * kmag],
        amp: 1.45,
    };

    // Subtle button flash
    const btn = document.getElementById('btn-photon');
    if (btn) {
        btn.classList.add('flash');
        setTimeout(() => btn.classList.remove('flash'), 260);
    }
}

// ============================================================================
// Camera Math & Render Uniform Upload
// ============================================================================
const renderArr = new Float32Array(24); // 96 bytes = 6 vec4<f32>

function updateCameraAndRenderUniform(dtSec, nowSec) {
    if (cam.autoOrbit && !cam.dragging && !cam.panning) {
        cam.theta += 0.14 * dtSec;
    }
    cam.theta += cam.vTheta;
    cam.phi = Math.max(-1.42, Math.min(1.42, cam.phi + cam.vPhi));
    cam.dist = Math.max(0.72, Math.min(3.6, cam.dist + cam.vDist));

    const decay = Math.exp(-9.0 * dtSec);
    cam.vTheta *= decay;
    cam.vPhi *= decay;
    cam.vDist *= decay;

    const cp = Math.cos(cam.phi), sp = Math.sin(cam.phi);
    const ct = Math.cos(cam.theta), st = Math.sin(cam.theta);

    const posX = cam.target[0] + cam.dist * cp * ct;
    const posY = cam.target[1] + cam.dist * sp;
    const posZ = cam.target[2] + cam.dist * cp * st;

    // Forward vector toward target
    let fx = cam.target[0] - posX;
    let fy = cam.target[1] - posY;
    let fz = cam.target[2] - posZ;
    const fl = Math.hypot(fx, fy, fz) || 1;
    fx /= fl; fy /= fl; fz /= fl;

    // Right = normalize(cross(fwd, worldUp(0,1,0)))
    let rx = -fz, ry = 0, rz = fx;
    const rl = Math.hypot(rx, ry, rz) || 1;
    rx /= rl; rz /= rl;

    // Up = cross(right, fwd)
    const ux = ry * fz - rz * fy;
    const uy = rz * fx - rx * fz;
    const uz = rx * fy - ry * fx;

    const aspect = canvas.width / Math.max(1, canvas.height);
    const fovTan = Math.tan((42.0 * Math.PI) / 360.0);

    // cam_pos (xyz, fov_tan)
    renderArr[0] = posX; renderArr[1] = posY; renderArr[2] = posZ; renderArr[3] = fovTan;
    // cam_right (xyz, aspect)
    renderArr[4] = rx; renderArr[5] = ry; renderArr[6] = rz; renderArr[7] = aspect;
    // cam_up (xyz, time)
    renderArr[8] = ux; renderArr[9] = uy; renderArr[10] = uz; renderArr[11] = nowSec;
    // cam_fwd (xyz, vol_dim)
    renderArr[12] = fx; renderArr[13] = fy; renderArr[14] = fz; renderArr[15] = res.volDim;
    // layers (matter, grav, wave, photon)
    renderArr[16] = state.layerMatter;
    renderArr[17] = state.layerGrav;
    renderArr[18] = state.layerWave;
    renderArr[19] = state.layerPhoton;
    // visuals (exposure, box_wire, slice_z, iso_gloss)
    renderArr[20] = state.exposure;
    renderArr[21] = state.showBox ? 1.0 : 0.0;
    renderArr[22] = state.sliceZ;
    renderArr[23] = state.isoGloss;

    device.queue.writeBuffer(res.renderUniform, 0, renderArr);
}

// ============================================================================
// Main Real-Time Frame Loop (100% GPU-Resident Closed Loop, Zero Stall!)
// ============================================================================
let lastFrameTime = performance.now();

function frame(nowMs) {
    requestAnimationFrame(frame);
    if (!device || !res) return;

    const dtSec = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameTime) * 0.001));
    lastFrameTime = nowMs;

    // Auto-Quench cooling curve (Big Bang -> Living Conservative Universe!)
    if (!state.paused && state.autoQuench) {
        if (state.preset === 0) {
            // Smooth Kibble-Zurek quench: strong cooling for steps 0..220, then glides to gamma = 0!
            if (state.stepCount < 160) {
                state.gamma = 1.45;
            } else if (state.stepCount < 380) {
                const u = (state.stepCount - 160) / 220;
                state.gamma = 1.45 * (1.0 - u) * (1.0 - u);
            } else {
                state.gamma = 0.0;
            }
        } else if (state.preset === 1 || state.preset === 4) {
            // Gentle fusion/clustering cooling -> glides to gamma = 0
            if (state.stepCount < 360) {
                const u = state.stepCount / 360;
                state.gamma = (state.preset === 1 ? 0.28 : 0.32) * (1.0 - u);
            } else {
                state.gamma = 0.0;
            }
        }
        const gEl = document.getElementById('slider-gamma');
        if (gEl) gEl.value = state.gamma.toFixed(2);
        const gVal = document.getElementById('val-gamma');
        if (gVal) gVal.textContent = state.gamma.toFixed(2);
    }

    const M = res.M;
    const nSub = state.paused ? 0 : state.substeps;
    // Write SimParams ONCE before encoding so PHOTON_INJECT and SITE_STEP never clobber each other!
    if (pendingPhoton || nSub > 0) {
        writeSimUniform(true, pendingPhoton);
    }

    const enc = device.createCommandEncoder();

    // Inject acoustic photon pulse if user clicked "Fire Photon"
    if (pendingPhoton) {
        const pPass = enc.beginComputePass();
        pPass.setPipeline(pipelines.photon);
        pPass.setBindGroup(0, res.bgPhoton[ping]);
        pPass.dispatchWorkgroups(M, M >> 2, M >> 1);
        pPass.end();
        pendingPhoton = null;
    }

    // Run physics substeps
    if (nSub > 0) {
        const cPass = enc.beginComputePass();
        for (let s = 0; s < nSub; s++) {
            cPass.setPipeline(pipelines.hex);
            cPass.setBindGroup(0, res.bgHex[ping]);
            cPass.dispatchWorkgroups(M, M >> 1, M >> 1);

            cPass.setPipeline(pipelines.step);
            cPass.setBindGroup(0, res.bgStep[ping]);
            cPass.dispatchWorkgroups(M, M >> 2, M >> 1);

            ping = 1 - ping;
            state.stepCount += 1;
            state.simTime += state.dt;
        }

        // Pack (2M)^3 rgba16float 3D volume texture ONCE per frame
        cPass.setPipeline(pipelines.pack);
        cPass.setBindGroup(0, res.bgPack);
        cPass.dispatchWorkgroups(M >> 1, M >> 1, M >> 1);

        // Exact GPU tree reduction ONCE per frame (updates globalStats.phi_mean & grav_src_mean on GPU!)
        cPass.setPipeline(pipelines.redSlice);
        cPass.setBindGroup(0, res.bgRedSlice[ping]);
        cPass.dispatchWorkgroups(M, 1, 1);

        cPass.setPipeline(pipelines.redFinal);
        cPass.setBindGroup(0, res.bgRedFinal);
        cPass.dispatchWorkgroups(1, 1, 1);
        cPass.end();

        substepsSinceFps += nSub;
    }

    // Asynchronous 32-byte telemetry readback every 8 frames (zero pipeline stall!)
    const doReadback = !readbackPending && (state.frameCount % 8 === 0);
    if (doReadback) {
        enc.copyBufferToBuffer(res.globalStats, 0, res.readbackBuf, 0, 32);
    }

    // Direct-GPU 3D Volumetric + Glossy Isosurface Raymarcher pass
    updateCameraAndRenderUniform(dtSec, nowMs * 0.001);
    const texView = context.getCurrentTexture().createView();
    const rPass = enc.beginRenderPass({
        colorAttachments: [{
            view: texView,
            loadOp: 'clear',
            storeOp: 'store',
            clearValue: { r: 0.008, g: 0.012, b: 0.025, a: 1.0 },
        }],
    });
    rPass.setPipeline(pipelines.raymarch);
    rPass.setBindGroup(0, res.bgRay);
    rPass.draw(3, 1, 0, 0);
    rPass.end();

    device.queue.submit([enc.finish()]);

    if (doReadback) {
        readbackPending = true;
        const targetBuf = res.readbackBuf;
        targetBuf.mapAsync(GPUMapMode.READ).then(() => {
            if (!res || res.readbackBuf !== targetBuf) return;
            const view = new Float32Array(targetBuf.getMappedRange());
            state.stats.q_net = view[0];
            state.stats.q_pos = view[1];
            state.stats.q_neg = view[2];
            state.stats.wave_e = view[3];
            state.stats.phi_mean = view[4];
            state.stats.phi_min = view[5];
            state.stats.grav_src_mean = view[6];
            state.stats.max_rho = view[7];
            targetBuf.unmap();
            readbackPending = false;
            updateTelemetryHUD();
        }).catch(() => {
            readbackPending = false;
        });
    }

    // Update FPS & oscillator throughput every 350 ms
    state.frameCount += 1;
    framesSinceFps += 1;
    const elapsed = nowMs - lastFpsTime;
    if (elapsed >= 350) {
        state.fps = (framesSinceFps * 1000) / elapsed;
        state.oscStepsPerSec = (substepsSinceFps * res.N * 1000) / elapsed;
        lastFpsTime = nowMs;
        framesSinceFps = 0;
        substepsSinceFps = 0;
        document.getElementById('hud-fps').textContent = `${state.fps.toFixed(0)} FPS`;
        document.getElementById('hud-rate').textContent = fmtRate(state.oscStepsPerSec);
    }
}

function updateTelemetryHUD() {
    const s = state.stats;
    document.getElementById('hud-qnet').textContent = `${s.q_net >= 0 ? '+' : ''}${s.q_net.toFixed(2)}`;
    document.getElementById('hud-qpos').textContent = `+${s.q_pos.toFixed(2)}`;
    document.getElementById('hud-qneg').textContent = `-${s.q_neg.toFixed(2)}`;
    document.getElementById('hud-well').textContent = Math.abs(s.phi_min).toFixed(4);
    document.getElementById('hud-wave').textContent = s.wave_e.toFixed(0);
    document.getElementById('hud-time').textContent = `t = ${state.simTime.toFixed(2)}  (${state.stepCount} steps)`;

    const badge = document.getElementById('phase-badge');
    if (state.paused) {
        badge.textContent = 'PAUSED';
        badge.className = 'phase-badge paused';
    } else if (state.gamma > 0.45) {
        badge.textContent = 'KIBBLE–ZUREK QUENCH';
        badge.className = 'phase-badge quench';
    } else if (state.gamma > 0.01) {
        badge.textContent = 'NUCLEAR COOLING';
        badge.className = 'phase-badge cooling';
    } else {
        badge.textContent = 'CONSERVATIVE (γ = 0)';
        badge.className = 'phase-badge live';
    }
}

// ============================================================================
// UI Bindings, Mouse / Touch Camera Orbit & Keyboard Shortcuts
// ============================================================================
function updatePresetButtons() {
    document.querySelectorAll('[data-preset]').forEach((btn) => {
        const idx = parseInt(btn.dataset.preset, 10);
        btn.classList.toggle('active', idx === state.preset);
    });
    const titleEl = document.getElementById('hud-preset');
    if (titleEl) titleEl.textContent = PRESET_NAMES[state.preset];
}

function updateScaleButtons() {
    document.querySelectorAll('[data-scale]').forEach((btn) => {
        const mVal = parseInt(btn.dataset.scale, 10);
        btn.classList.toggle('active', mVal === state.M);
    });
}

function syncSlidersFromState() {
    const map = [
        ['substeps', state.substeps, (v) => `${v}`],
        ['gamma', state.gamma, (v) => v.toFixed(2)],
        ['grav', state.grav_G, (v) => `${v.toFixed(2)}×`],
        ['khex', state.k_hex, (v) => v.toFixed(1)],
        ['mpi', state.m_pi2, (v) => v.toFixed(2)],
        ['dt', state.dt, (v) => v.toFixed(3)],
        ['exposure', state.exposure, (v) => v.toFixed(2)],
        ['gloss', state.isoGloss, (v) => v.toFixed(2)],
        ['slice', state.sliceZ, (v) => `${Math.round(v * 100)}%`],
    ];
    for (const [id, val, fmt] of map) {
        const el = document.getElementById(`slider-${id}`);
        const lbl = document.getElementById(`val-${id}`);
        if (el) el.value = val;
        if (lbl) lbl.textContent = fmt(val);
    }
    const aq = document.getElementById('chk-autoquench');
    if (aq) aq.checked = state.autoQuench;
}

function bindUI() {
    // Preset buttons
    document.querySelectorAll('[data-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const p = parseInt(btn.dataset.preset, 10);
            resetSimulation(p, p === 0 || p === 4);
        });
    });

    // Resolution scale buttons (110k -> 2.1M live oscillators!)
    document.querySelectorAll('[data-scale]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const mVal = parseInt(btn.dataset.scale, 10);
            if (mVal === state.M) return;
            // Smart default substeps for ultra-huge 1.4M..2.1M grids so FPS stays buttery
            if (mVal >= 56 && state.substeps > 3) state.substeps = 3;
            else if (mVal === 48 && state.substeps > 4) state.substeps = 4;
            else if (mVal <= 32 && state.substeps < 6) state.substeps = 6;
            allocateResources(mVal);
            resetSimulation(state.preset, false);
        });
    });

    // Top action buttons
    document.getElementById('btn-snow').addEventListener('click', () => {
        resetSimulation(0, true);
    });
    document.getElementById('btn-photon').addEventListener('click', () => {
        firePhoton();
    });
    const pauseBtn = document.getElementById('btn-pause');
    const togglePause = () => {
        state.paused = !state.paused;
        pauseBtn.textContent = state.paused ? '▶ Play' : '⏸ Pause';
        pauseBtn.classList.toggle('active', state.paused);
        updateTelemetryHUD();
    };
    pauseBtn.addEventListener('click', togglePause);

    // Dock collapse toggle
    const dock = document.getElementById('control-dock');
    const dockBtn = document.getElementById('btn-toggle-dock');
    dockBtn.addEventListener('click', () => {
        dock.classList.toggle('collapsed');
        dockBtn.textContent = dock.classList.contains('collapsed') ? 'Controls ◂' : 'Hide ▸';
    });

    // Sliders
    const bindSlider = (id, onChange, fmt) => {
        const el = document.getElementById(`slider-${id}`);
        const lbl = document.getElementById(`val-${id}`);
        el.addEventListener('input', () => {
            const v = parseFloat(el.value);
            onChange(v);
            lbl.textContent = fmt(v);
        });
    };

    bindSlider('substeps', (v) => { state.substeps = Math.round(v); }, (v) => `${Math.round(v)}`);
    bindSlider('gamma', (v) => {
        state.gamma = v;
        state.autoQuench = false;
        document.getElementById('chk-autoquench').checked = false;
    }, (v) => v.toFixed(2));
    bindSlider('grav', (v) => { state.grav_G = v; }, (v) => `${v.toFixed(2)}×`);
    bindSlider('khex', (v) => { state.k_hex = v; }, (v) => v.toFixed(1));
    bindSlider('mpi', (v) => { state.m_pi2 = v; }, (v) => v.toFixed(2));
    bindSlider('dt', (v) => { state.dt = v; }, (v) => v.toFixed(3));
    bindSlider('exposure', (v) => { state.exposure = v; }, (v) => v.toFixed(2));
    bindSlider('gloss', (v) => { state.isoGloss = v; }, (v) => v.toFixed(2));
    bindSlider('slice', (v) => { state.sliceZ = v; }, (v) => `${Math.round(v * 100)}%`);

    document.getElementById('chk-autoquench').addEventListener('change', (e) => {
        state.autoQuench = e.target.checked;
    });
    document.getElementById('chk-orbit').addEventListener('change', (e) => {
        cam.autoOrbit = e.target.checked;
    });

    // Layer toggle chips
    const bindLayer = (id, getter, setter, onVal) => {
        const el = document.getElementById(id);
        el.addEventListener('click', () => {
            const next = getter() > 0 ? 0 : onVal;
            setter(next);
            el.classList.toggle('active', next > 0);
        });
    };
    bindLayer('layer-matter', () => state.layerMatter, (v) => { state.layerMatter = v; }, 1.0);
    bindLayer('layer-grav', () => state.layerGrav, (v) => { state.layerGrav = v; }, 1.0);
    bindLayer('layer-wave', () => state.layerWave, (v) => { state.layerWave = v; }, 0.85);
    bindLayer('layer-photon', () => state.layerPhoton, (v) => { state.layerPhoton = v; }, 1.2);
    document.getElementById('layer-box').addEventListener('click', (e) => {
        state.showBox = !state.showBox;
        e.currentTarget.classList.toggle('active', state.showBox);
    });

    document.getElementById('btn-reset-cam').addEventListener('click', () => {
        cam.theta = 0.62; cam.phi = 0.46; cam.dist = 1.92;
        cam.target = [0, 0, 0];
        cam.vTheta = 0; cam.vPhi = 0; cam.vDist = 0;
    });

    // Smooth camera orbit / zoom / pan on canvas
    canvas.addEventListener('pointerdown', (e) => {
        canvas.setPointerCapture(e.pointerId);
        cam.lastX = e.clientX;
        cam.lastY = e.clientY;
        if (e.button === 2 || e.shiftKey) {
            cam.panning = true;
        } else {
            cam.dragging = true;
        }
    });
    canvas.addEventListener('pointermove', (e) => {
        if (!cam.dragging && !cam.panning) return;
        const dx = e.clientX - cam.lastX;
        const dy = e.clientY - cam.lastY;
        cam.lastX = e.clientX;
        cam.lastY = e.clientY;
        if (cam.dragging) {
            cam.vTheta += dx * 0.0022;
            cam.vPhi += dy * 0.0022;
        } else if (cam.panning) {
            const scale = cam.dist * 0.0014;
            const rx = renderArr[4], rz = renderArr[6];
            const ux = renderArr[8], uy = renderArr[9], uz = renderArr[10];
            cam.target[0] -= (dx * rx - dy * ux) * scale;
            cam.target[1] += (dy * uy) * scale;
            cam.target[2] -= (dx * rz - dy * uz) * scale;
        }
    });
    const endDrag = () => { cam.dragging = false; cam.panning = false; };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        cam.vDist += e.deltaY * 0.00055 * cam.dist;
    }, { passive: false });
    canvas.addEventListener('dblclick', () => {
        cam.target = [0, 0, 0];
        cam.dist = 1.92;
    });

    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('keydown', (e) => {
        if (e.target.tagName === 'INPUT') return;
        if (e.code === 'Space') { e.preventDefault(); togglePause(); }
        else if (e.key === 's' || e.key === 'S') { resetSimulation(0, true); }
        else if (e.key === 'p' || e.key === 'P') { firePhoton(); }
        else if (e.key === 'r' || e.key === 'R') { resetSimulation(state.preset, false); }
        else if (e.key >= '1' && e.key <= '5') {
            const p = parseInt(e.key, 10) - 1;
            resetSimulation(p, p === 0 || p === 4);
        }
    });
}

// ============================================================================
// Boot!
// ============================================================================
(async function boot() {
    try {
        const ok = await initWebGPU();
        if (!ok) return;
        allocateResources(state.M);
        bindUI();
        resetSimulation(0, false);
        requestAnimationFrame(frame);
    } catch (err) {
        console.error(err);
        showError('WebGPU Initialization Failed', String(err.message || err));
    }
})();

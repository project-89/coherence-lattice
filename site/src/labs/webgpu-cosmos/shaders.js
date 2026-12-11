// Exact 2D Coherence Cosmos (v3 — 4-Law Continuous Field Physics):
//   1. Frictionless Thermal O(3) Baby Skyrmion Nuclei (gamma_n -> 0 conservative chemistry)
//   2. Long-Range Hyperbolic EM Wave Field (A0, PiA) with Gauge-Invariant +Q*E Lorentz Force
//   3. Cubic-Quintic Quantum Electron Solitons psi_e (-g2*|psi|^2 + g4*|psi|^4) -> Free Orbs, Orbitals & H2 Bonds
//   4. Live Out-of-Plane Magnetic Field Bz (packed in V.w) + Exact Work-Free Gyrotropic Rotation (n x v)
//
// Zero AI, Zero Neural Networks, Zero Particle Arrays — 100% Continuous Field Physics.
// Strict Core WebGPU Spec Compliance:
//   - Max storage bindings per stage: 5 (<= 8 guaranteed WebGPU baseline)
//   - Max single buffer size at 1024x1024: 50.3 MB (at 1536x1536: 113.2 MB < 128 MB baseline)
//   - Hardware-filterable rgba16float 2D display textures for silky 1x..14x microscope zoom
//   - Zero const/let dynamic array indexing

export const COSMOS_COMMON_WGSL = /* wgsl */ `
struct SimParams {
    L: u32,
    preset: u32,
    seed: u32,
    step_count: u32,

    dt: f32,
    gamma_n: f32,
    k4: f32,
    m_pi2: f32,

    qp_force: f32,
    qe: f32,
    alpha_p: f32,
    alpha_e: f32,

    cA2: f32,
    kD2: f32,
    gamma_A: f32,
    inv_2me: f32,

    g2: f32,
    mu_e: f32,
    eta_e: f32,
    baryon_bias: f32,

    // 4-Law Cubic-Quintic & Magnetic Coupling (16-byte aligned!)
    mag_nl: vec4<f32>,    // x = g4 (quintic stabilization), y = qB (gyrotropic Lorentz), z = B0 (ambient Bz), w = alpha_B (curl J_e coupling)

    // Interactive brush parameters (used by BRUSH_WGSL)
    brush_pos: vec4<f32>, // x, y in [0, L), z = mode (0=proton, 1=anti, 2=free e-, 3=2p atom, 4=photon), w = radius
};

struct NucState {
    n: vec4<f32>, // xyz = unit S^2 spin vector, w = local topological charge density rho_B
    v: vec4<f32>, // xyz = tangent velocity dn/dt (v · n == 0), w = live out-of-plane magnetic field Bz
};

struct FluxState {
    px: vec4<f32>, // xyz = Phi * (ny x n), w = psi_mid.x (fused RK2 midpoint!)
    py: vec4<f32>, // xyz = Phi * (n x nx), w = psi_mid.y (fused RK2 midpoint!)
    fc: vec4<f32>, // xyz = Phi * (nx x ny), w = rho_B
};

struct GlobalStats {
    q_pos: f32,
    q_neg: f32,
    q_net: f32,
    e_total: f32,
    a0_max: f32,
    psi_max: f32,
    bond_e: f32,
    wave_e: f32,
};

fn wrap_u(x: i32, L: i32) -> u32 {
    var r = x % L;
    if (r < 0) { r += L; }
    return u32(r);
}

fn idx2(x: i32, y: i32, L: u32) -> u32 {
    let Li = i32(L);
    return wrap_u(y, Li) * L + wrap_u(x, Li);
}

fn pcg_u32(v_in: u32) -> u32 {
    let state = v_in * 747796405u + 2891336453u;
    let word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    return (word >> 22u) ^ word;
}

fn rand01(s: u32) -> f32 {
    return f32(pcg_u32(s)) / 4294967295.0;
}

fn randn(s0: u32, s1: u32) -> f32 {
    let u1 = max(1e-6, rand01(s0));
    let u2 = rand01(s1);
    return sqrt(-2.0 * log(u1)) * cos(6.2831853 * u2);
}

fn min_img(d: vec2<f32>, Lf: f32) -> vec2<f32> {
    return d - Lf * round(d / Lf);
}

// Smooth stereographic Skyrmion contribution W = tan(f/2) * exp(i * (chg * theta + phase))
fn sky_stereo(pos: vec2<f32>, center: vec2<f32>, Lf: f32, R_sky: f32, chg: f32, phase: f32) -> vec2<f32> {
    let dr = min_img(pos - center, Lf);
    let r = length(dr) + 1e-3;
    let mag = min(80.0, pow(max(1e-5, R_sky / r), 1.55));
    let th = atan2(dr.y, dr.x) * chg + phase;
    return vec2<f32>(mag * cos(th), mag * sin(th));
}

fn stereo_to_n(W: vec2<f32>) -> vec3<f32> {
    let w2 = dot(W, W);
    let inv = 1.0 / (1.0 + w2);
    return normalize(vec3<f32>(2.0 * W.x * inv, 2.0 * W.y * inv, (1.0 - w2) * inv));
}

// Boost velocity V = -(vel · grad) n for a single Skyrmion (used for orbiting / reacting presets)
fn sky_vel(pos: vec2<f32>, center: vec2<f32>, Lf: f32, R_sky: f32, chg: f32, phase: f32, vel: vec2<f32>) -> vec3<f32> {
    let sp = length(vel);
    if (sp < 1e-5) { return vec3<f32>(0.0); }
    let dir = vel / sp;
    let eps = 0.08;
    let np = stereo_to_n(sky_stereo(pos + eps * dir, center, Lf, R_sky, chg, phase));
    let nm = stereo_to_n(sky_stereo(pos - eps * dir, center, Lf, R_sky, chg, phase));
    return -sp * (np - nm) / (2.0 * eps);
}
`;

// ============================================================================
// SHADER 1: GPU-Side Initializer (4 Rich Pure-Physics Presets!)
// ============================================================================
export const INIT_WGSL = COSMOS_COMMON_WGSL + /* wgsl */ `
@group(0) @binding(0) var<uniform> params: SimParams;
@group(0) @binding(1) var<storage, read_write> N_out: array<NucState>;
@group(0) @binding(2) var<storage, read_write> F_out: array<vec4<f32>>;

@compute @workgroup_size(16, 16)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let L = params.L;
    if (gid.x >= L || gid.y >= L) { return; }

    let idx = gid.y * L + gid.x;
    let Lf = f32(L);
    let pos = vec2<f32>(f32(gid.x) + 0.5, f32(gid.y) + 0.5);
    let center = vec2<f32>(0.5 * Lf, 0.5 * Lf);

    var n = vec3<f32>(0.0, 0.0, 1.0);
    var v = vec3<f32>(0.0);
    var A0 = 0.0;
    var PiA = 0.0;
    var psi = vec2<f32>(0.0, 0.0);
    let B0 = params.mag_nl.z;

    if (params.preset == 0u) {
        // ====================================================================
        // PRESET 0: COSMIC GENESIS (Pure Kibble-Zurek Snow -> Moving Protons, Antiprotons, Atoms & Molecules!)
        // Zero planted nuclei! Cools cleanly to gamma_n = 0.000 frictionless thermal chemistry.
        // ====================================================================
        var acc = vec3<f32>(0.0, 0.0, params.baryon_bias);
        let k_target = max(3.5, Lf / 42.0);
        let k_max = i32(ceil(k_target * 1.65));
        let span = u32(2 * k_max + 1);
        let two_pi_L = 6.2831853 / Lf;
        let n_modes = 60u;
        for (var m = 0u; m < n_modes; m = m + 1u) {
            let b = params.seed * 4099u + m * 977u;
            var kx = i32(pcg_u32(b + 1u) % span) - k_max;
            var ky = i32(pcg_u32(b + 2u) % span) - k_max;
            var k2 = f32(kx * kx + ky * ky);
            if (k2 < 0.5) { kx = 2; k2 = 4.0; }
            let kmag = sqrt(k2);
            let dk = (kmag - k_target) / max(1.5, k_target * 0.42);
            let amp = exp(-0.45 * dk * dk) / sqrt(kmag);
            let arg = (f32(kx) * pos.x + f32(ky) * pos.y) * two_pi_L;

            let w0 = randn(b + 11u, b + 12u) * amp;
            let p0 = rand01(b + 13u) * 6.2831853;
            let w1 = randn(b + 21u, b + 22u) * amp;
            let p1 = rand01(b + 23u) * 6.2831853;
            let w2 = randn(b + 31u, b + 32u) * amp;
            let p2 = rand01(b + 33u) * 6.2831853;

            acc += vec3<f32>(w0 * cos(arg + p0), w1 * cos(arg + p1), w2 * cos(arg + p2));
        }
        let sb = idx * 73u + params.seed * 131071u;
        let noise = vec3<f32>(
            randn(sb + 1u, sb + 2u),
            randn(sb + 3u, sb + 4u),
            randn(sb + 5u, sb + 6u)
        );
        n = normalize(acc + 0.09 * noise);
        let v_raw = 0.09 * vec3<f32>(
            randn(sb + 7u, sb + 8u),
            randn(sb + 9u, sb + 10u),
            randn(sb + 11u, sb + 12u)
        );
        v = v_raw - dot(v_raw, n) * n;

        // Primordial complex quantum electron wave modes (nucleate into free orbs & bound atomic shells!)
        var p_acc = vec2<f32>(0.0);
        for (var m = 0u; m < 28u; m = m + 1u) {
            let b = params.seed * 6151u + m * 1301u;
            let kx = i32(pcg_u32(b + 1u) % span) - k_max;
            let ky = i32(pcg_u32(b + 2u) % span) - k_max;
            let ph = rand01(b + 3u) * 6.2831853;
            let arg = (f32(kx) * pos.x + f32(ky) * pos.y) * two_pi_L + ph;
            p_acc += 0.045 * vec2<f32>(cos(arg), sin(arg));
        }
        psi = p_acc;
    } else if (params.preset == 1u) {
        // ====================================================================
        // PRESET 1: REACTION LAB (Zero-friction thermal soup: Protons, Free Cyan Electrons, H2 Pairing & Annihilation!)
        // ====================================================================
        let n_atoms = min(84u, max(24u, (L * L) / 11500u));
        var W = vec2<f32>(0.0);
        var v_acc = vec3<f32>(0.0);
        var psi_acc = vec2<f32>(0.0);
        let cols = u32(ceil(sqrt(f32(n_atoms))));
        let cell = Lf / f32(cols);
        for (var k = 0u; k < n_atoms; k = k + 1u) {
            let kb = params.seed * 7919u + k * 3571u;
            let gx = k % cols;
            let gy = k / cols;
            let px = (f32(gx) + 0.12 + 0.76 * rand01(kb + 1u)) * cell;
            let py = (f32(gy) + 0.12 + 0.76 * rand01(kb + 2u)) * cell;
            let ck = vec2<f32>(px, py);

            let r_type = rand01(kb + 3u);
            let chg = select(1.0, -1.0, r_type > 0.88);
            let ph_sky = rand01(kb + 4u) * 6.2831853;
            let R_sky = 4.0;
            W += sky_stereo(pos, ck, Lf, R_sky, chg, ph_sky);

            // Lively thermal velocities so atoms swirl in Bz, collide, bond & react!
            let vang = rand01(kb + 5u) * 6.2831853;
            let vspd = 0.09 + 0.16 * rand01(kb + 6u);
            let vel = vec2<f32>(cos(vang), sin(vang)) * vspd;
            let dr = min_img(pos - ck, Lf);
            let r = length(dr);
            if (r < 22.0) {
                v_acc += sky_vel(pos, ck, Lf, R_sky, chg, ph_sky, vel);
            }
            A0 += chg * 0.72 * exp(-r * 0.045);

            if (chg > 0.0) {
                if ((k % 3u) != 0u) {
                    // Bound Hydrogen atom (1s or spinning 2p vortex orbital)
                    let m_orb = select(0.0, select(-1.0, 1.0, (k & 2u) == 0u), (k % 4u) == 1u);
                    let th = atan2(dr.y, dr.x);
                    let rfac = select(1.0, min(1.0, r / 5.5), abs(m_orb) > 0.5);
                    let env = 0.74 * exp(-0.5 * (r / 9.2) * (r / 9.2)) * rfac;
                    let orb_ph = m_orb * th + select(0.0, 3.14159, (k % 5u) == 0u);
                    psi_acc += env * vec2<f32>(cos(orb_ph), sin(orb_ph));
                } else {
                    // Bare gold proton + a nearby free gliding cyan electron orb heading toward capture!
                    let e_ang = rand01(kb + 7u) * 6.2831853;
                    let e_off = vec2<f32>(cos(e_ang), sin(e_ang)) * 18.0;
                    let ek = ck + e_off;
                    let edr = min_img(pos - ek, Lf);
                    let er = length(edr);
                    if (er < 24.0) {
                        let kv = normalize(vec2<f32>(-e_off.x - 0.5 * e_off.y, -e_off.y + 0.5 * e_off.x)) * 0.17;
                        let e_env = 0.80 * exp(-0.5 * (er / 6.0) * (er / 6.0));
                        let e_ph = dot(kv, edr);
                        psi_acc += e_env * vec2<f32>(cos(e_ph), sin(e_ph));
                    }
                }
            }
        }
        n = stereo_to_n(W);
        v = v_acc - dot(v_acc, n) * n;
        psi = psi_acc;
    } else if (params.preset == 2u) {
        // ====================================================================
        // PRESET 2: H2 BOND & CAPTURE LAB (Close-up live quantum chemistry showcase!)
        //   - Left:      Orbiting H2 covalent pair (golden nuclei + shared electric-cyan lobes!)
        //   - Right:     Antibonding sigma* pair (out-of-phase dark nodal wall pushing apart!)
        //   - Top:       Proton + Antiproton long-range attraction -> annihilation & violet shockrings!
        //   - Bot-Right: Bare gold proton capturing a gliding free electric-cyan electron orb!
        //   - Bot-Left:  Spinning 2p vortex atom generating a live magnetic dipole Bz!
        // ====================================================================
        var W = vec2<f32>(0.0);
        var psi_acc = vec2<f32>(0.0);
        var v_acc = vec3<f32>(0.0);

        let sep = 13.0;
        let ox = 54.0;
        let oy = 48.0;
        var centers = array<vec2<f32>, 8>(
            // 0, 1: Orbiting H2 Bonding pair (left)
            center + vec2<f32>(-ox - sep, 0.0),
            center + vec2<f32>(-ox + sep, 0.0),
            // 2, 3: Antibonding pair (right)
            center + vec2<f32>( ox - sep, 0.0),
            center + vec2<f32>( ox + sep, 0.0),
            // 4, 5: Long-range Antiproton + Proton pair (top)
            center + vec2<f32>(-19.0, -oy),
            center + vec2<f32>( 19.0, -oy + 6.0),
            // 6: Bare gold proton awaiting free electron capture (bottom-right)
            center + vec2<f32>( 36.0,  oy),
            // 7: Spinning 2p vortex atom (bottom-left)
            center + vec2<f32>(-38.0,  oy)
        );
        var chgs   = array<f32, 8>(1.0, 1.0,  1.0, 1.0,  -1.0, 1.0,  1.0, 1.0);
        var sky_ph = array<f32, 8>(0.0, 3.14159, 0.0, 0.0, 1.2, 2.1, 0.6, 0.4);
        var has_e  = array<f32, 8>(1.0, 1.0,  1.0, 1.0,   0.0, 0.0,  0.0, 1.0);
        var e_ph   = array<f32, 8>(0.0, 0.0,  0.0, 3.14159, 0.0, 0.0, 0.0, 0.0);
        var m_orb  = array<f32, 8>(0.0, 0.0,  0.0, 0.0,   0.0, 0.0,  0.0, 1.0);
        var vels = array<vec2<f32>, 8>(
            vec2<f32>( 0.00,  0.17),
            vec2<f32>( 0.00, -0.17),
            vec2<f32>(-0.04,  0.05),
            vec2<f32>( 0.04, -0.05),
            vec2<f32>( 0.08,  0.02),
            vec2<f32>(-0.08, -0.02),
            vec2<f32>(-0.04, -0.03),
            vec2<f32>( 0.05, -0.04)
        );

        for (var k = 0u; k < 8u; k = k + 1u) {
            let ck = centers[k];
            let chg = chgs[k];
            W += sky_stereo(pos, ck, Lf, 4.0, chg, sky_ph[k]);
            let dr = min_img(pos - ck, Lf);
            let r = length(dr);
            if (r < 22.0) {
                v_acc += sky_vel(pos, ck, Lf, 4.0, chg, sky_ph[k], vels[k]);
            }
            A0 += chg * 0.72 * exp(-r * 0.045);
            if (has_e[k] > 0.5) {
                let th = atan2(dr.y, dr.x);
                let m = m_orb[k];
                let rfac = select(1.0, min(1.0, r / 6.0), abs(m) > 0.5);
                let env = 0.72 * exp(-0.5 * (r / 9.5) * (r / 9.5)) * rfac;
                let ph = m * th + e_ph[k];
                psi_acc += env * vec2<f32>(cos(ph), sin(ph));
            }
        }
        // Two crisp free gliding electric-cyan electron orbs racing toward capture!
        let e0_dr = min_img(pos - (center + vec2<f32>(58.0, oy - 16.0)), Lf);
        let e0_r = length(e0_dr);
        let e0_ph = -0.16 * e0_dr.x + 0.09 * e0_dr.y;
        psi_acc += 0.80 * exp(-0.5 * (e0_r / 6.2) * (e0_r / 6.2)) * vec2<f32>(cos(e0_ph), sin(e0_ph));

        let e1_dr = min_img(pos - (center + vec2<f32>(-12.0, oy + 18.0)), Lf);
        let e1_r = length(e1_dr);
        let e1_ph = 0.14 * e1_dr.x - 0.10 * e1_dr.y;
        psi_acc += 0.80 * exp(-0.5 * (e1_r / 6.2) * (e1_r / 6.2)) * vec2<f32>(cos(e1_ph), sin(e1_ph));

        n = stereo_to_n(W);
        v = v_acc - dot(v_acc, n) * n;
        psi = psi_acc;
    } else {
        // ====================================================================
        // PRESET 3: MATTER / ANTIMATTER COLLIDER (Swirling Atoms, Free Electrons & Antiproton Beams!)
        // ====================================================================
        let n_pairs = min(36u, max(14u, L / 24u));
        var W = vec2<f32>(0.0);
        var v_acc = vec3<f32>(0.0);
        var psi_acc = vec2<f32>(0.0);
        for (var k = 0u; k < n_pairs; k = k + 1u) {
            let kb = params.seed * 5381u + k * 2741u;
            let angle = (f32(k) / f32(n_pairs)) * 6.2831853 + 0.15 * rand01(kb + 1u);
            let rad = (0.14 + 0.28 * rand01(kb + 2u)) * Lf;
            let ck = center + vec2<f32>(cos(angle), sin(angle)) * rad;
            let chg = select(-1.0, 1.0, (k & 1u) == 0u);
            let ph_sky = rand01(kb + 3u) * 6.2831853;
            W += sky_stereo(pos, ck, Lf, 4.0, chg, ph_sky);

            let dir_in = -normalize(vec2<f32>(cos(angle), sin(angle)));
            let tang = vec2<f32>(-dir_in.y, dir_in.x) * select(-1.0, 1.0, chg > 0.0);
            let vel = dir_in * 0.22 + tang * 0.16;
            let dr = min_img(pos - ck, Lf);
            let r = length(dr);
            if (r < 22.0) {
                v_acc += sky_vel(pos, ck, Lf, 4.0, chg, ph_sky, vel);
            }
            A0 += chg * 0.72 * exp(-r * 0.045);
            if (chg > 0.0) {
                let th = atan2(dr.y, dr.x);
                let env = 0.74 * exp(-0.5 * (r / 9.5) * (r / 9.5));
                psi_acc += env * vec2<f32>(cos(th), sin(th));
            }
        }
        n = stereo_to_n(W);
        v = v_acc - dot(v_acc, n) * n;
        psi = psi_acc;
    }

    N_out[idx] = NucState(vec4<f32>(n, 0.0), vec4<f32>(v, B0));
    F_out[idx] = vec4<f32>(A0, PiA, psi.x, psi.y);
}
`;

// ============================================================================
// SHADER 1B: Interactive Cosmic Brush (+Proton / -Anti / Free e- / 2p Atom / Photon Wave)
// ============================================================================
export const BRUSH_WGSL = COSMOS_COMMON_WGSL + /* wgsl */ `
@group(0) @binding(0) var<uniform> params: SimParams;
@group(0) @binding(1) var<storage, read_write> N_buf: array<NucState>;
@group(0) @binding(2) var<storage, read_write> F_buf: array<vec4<f32>>;

@compute @workgroup_size(16, 16)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let L = params.L;
    if (gid.x >= L || gid.y >= L) { return; }

    let Lf = f32(L);
    let pos = vec2<f32>(f32(gid.x) + 0.5, f32(gid.y) + 0.5);
    let bpos = params.brush_pos.xy;
    let mode = u32(params.brush_pos.z + 0.5);
    let rad = params.brush_pos.w;

    let dr = min_img(pos - bpos, Lf);
    let r = length(dr);
    if (r > rad * 6.5) { return; }

    let idx = gid.y * L + gid.x;
    var st = N_buf[idx];
    var f = F_buf[idx];

    if (mode == 4u) {
        // Electric-violet EM photon shockring + phase ripple
        let env = exp(-0.5 * (r / (rad * 1.3)) * (r / (rad * 1.3)));
        f.y += 1.45 * env * cos(r * 0.42);
        let th = atan2(dr.y, dr.x);
        f.z += 0.35 * env * cos(th * 2.0);
        f.w += 0.35 * env * sin(th * 2.0);
    } else if (mode == 2u) {
        // Drop a crisp self-bound free electric-cyan Electron orb (e-) with slight drift!
        let ang = rand01(params.seed + params.step_count * 17u) * 6.2831853;
        let kv = vec2<f32>(cos(ang), sin(ang)) * 0.14;
        let env = 0.84 * exp(-0.5 * (r / rad) * (r / rad));
        let ph = dot(kv, dr);
        f.z += env * cos(ph);
        f.w += env * sin(ph);
        f.x -= 0.25 * exp(-r * 0.08);
    } else {
        // Inject live topological Skyrmion via stereographic composition (0=Proton, 1=Anti, 3=2p Atom)
        let chg = select(1.0, -1.0, mode == 1u);
        let ph = rand01(params.seed + params.step_count) * 6.2831853;
        let W_old = vec2<f32>(st.n.x, st.n.y) / max(1e-3, 1.0 + st.n.z);
        let W_add = sky_stereo(pos, bpos, Lf, rad, chg, ph);
        let mask = smoothstep(rad * 6.0, rad * 2.0, r);
        let n_new = stereo_to_n(W_old + mask * W_add);
        let v_proj = st.v.xyz - dot(st.v.xyz, n_new) * n_new;
        st.n = vec4<f32>(n_new, st.n.w);
        st.v = vec4<f32>(v_proj, st.v.w);

        f.x += chg * 0.72 * exp(-r * 0.048);
        if (mode == 3u) {
            // Spinning 2p vortex orbital around dropped proton
            let th = atan2(dr.y, dr.x);
            let env = 0.76 * exp(-0.5 * (r / 9.5) * (r / 9.5)) * min(1.0, r / 5.5);
            f.z += env * cos(th);
            f.w += env * sin(th);
        } else if (mode == 0u) {
            // Subtle 1s halo around dropped proton
            let env = 0.55 * exp(-0.5 * (r / 8.5) * (r / 8.5));
            f.z += env;
        }
    }

    N_buf[idx] = st;
    F_buf[idx] = f;
}
`;

// ============================================================================
// SHADER 2: PASS 1 — Exact Discrete Skyrme Flux + Fused RK2 Cubic-Quintic Psi Midpoint
// Only 3 Storage Bindings!
// ============================================================================
export const FLUX_PASS_WGSL = COSMOS_COMMON_WGSL + /* wgsl */ `
@group(0) @binding(0) var<uniform> params: SimParams;
@group(0) @binding(1) var<storage, read> N_in: array<NucState>;
@group(0) @binding(2) var<storage, read> F_in: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> FLUX: array<FluxState>;

@compute @workgroup_size(16, 16)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let L = params.L;
    if (gid.x >= L || gid.y >= L) { return; }

    let x = i32(gid.x);
    let y = i32(gid.y);
    let idx = gid.y * L + gid.x;

    let n0 = N_in[idx].n.xyz;
    let i_xp = idx2(x + 1, y, L);
    let i_xm = idx2(x - 1, y, L);
    let i_yp = idx2(x, y + 1, L);
    let i_ym = idx2(x, y - 1, L);
    let i_pp = idx2(x + 1, y + 1, L);
    let i_pm = idx2(x + 1, y - 1, L);
    let i_mp = idx2(x - 1, y + 1, L);
    let i_mm = idx2(x - 1, y - 1, L);

    let n_xp = N_in[i_xp].n.xyz; let n_xm = N_in[i_xm].n.xyz;
    let n_yp = N_in[i_yp].n.xyz; let n_ym = N_in[i_ym].n.xyz;
    let n_pp = N_in[i_pp].n.xyz; let n_pm = N_in[i_pm].n.xyz;
    let n_mp = N_in[i_mp].n.xyz; let n_mm = N_in[i_mm].n.xyz;

    // Isotropic 6-point Sobel derivative: eliminates 1-pixel odd/even checkerboard decoupling!
    let nx = (4.0 * (n_xp - n_xm) + (n_pp - n_mp + n_pm - n_mm)) * 0.083333333;
    let ny = (4.0 * (n_yp - n_ym) + (n_pp - n_pm + n_mp - n_mm)) * 0.083333333;
    let c = cross(nx, ny);
    let q = dot(n0, c);
    let rho_B = -q * 0.07957747; // -1 / (4 * pi) => Q = +1.0 for proton, -1.0 for antiproton

    let f0 = F_in[idx];
    let A0 = f0.x;
    let psi = f0.zw;

    // Pure Skyrme E4 flux (Electric & Magnetic Lorentz forces applied cleanly in STEP_PASS!)
    let Phi_sky = params.k4 * q;
    let Px = Phi_sky * cross(ny, n0);
    let Py = Phi_sky * cross(n0, nx);
    let Fc = Phi_sky * c;

    // Fused RK2/Heun midpoint step for Cubic-Quintic Quantum Electron Soliton Field psi_e!
    let p_xp = F_in[i_xp].zw; let p_xm = F_in[i_xm].zw;
    let p_yp = F_in[i_yp].zw; let p_ym = F_in[i_ym].zw;
    let p_pp = F_in[i_pp].zw; let p_pm = F_in[i_pm].zw;
    let p_mp = F_in[i_mp].zw; let p_mm = F_in[i_mm].zw;
    let lap_p = (4.0 * (p_xp + p_xm + p_yp + p_ym) + (p_pp + p_pm + p_mp + p_mm) - 20.0 * psi) * 0.16666667;

    let p2 = dot(psi, psi);
    let g4 = params.mag_nl.x;
    let V_eff = -params.qe * A0 - params.g2 * p2 + g4 * p2 * p2 - params.mu_e;
    let Hp = -params.inv_2me * lap_p + V_eff * psi;

    // Pure ZERO-MOMENTUM neutral recombination seed ONLY inside bare positive proton wells!
    let vac_amp = 0.016 * max(0.0, A0 - 0.18) * exp(-55.0 * p2);
    let k1 = vec2<f32>(
        Hp.y - params.eta_e * Hp.x + vac_amp,
       -Hp.x - params.eta_e * Hp.y
    );
    var p_mid = psi + 0.5 * params.dt * k1;
    let pmn = length(p_mid);
    if (pmn > 1.6) { p_mid *= (1.6 / pmn); }

    FLUX[idx] = FluxState(
        vec4<f32>(Px, p_mid.x),
        vec4<f32>(Py, p_mid.y),
        vec4<f32>(Fc, rho_B)
    );
}
`;

// ============================================================================
// SHADER 3: PASS 2 — 4-Law Coupled Geodesic S^2 + Gyrotropic Bz + Hyperbolic EM + RK2 Electron Step
// Only 5 Storage Bindings (<= 8 WebGPU baseline)!
// ============================================================================
export const STEP_PASS_WGSL = COSMOS_COMMON_WGSL + /* wgsl */ `
@group(0) @binding(0) var<uniform> params: SimParams;
@group(0) @binding(1) var<storage, read> N_in: array<NucState>;
@group(0) @binding(2) var<storage, read> F_in: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> FLUX: array<FluxState>;
@group(0) @binding(4) var<storage, read_write> N_out: array<NucState>;
@group(0) @binding(5) var<storage, read_write> F_out: array<vec4<f32>>;

@compute @workgroup_size(16, 16)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let L = params.L;
    if (gid.x >= L || gid.y >= L) { return; }

    let x = i32(gid.x);
    let y = i32(gid.y);
    let idx = gid.y * L + gid.x;

    let st = N_in[idx];
    let n0 = st.n.xyz;
    let v0 = st.v.xyz;
    let Bz0 = st.v.w;
    let f0 = F_in[idx];
    let A0 = f0.x;
    let PiA = f0.y;
    let psi0 = f0.zw;

    let i_xp = idx2(x + 1, y, L);
    let i_xm = idx2(x - 1, y, L);
    let i_yp = idx2(x, y + 1, L);
    let i_ym = idx2(x, y - 1, L);
    let i_pp = idx2(x + 1, y + 1, L);
    let i_pm = idx2(x + 1, y - 1, L);
    let i_mp = idx2(x - 1, y + 1, L);
    let i_mm = idx2(x - 1, y - 1, L);

    // 1. Isotropic 9-point Mehrstellen Laplacians for n, (v, Bz), and A0 (reusing cached 8-neighbor loads!)
    let n_xp = N_in[i_xp].n.xyz; let n_xm = N_in[i_xm].n.xyz;
    let n_yp = N_in[i_yp].n.xyz; let n_ym = N_in[i_ym].n.xyz;
    let n_pp = N_in[i_pp].n.xyz; let n_pm = N_in[i_pm].n.xyz;
    let n_mp = N_in[i_mp].n.xyz; let n_mm = N_in[i_mm].n.xyz;
    let lap_n = (4.0 * (n_xp + n_xm + n_yp + n_ym) + (n_pp + n_pm + n_mp + n_mm) - 20.0 * n0) * 0.16666667;

    let vb_xp = N_in[i_xp].v; let vb_xm = N_in[i_xm].v;
    let vb_yp = N_in[i_yp].v; let vb_ym = N_in[i_ym].v;
    let vb_pp = N_in[i_pp].v; let vb_pm = N_in[i_pm].v;
    let vb_mp = N_in[i_mp].v; let vb_mm = N_in[i_mm].v;
    let lap_vb = (4.0 * (vb_xp + vb_xm + vb_yp + vb_ym) + (vb_pp + vb_pm + vb_mp + vb_mm) - 20.0 * st.v) * 0.16666667;
    let lap_v = lap_vb.xyz;
    let lap_B = lap_vb.w;

    let f_xp = F_in[i_xp]; let f_xm = F_in[i_xm];
    let f_yp = F_in[i_yp]; let f_ym = F_in[i_ym];
    let f_pp = F_in[i_pp]; let f_pm = F_in[i_pm];
    let f_mp = F_in[i_mp]; let f_mm = F_in[i_mm];
    let lap_A = (4.0 * (f_xp.x + f_xm.x + f_yp.x + f_ym.x) + (f_pp.x + f_pm.x + f_mp.x + f_mm.x) - 20.0 * A0) * 0.16666667;

    // 2. Exact Sobel-adjoint Skyrme force + Gauge-Invariant Electric Lorentz force +Q*E!
    let fl0 = FLUX[idx];
    let rho_B = fl0.fc.w;
    var g = -lap_n;
    g.z -= params.m_pi2;
    g += fl0.fc.xyz;

    let dPx_dx = (
        4.0 * (FLUX[i_xp].px.xyz - FLUX[i_xm].px.xyz) +
              (FLUX[i_pp].px.xyz - FLUX[i_mp].px.xyz + FLUX[i_pm].px.xyz - FLUX[i_mm].px.xyz)
    ) * 0.083333333;
    let dPy_dy = (
        4.0 * (FLUX[i_yp].py.xyz - FLUX[i_ym].py.xyz) +
              (FLUX[i_pp].py.xyz - FLUX[i_pm].py.xyz + FLUX[i_mp].py.xyz - FLUX[i_mm].py.xyz)
    ) * 0.083333333;
    g -= (dPx_dx + dPy_dy);

    let nx = (4.0 * (n_xp - n_xm) + (n_pp - n_mp + n_pm - n_mm)) * 0.083333333;
    let ny = (4.0 * (n_yp - n_ym) + (n_pp - n_pm + n_mp - n_mm)) * 0.083333333;
    let dAx = (4.0 * (f_xp.x - f_xm.x) + (f_pp.x - f_mp.x + f_pm.x - f_mm.x)) * 0.083333333;
    let dAy = (4.0 * (f_yp.x - f_ym.x) + (f_pp.x - f_pm.x + f_mp.x - f_mm.x)) * 0.083333333;
    let F_coul = (params.qp_force * 0.07957747) * (dAx * cross(n0, ny) - dAy * cross(n0, nx));

    // Nimble nuclear inertia (0.42 = 1/2.4) + gentle Kelvin-Voigt smoothness (0.055 * lap_v)
    var F_n = (-g + F_coul) * 0.42 + 0.055 * lap_v;
    F_n -= dot(F_n, n0) * n0;
    let fn_mag = length(F_n);
    if (fn_mag > 2.5) { F_n *= (2.5 / fn_mag); }

    let dt = params.dt;
    var v_mid = (v0 + dt * F_n) * exp(-params.gamma_n * dt);
    v_mid -= dot(v_mid, n0) * n0;

    // LAW 4: Exact Work-Free Gyrotropic Magnetic Rotation around n0: v' = cos(th)*v + sin(th)*(n x v)
    // Preserves |v| and v · n == 0 identically; bends Q=+1 & Q=-1 in opposite directions!
    let qB = params.mag_nl.y;
    let th_B = dt * qB * Bz0;
    v_mid = cos(th_B) * v_mid + sin(th_B) * cross(n0, v_mid);

    // Relativistic speed cap |v| <= 0.22 << c_A = 0.94 (eliminates retarded Abraham-Lorentz rockets!)
    let vn_raw = length(v_mid);
    if (vn_raw > 0.22) { v_mid *= (0.22 / vn_raw); }

    let vn = length(v_mid);
    let ang = dt * vn;
    let s_over_v = select(dt, sin(ang) / vn, vn > 1e-6);
    let ca = cos(ang);
    let n_new = normalize(ca * n0 + s_over_v * v_mid);
    var v_new = -sin(ang) * vn * n0 + ca * v_mid;
    v_new -= dot(v_new, n_new) * n_new;

    // 3. LAW 2: Live Hyperbolic Long-Range EM Wave (A0, PiA) — Symplectic Leapfrog!
    let e_dens = dot(psi0, psi0);
    let src = params.alpha_p * rho_B - params.alpha_e * e_dens;
    let PiA_new = clamp((PiA + dt * (params.cA2 * lap_A - params.kD2 * A0 + src)) * exp(-params.gamma_A * dt), -2.5, 2.5);
    let A0_new = clamp(A0 + dt * PiA_new, -2.8, 2.8);

    // 4. LAW 4B: Live Magnetic Field Bz driven by exact local curl(J_e) = 2 * (d_x psi_r * d_y psi_i - d_y psi_r * d_x psi_i)!
    let px_e = (4.0 * (f_xp.zw - f_xm.zw) + (f_pp.zw - f_mp.zw + f_pm.zw - f_mm.zw)) * 0.083333333;
    let py_e = (4.0 * (f_yp.zw - f_ym.zw) + (f_pp.zw - f_pm.zw + f_mp.zw - f_mm.zw)) * 0.083333333;
    let curl_J = 2.0 * (px_e.x * py_e.y - py_e.x * px_e.y);
    let B0 = params.mag_nl.z;
    let alpha_B = params.mag_nl.w;
    let Bz_new = clamp(Bz0 + dt * (0.16 * lap_B - 0.06 * (Bz0 - B0) + alpha_B * curl_J), -1.8, 1.8);

    // 5. LAW 3: RK2/Heun Full Step for Cubic-Quintic Quantum Electron Soliton Field psi_e!
    let pm0 = vec2<f32>(fl0.px.w, fl0.py.w);
    let pm_xp = vec2<f32>(FLUX[i_xp].px.w, FLUX[i_xp].py.w);
    let pm_xm = vec2<f32>(FLUX[i_xm].px.w, FLUX[i_xm].py.w);
    let pm_yp = vec2<f32>(FLUX[i_yp].px.w, FLUX[i_yp].py.w);
    let pm_ym = vec2<f32>(FLUX[i_ym].px.w, FLUX[i_ym].py.w);
    let pm_pp = vec2<f32>(FLUX[i_pp].px.w, FLUX[i_pp].py.w);
    let pm_pm = vec2<f32>(FLUX[i_pm].px.w, FLUX[i_pm].py.w);
    let pm_mp = vec2<f32>(FLUX[i_mp].px.w, FLUX[i_mp].py.w);
    let pm_mm = vec2<f32>(FLUX[i_mm].px.w, FLUX[i_mm].py.w);

    let lap_pm = (
        4.0 * (pm_xp + pm_xm + pm_yp + pm_ym) +
              (pm_pp + pm_pm + pm_mp + pm_mm) -
        20.0 * pm0
    ) * 0.16666667;

    let pm2 = dot(pm0, pm0);
    let g4 = params.mag_nl.x;
    let V_eff = -params.qe * A0_new - params.g2 * pm2 + g4 * pm2 * pm2 - params.mu_e;
    let Hp = -params.inv_2me * lap_pm + V_eff * pm0;

    let vac_amp = 0.016 * max(0.0, A0_new - 0.18) * exp(-55.0 * pm2);
    let k2 = vec2<f32>(
        Hp.y - params.eta_e * Hp.x + vac_amp,
       -Hp.x - params.eta_e * Hp.y
    );
    var psi_new = psi0 + dt * k2;
    let pn = length(psi_new);
    if (pn > 1.6) { psi_new *= (1.6 / pn); }

    N_out[idx] = NucState(vec4<f32>(n_new, rho_B), vec4<f32>(v_new, Bz_new));
    F_out[idx] = vec4<f32>(A0_new, PiA_new, psi_new.x, psi_new.y);
}
`;

// ============================================================================
// SHADER 4: Pack Dual Hardware-Filterable rgba16float 2D Textures (Runs ONCE/frame!)
//   texN: (rho_B, spin_phi, PiA, |grad PiA| photon wavefront)
//   texE: (psi_re, psi_im, |grad |psi|| orbital rim, |J| probability current)
// ============================================================================
export const PACK_TEX_WGSL = COSMOS_COMMON_WGSL + /* wgsl */ `
@group(0) @binding(0) var<uniform> params: SimParams;
@group(0) @binding(1) var<storage, read> N_in: array<NucState>;
@group(0) @binding(2) var<storage, read> F_in: array<vec4<f32>>;
@group(0) @binding(3) var texN: texture_storage_2d<rgba16float, write>;
@group(0) @binding(4) var texE: texture_storage_2d<rgba16float, write>;

@compute @workgroup_size(16, 16)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let L = params.L;
    if (gid.x >= L || gid.y >= L) { return; }

    let x = i32(gid.x);
    let y = i32(gid.y);
    let idx = gid.y * L + gid.x;

    let st = N_in[idx];
    let f0 = F_in[idx];
    let rho_B = st.n.w;
    let spin_phi = atan2(st.n.y, st.n.x);

    let f_xp = F_in[idx2(x + 1, y, L)];
    let f_xm = F_in[idx2(x - 1, y, L)];
    let f_yp = F_in[idx2(x, y + 1, L)];
    let f_ym = F_in[idx2(x, y - 1, L)];

    let gx_a = 0.5 * (f_xp.y - f_xm.y);
    let gy_a = 0.5 * (f_yp.y - f_ym.y);
    let g_rip = length(vec2<f32>(gx_a, gy_a));

    let a_xp = length(f_xp.zw);
    let a_xm = length(f_xm.zw);
    let a_yp = length(f_yp.zw);
    let a_ym = length(f_ym.zw);
    let grad_amp = length(vec2<f32>(0.5 * (a_xp - a_xm), 0.5 * (a_yp - a_ym)));

    let px = 0.5 * (f_xp.zw - f_xm.zw);
    let py = 0.5 * (f_yp.zw - f_ym.zw);
    let jx = f0.z * px.y - f0.w * px.x;
    let jy = f0.z * py.y - f0.w * py.x;
    let j_mag = length(vec2<f32>(jx, jy));

    textureStore(texN, vec2<i32>(x, y), vec4<f32>(rho_B, spin_phi, f0.y, g_rip));
    textureStore(texE, vec2<i32>(x, y), vec4<f32>(f0.z, f0.w, grad_amp, j_mag));
}
`;

// ============================================================================
// SHADER 5: Lightweight Row Tree Reduction for Top-Left Telemetry Line (Zero Atomics!)
// ============================================================================
export const REDUCE_ROW_WGSL = COSMOS_COMMON_WGSL + /* wgsl */ `
@group(0) @binding(0) var<uniform> params: SimParams;
@group(0) @binding(1) var<storage, read> N_in: array<NucState>;
@group(0) @binding(2) var<storage, read> F_in: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> row_out: array<GlobalStats>;

var<workgroup> s_qp: array<f32, 64>;
var<workgroup> s_qm: array<f32, 64>;
var<workgroup> s_et: array<f32, 64>;
var<workgroup> s_am: array<f32, 64>;
var<workgroup> s_pm: array<f32, 64>;
var<workgroup> s_we: array<f32, 64>;

@compute @workgroup_size(64)
fn main(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {
    let L = params.L;
    let row = wgid.x;
    let tid = lid.x;
    let base = row * L;

    var qp = 0.0;
    var qm = 0.0;
    var et = 0.0;
    var am = 0.0;
    var pm = 0.0;
    var we = 0.0;

    for (var x = tid; x < L; x = x + 64u) {
        let idx = base + x;
        let r = N_in[idx].n.w;
        let f = F_in[idx];
        let e2 = dot(f.zw, f.zw);
        qp += max(0.0, r);
        qm += max(0.0, -r);
        et += e2;
        am = max(am, abs(f.x));
        pm = max(pm, e2);
        we += f.y * f.y;
    }

    s_qp[tid] = qp;
    s_qm[tid] = qm;
    s_et[tid] = et;
    s_am[tid] = am;
    s_pm[tid] = pm;
    s_we[tid] = we;
    workgroupBarrier();

    for (var stride = 32u; stride > 0u; stride = stride >> 1u) {
        if (tid < stride) {
            s_qp[tid] += s_qp[tid + stride];
            s_qm[tid] += s_qm[tid + stride];
            s_et[tid] += s_et[tid + stride];
            s_am[tid] = max(s_am[tid], s_am[tid + stride]);
            s_pm[tid] = max(s_pm[tid], s_pm[tid + stride]);
            s_we[tid] += s_we[tid + stride];
        }
        workgroupBarrier();
    }

    if (tid == 0u) {
        row_out[row] = GlobalStats(
            s_qp[0], s_qm[0], s_qp[0] - s_qm[0], s_et[0],
            s_am[0], s_pm[0], 0.0, s_we[0]
        );
    }
}
`;

export const REDUCE_FINAL_WGSL = COSMOS_COMMON_WGSL + /* wgsl */ `
@group(0) @binding(0) var<uniform> params: SimParams;
@group(0) @binding(1) var<storage, read> row_in: array<GlobalStats>;
@group(0) @binding(2) var<storage, read_write> global_out: GlobalStats;

@compute @workgroup_size(1)
fn main() {
    let L = params.L;
    var qp = 0.0;
    var qm = 0.0;
    var et = 0.0;
    var am = 0.0;
    var pm = 0.0;
    var we = 0.0;
    for (var r = 0u; r < L; r = r + 1u) {
        let s = row_in[r];
        qp += s.q_pos;
        qm += s.q_neg;
        et += s.e_total;
        am = max(am, s.a0_max);
        pm = max(pm, s.psi_max);
        we += s.wave_e;
    }
    global_out = GlobalStats(qp, qm, qp - qm, et, am, pm, 0.0, we);
}
`;

// ============================================================================
// SHADER 6: Full-Bleed Dark-Field Bioluminescent Microscope Renderer (Zero Cube!)
//   - Solar-Gold Protons (Q = +1) gleaming vividly inside translucent shells
//   - Crimson-Magenta Antiprotons (Q = -1)
//   - Electric-Cyan / Emerald / Aquamarine Orbiting & Free Electrons (psi_e)
//   - Electric-Violet Gradient-Gated EM Photon Shockrings (PiA)
// ============================================================================
export const RENDER_WGSL = /* wgsl */ `
struct ViewUniforms {
    pan_zoom: vec4<f32>,   // x = pan_x, y = pan_y (in [0,1] UV), z = zoom, w = aspect
    visuals: vec4<f32>,    // x = exposure, y = ring_gain, z = ripple_gain, w = time
    layers: vec4<f32>,     // x = nuc_gain, y = orb_gain, z = palette_mode, w = L_f32
};

@group(0) @binding(0) var<uniform> u: ViewUniforms;
@group(0) @binding(1) var texN: texture_2d<f32>;
@group(0) @binding(2) var texE: texture_2d<f32>;
@group(0) @binding(3) var samp: sampler;

struct VSOut {
    @builtin(position) pos: vec4<f32>,
    @location(0) uv: vec2<f32>,
};

@vertex
fn vs_main(@builtin(vertex_index) vid: u32) -> VSOut {
    var pts = array<vec2<f32>, 3>(
        vec2<f32>(-1.0, -1.0),
        vec2<f32>( 3.0, -1.0),
        vec2<f32>(-1.0,  3.0)
    );
    var out: VSOut;
    let p = pts[vid];
    out.pos = vec4<f32>(p, 0.0, 1.0);
    out.uv = p * 0.5 + 0.5;
    return out;
}

fn aces_tonemap(x: vec3<f32>) -> vec3<f32> {
    let a = 2.51;
    let b = 0.03;
    let c = 2.43;
    let d = 0.59;
    let e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), vec3<f32>(0.0), vec3<f32>(1.0));
}

@fragment
fn fs_main(in: VSOut) -> @location(0) vec4<f32> {
    let aspect = u.pan_zoom.w;
    let zoom = max(0.35, u.pan_zoom.z);

    let centered = (in.uv - vec2<f32>(0.5, 0.5)) * vec2<f32>(aspect, 1.0);
    let world_uv = fract(u.pan_zoom.xy + centered / zoom);

    let sN = textureSampleLevel(texN, samp, world_uv, 0.0);
    let sE = textureSampleLevel(texE, samp, world_uv, 0.0);

    let rho_B = sN.x;
    let spin_phi = sN.y;
    let PiA = sN.z;
    let g_rip = sN.w;

    let psi = sE.xy;
    let grad_amp = sE.z;
    let j_mag = sE.w;

    // Nuclear core occlusion mask so warm gold protons gleam clearly inside translucent cyan clouds!
    let nuc_occ = 1.0 - 0.88 * smoothstep(0.0020, 0.014, abs(rho_B));

    // Pure #000000 ink-black space
    var rgb = vec3<f32>(0.0, 0.0, 0.0);

    // ------------------------------------------------------------------------
    // LAYER 1: ELECTRIC-CYAN / AQUAMARINE QUANTUM ELECTRONS & COVALENT BRIDGES
    // ------------------------------------------------------------------------
    let e2 = dot(psi, psi);
    let orb_gain = u.layers.y;
    if (orb_gain > 0.01 && e2 > 0.016) {
        let phase = atan2(psi.y, psi.x);
        var e_col: vec3<f32>;
        if (u.layers.z < 0.5) {
            // Palette 0: Pure distinct cyan -> emerald -> aquamarine (zero overlap with gold/crimson!)
            e_col = vec3<f32>(
                0.02 + 0.14 * (0.5 + 0.5 * cos(phase + 1.2)),
                0.80 + 0.20 * (0.5 + 0.5 * cos(phase - 0.5)),
                0.92 + 0.08 * (0.5 + 0.5 * sin(phase + 0.4))
            );
        } else {
            // Palette 1: Deep Bioluminescent Teal -> Azure -> Mint
            e_col = vec3<f32>(
                0.06 + 0.20 * (0.5 + 0.5 * cos(phase + 0.6)),
                0.68 + 0.30 * (0.5 + 0.5 * cos(phase - 1.4)),
                0.94 + 0.06 * (0.5 + 0.5 * sin(phase + 1.1))
            );
        }

        let e_gate = smoothstep(0.018, 0.055, e2);
        let e_body = pow(max(0.0, smoothstep(0.026, 0.55, e2)), 0.85);
        let e_rim = smoothstep(0.012, 0.10, grad_amp) * e_gate;
        let e_curr = smoothstep(0.008, 0.075, j_mag) * e_gate;

        // Crisp concentric orbital shell rings + covalent bridge glow
        let d_out = (e2 - 0.065) / 0.024;
        let outer_ring = exp(-d_out * d_out) * smoothstep(0.008, 0.048, grad_amp);
        let d_mid = (e2 - 0.24) / 0.055;
        let mid_ring = exp(-d_mid * d_mid) * smoothstep(0.010, 0.062, grad_amp);
        let bridge_glow = smoothstep(0.06, 0.38, e2) * nuc_occ;

        let ring_boost = u.visuals.y;
        rgb += e_col * (0.50 * e_body + 0.92 * e_rim * ring_boost + 0.78 * e_curr + 0.48 * bridge_glow) * nuc_occ * orb_gain;
        rgb += vec3<f32>(0.18, 0.98, 1.00) * (1.45 * outer_ring + 0.90 * mid_ring) * ring_boost * nuc_occ * orb_gain;
    }

    // ------------------------------------------------------------------------
    // LAYER 2: RAZOR-SHARP ELECTRIC-VIOLET EM PHOTON SHOCKRINGS (GRADIENT-GATED!)
    // ------------------------------------------------------------------------
    let rip_gain = u.visuals.z;
    if (rip_gain > 0.01 && abs(PiA) > 0.020) {
        let rip_edge = smoothstep(0.008, 0.070, g_rip);
        let rip = smoothstep(0.022, 0.18, abs(PiA)) * (0.20 + 1.35 * rip_edge) * rip_gain;
        let pos_mask = select(0.0, 1.0, PiA >= 0.0);
        let neg_mask = 1.0 - pos_mask;
        rgb += vec3<f32>(
            rip * (0.54 + 0.34 * neg_mask),
            rip * (0.12 + 0.16 * pos_mask),
            rip * (1.15 + 0.25 * pos_mask)
        ) * 0.95;
    }

    // ------------------------------------------------------------------------
    // LAYER 3: COMPACT BLAZING SOLAR-GOLD PROTONS (Q=+1) & CRIMSON ANTIPROTONS (Q=-1)
    // ------------------------------------------------------------------------
    let nuc_gain = u.layers.x;
    if (nuc_gain > 0.01 && abs(rho_B) > 0.0018) {
        if (rho_B > 0.0018) {
            let pos_b = smoothstep(0.0020, 0.024, rho_B);
            let pos_core = smoothstep(0.011, 0.036, rho_B);
            let shimmer = 0.5 + 0.5 * sin(spin_phi);
            let gold = vec3<f32>(2.25 + 0.25 * shimmer, 1.22 + 0.28 * (1.0 - shimmer), 0.08 + 0.08 * shimmer);
            rgb += (gold * pos_b + vec3<f32>(1.20, 0.92, 0.38) * pos_core) * nuc_gain;
        } else {
            let neg_b = smoothstep(0.0020, 0.024, -rho_B);
            let neg_core = smoothstep(0.011, 0.036, -rho_B);
            rgb += (vec3<f32>(2.25, 0.06, 0.65) * neg_b + vec3<f32>(1.25, 0.38, 0.95) * neg_core) * nuc_gain;
        }
    }

    let mapped = aces_tonemap(rgb * u.visuals.x);
    let srgb = pow(mapped, vec3<f32>(1.0 / 2.2));
    return vec4<f32>(srgb, 1.0);
}
`;

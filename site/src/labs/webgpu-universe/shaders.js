// Exact 3D Diamond Crystal WebGPU (WGSL) Physics & Volumetric Raymarching Shaders
// Zero AI, Zero Neural Networks, Zero Atomics — Pure 3D Diamond Lattice Physics
//
// Strict Core WebGPU Spec Compliance:
//   - Max storage buffers per compute stage: 7 (<= 8 guaranteed WebGPU baseline)
//   - Max single buffer size at M = 64 (2,097,152 sites): 100.6 MB (<= 128 MB baseline)
//   - Max workgroups per dimension at M = 64: 64 (<< 65,535 baseline)
//   - All dynamically indexed lookup tables declared var<private> / function var
//   - Hardware-filterable rgba16float 3D volume texture (guaranteed core WebGPU)

export const DIAMOND_COMMON_WGSL = /* wgsl */ `
struct SimParams {
    M: u32,
    preset: u32,
    seed: u32,
    substep: u32,

    dt: f32,
    k_hex: f32,
    m_pi2: f32,
    gamma: f32,

    grav_G: f32,
    sigma0: f32,
    photon_damp: f32,
    quench_bias: f32,

    // Photon injection parameters (used by PHOTON_INJECT_WGSL)
    ph_pos: vec4<f32>, // xyz in [0, 4M], w = radius
    ph_k: vec4<f32>,   // xyz wavevector, w = amplitude
};

// Packed 48-byte per-site state for optimal GPU cache locality & <= 7 storage bindings!
struct SiteState {
    U: vec4<f32>, // SU(2) unit quaternion (u0, u1, u2, u3)
    V: vec4<f32>, // Tangent velocity dU/dt in R^4 (V · U == 0)
    G: vec4<f32>, // (phi, Pi_phi, psi_ph, Pi_ph): Sakharov gravity + curved acoustic photon
};

struct GlobalStats {
    q_net: f32,
    q_pos: f32,
    q_neg: f32,
    wave_e: f32,
    phi_mean: f32,
    phi_min: f32,
    grav_src_mean: f32,
    max_rho: f32,
};

// Conventional cubic 8-site diamond basis in [0, 4)^3 (var<private> for legal dynamic indexing)
var<private> POS8: array<vec3<f32>, 8> = array<vec3<f32>, 8>(
    vec3<f32>(0.0, 0.0, 0.0),
    vec3<f32>(0.0, 2.0, 2.0),
    vec3<f32>(2.0, 0.0, 2.0),
    vec3<f32>(2.0, 2.0, 0.0),
    vec3<f32>(1.0, 1.0, 1.0),
    vec3<f32>(1.0, 3.0, 3.0),
    vec3<f32>(3.0, 1.0, 3.0),
    vec3<f32>(3.0, 3.0, 1.0),
);

// Exact 4 tetrahedral neighbors per sublattice: vec4(dx, dy, dz, nbr_sub)
var<private> NBR_TABLE: array<vec4<i32>, 32> = array<vec4<i32>, 32>(
    vec4<i32>(0,0,0,4), vec4<i32>(0,-1,-1,5), vec4<i32>(-1,0,-1,6), vec4<i32>(-1,-1,0,7),
    vec4<i32>(0,0,0,5), vec4<i32>(0,0,0,4), vec4<i32>(-1,0,0,7), vec4<i32>(-1,0,0,6),
    vec4<i32>(0,0,0,6), vec4<i32>(0,-1,0,7), vec4<i32>(0,0,0,4), vec4<i32>(0,-1,0,5),
    vec4<i32>(0,0,0,7), vec4<i32>(0,0,-1,6), vec4<i32>(0,0,-1,5), vec4<i32>(0,0,0,4),
    vec4<i32>(0,0,0,0), vec4<i32>(0,0,0,1), vec4<i32>(0,0,0,2), vec4<i32>(0,0,0,3),
    vec4<i32>(0,0,0,1), vec4<i32>(0,1,1,0), vec4<i32>(0,0,1,3), vec4<i32>(0,1,0,2),
    vec4<i32>(0,0,0,2), vec4<i32>(0,0,1,3), vec4<i32>(1,0,1,0), vec4<i32>(1,0,0,1),
    vec4<i32>(0,0,0,3), vec4<i32>(0,1,0,2), vec4<i32>(1,0,0,1), vec4<i32>(1,1,0,0),
);

// Exact 16 unique girth-6 chair hexagons per cubic cell (6 vertices each): vec4(dx, dy, dz, sub)
var<private> HEX_VERTS: array<vec4<i32>, 96> = array<vec4<i32>, 96>(
    vec4<i32>(0,0,0,0), vec4<i32>(-1,-1,0,7), vec4<i32>(-1,-1,0,3), vec4<i32>(-1,-1,-1,5), vec4<i32>(-1,0,-1,2), vec4<i32>(-1,0,-1,6),
    vec4<i32>(0,0,0,0), vec4<i32>(-1,-1,0,7), vec4<i32>(-1,-1,0,3), vec4<i32>(-1,-1,-1,6), vec4<i32>(0,-1,-1,1), vec4<i32>(0,-1,-1,5),
    vec4<i32>(0,0,0,0), vec4<i32>(-1,-1,0,7), vec4<i32>(-1,0,0,2), vec4<i32>(-1,0,0,4), vec4<i32>(-1,0,0,3), vec4<i32>(-1,0,-1,6),
    vec4<i32>(0,0,0,0), vec4<i32>(-1,-1,0,7), vec4<i32>(-1,0,0,2), vec4<i32>(-1,0,0,6), vec4<i32>(0,0,0,1), vec4<i32>(0,0,0,4),
    vec4<i32>(0,0,0,0), vec4<i32>(-1,-1,0,7), vec4<i32>(0,-1,0,1), vec4<i32>(0,-1,0,4), vec4<i32>(0,-1,0,3), vec4<i32>(0,-1,-1,5),
    vec4<i32>(0,0,0,0), vec4<i32>(-1,-1,0,7), vec4<i32>(0,-1,0,1), vec4<i32>(0,-1,0,5), vec4<i32>(0,0,0,2), vec4<i32>(0,0,0,4),
    vec4<i32>(0,0,0,0), vec4<i32>(-1,0,-1,6), vec4<i32>(-1,0,-1,2), vec4<i32>(-1,-1,-1,7), vec4<i32>(0,-1,-1,1), vec4<i32>(0,-1,-1,5),
    vec4<i32>(0,0,0,0), vec4<i32>(-1,0,-1,6), vec4<i32>(-1,0,0,3), vec4<i32>(-1,0,0,7), vec4<i32>(0,0,0,1), vec4<i32>(0,0,0,4),
    vec4<i32>(0,0,0,0), vec4<i32>(-1,0,-1,6), vec4<i32>(0,0,-1,1), vec4<i32>(0,0,-1,4), vec4<i32>(0,0,-1,2), vec4<i32>(0,-1,-1,5),
    vec4<i32>(0,0,0,0), vec4<i32>(-1,0,-1,6), vec4<i32>(0,0,-1,1), vec4<i32>(0,0,-1,5), vec4<i32>(0,0,0,3), vec4<i32>(0,0,0,4),
    vec4<i32>(0,0,0,0), vec4<i32>(0,-1,-1,5), vec4<i32>(0,-1,0,3), vec4<i32>(0,-1,0,7), vec4<i32>(0,0,0,2), vec4<i32>(0,0,0,4),
    vec4<i32>(0,0,0,0), vec4<i32>(0,-1,-1,5), vec4<i32>(0,0,-1,2), vec4<i32>(0,0,-1,6), vec4<i32>(0,0,0,3), vec4<i32>(0,0,0,4),
    vec4<i32>(0,0,0,1), vec4<i32>(-1,0,0,6), vec4<i32>(-1,0,0,2), vec4<i32>(-1,0,0,4), vec4<i32>(-1,0,0,3), vec4<i32>(-1,0,0,7),
    vec4<i32>(0,0,0,1), vec4<i32>(-1,0,0,6), vec4<i32>(-1,0,1,3), vec4<i32>(-1,0,0,5), vec4<i32>(-1,1,0,2), vec4<i32>(-1,0,0,7),
    vec4<i32>(0,0,0,1), vec4<i32>(0,0,0,4), vec4<i32>(0,0,0,2), vec4<i32>(0,0,0,6), vec4<i32>(0,0,1,3), vec4<i32>(0,0,0,5),
    vec4<i32>(0,0,0,1), vec4<i32>(0,0,0,4), vec4<i32>(0,0,0,3), vec4<i32>(0,0,0,7), vec4<i32>(0,1,0,2), vec4<i32>(0,0,0,5),
);

// Exact 12 chair hexagons touching each sublattice (0..7): vec4(hx, hy, hz, h_type*6 + slot)
var<private> SITE_HEXES: array<vec4<i32>, 96> = array<vec4<i32>, 96>(
    vec4<i32>(0,0,0,0), vec4<i32>(0,0,0,6), vec4<i32>(0,0,0,12), vec4<i32>(0,0,0,18), vec4<i32>(0,0,0,24), vec4<i32>(0,0,0,30), vec4<i32>(0,0,0,36), vec4<i32>(0,0,0,42), vec4<i32>(0,0,0,48), vec4<i32>(0,0,0,54), vec4<i32>(0,0,0,60), vec4<i32>(0,0,0,66),
    vec4<i32>(0,0,0,22), vec4<i32>(0,0,0,46), vec4<i32>(0,0,0,72), vec4<i32>(0,0,0,78), vec4<i32>(0,0,0,84), vec4<i32>(0,0,0,90), vec4<i32>(0,0,1,50), vec4<i32>(0,0,1,56), vec4<i32>(0,1,0,26), vec4<i32>(0,1,0,32), vec4<i32>(0,1,1,10), vec4<i32>(0,1,1,40),
    vec4<i32>(0,-1,0,94), vec4<i32>(0,0,0,34), vec4<i32>(0,0,0,64), vec4<i32>(0,0,0,86), vec4<i32>(0,0,1,52), vec4<i32>(0,0,1,68), vec4<i32>(1,-1,0,82), vec4<i32>(1,0,0,14), vec4<i32>(1,0,0,20), vec4<i32>(1,0,0,74), vec4<i32>(1,0,1,4), vec4<i32>(1,0,1,38),
    vec4<i32>(0,0,-1,88), vec4<i32>(0,0,0,58), vec4<i32>(0,0,0,70), vec4<i32>(0,0,0,92), vec4<i32>(0,1,0,28), vec4<i32>(0,1,0,62), vec4<i32>(1,0,-1,80), vec4<i32>(1,0,0,16), vec4<i32>(1,0,0,44), vec4<i32>(1,0,0,76), vec4<i32>(1,1,0,2), vec4<i32>(1,1,0,8),
    vec4<i32>(0,0,0,23), vec4<i32>(0,0,0,35), vec4<i32>(0,0,0,47), vec4<i32>(0,0,0,59), vec4<i32>(0,0,0,65), vec4<i32>(0,0,0,71), vec4<i32>(0,0,0,85), vec4<i32>(0,0,0,91), vec4<i32>(0,0,1,51), vec4<i32>(0,1,0,27), vec4<i32>(1,0,0,15), vec4<i32>(1,0,0,75),
    vec4<i32>(0,0,0,89), vec4<i32>(0,0,0,95), vec4<i32>(0,0,1,57), vec4<i32>(0,1,0,33), vec4<i32>(0,1,1,11), vec4<i32>(0,1,1,29), vec4<i32>(0,1,1,41), vec4<i32>(0,1,1,53), vec4<i32>(0,1,1,61), vec4<i32>(0,1,1,67), vec4<i32>(1,0,0,81), vec4<i32>(1,1,1,3),
    vec4<i32>(0,0,0,87), vec4<i32>(0,0,1,69), vec4<i32>(1,0,0,21), vec4<i32>(1,0,0,73), vec4<i32>(1,0,0,79), vec4<i32>(1,0,1,5), vec4<i32>(1,0,1,17), vec4<i32>(1,0,1,37), vec4<i32>(1,0,1,43), vec4<i32>(1,0,1,49), vec4<i32>(1,0,1,55), vec4<i32>(1,1,1,9),
    vec4<i32>(0,0,0,93), vec4<i32>(0,1,0,63), vec4<i32>(1,0,0,45), vec4<i32>(1,0,0,77), vec4<i32>(1,0,0,83), vec4<i32>(1,1,0,1), vec4<i32>(1,1,0,7), vec4<i32>(1,1,0,13), vec4<i32>(1,1,0,19), vec4<i32>(1,1,0,25), vec4<i32>(1,1,0,31), vec4<i32>(1,1,1,39),
);

fn wrap_i(x: i32, M: i32) -> u32 {
    var r = x % M;
    if (r < 0) { r += M; }
    return u32(r);
}

fn site_idx(cx: i32, cy: i32, cz: i32, sub: u32, M: u32) -> u32 {
    let Mi = i32(M);
    let wx = wrap_i(cx, Mi);
    let wy = wrap_i(cy, Mi);
    let wz = wrap_i(cz, Mi);
    return (((wx * M + wy) * M + wz) * 8u) + sub;
}

fn hex_idx(cx: i32, cy: i32, cz: i32, h: u32, M: u32) -> u32 {
    let Mi = i32(M);
    let wx = wrap_i(cx, Mi);
    let wy = wrap_i(cy, Mi);
    let wz = wrap_i(cz, Mi);
    return (((wx * M + wy) * M + wz) * 16u) + h;
}

fn qmul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {
    return vec4<f32>(
        a.x * b.x - a.y * b.y - a.z * b.z - a.w * b.w,
        a.x * b.y + a.y * b.x + a.z * b.w - a.w * b.z,
        a.x * b.z - a.y * b.w + a.z * b.x + a.w * b.y,
        a.x * b.w + a.y * b.z - a.z * b.y + a.w * b.x
    );
}

fn det4(a: vec4<f32>, b: vec4<f32>, c: vec4<f32>, d: vec4<f32>) -> f32 {
    let s0 = a.x * b.y - b.x * a.y;
    let s1 = a.x * b.z - b.x * a.z;
    let s2 = a.x * b.w - b.x * a.w;
    let s3 = a.y * b.z - b.y * a.z;
    let s4 = a.y * b.w - b.y * a.w;
    let s5 = a.z * b.w - b.z * a.w;

    let c5 = c.z * d.w - d.z * c.w;
    let c4 = c.y * d.w - d.y * c.w;
    let c3 = c.y * d.z - d.y * c.z;
    let c2 = c.x * d.w - d.x * c.w;
    let c1 = c.x * d.z - d.x * c.z;
    let c0 = c.x * d.y - d.x * c.y;

    return s0 * c5 - s1 * c4 + s2 * c3 + s3 * c2 - s4 * c1 + s5 * c0;
}

fn pcg_u32(v_in: u32) -> u32 {
    let state = v_in * 747796405u + 2891336453u;
    let word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    return (word >> 22u) ^ word;
}

fn rand01(seed_val: u32) -> f32 {
    return f32(pcg_u32(seed_val)) / 4294967295.0;
}

fn randn(s0: u32, s1: u32) -> f32 {
    let u1 = max(1e-6, rand01(s0));
    let u2 = rand01(s1);
    return sqrt(-2.0 * log(u1)) * cos(6.2831853 * u2);
}

fn min_image(d: vec3<f32>, L: f32) -> vec3<f32> {
    return d - L * round(d / L);
}
`;

// ============================================================================
// SHADER 1: GPU-Side Initializer (All 5 Presets — 2 Storage Bindings)
// ============================================================================
export const INIT_WGSL = DIAMOND_COMMON_WGSL + /* wgsl */ `
@group(0) @binding(0) var<uniform> params: SimParams;
@group(0) @binding(1) var<storage, read_write> STATE_out: array<SiteState>;
@group(0) @binding(2) var<storage, read_write> OBS_out: array<vec4<f32>>;

fn make_skyrmion(pos: vec3<f32>, center: vec3<f32>, L: f32, R_sky: f32, charge: f32, iso_mode: u32) -> vec4<f32> {
    let dr = min_image(pos - center, L);
    let r = length(dr);
    let rhat = select(vec3<f32>(0.0, 0.0, 1.0), dr / r, r > 1e-5);
    let f = 2.0 * atan(pow(R_sky / max(r, 1e-4), 1.65));
    var n = rhat;
    if (charge < 0.0) {
        n.z = -n.z;
    }
    if (iso_mode == 1u) {
        n = vec3<f32>(n.x, -n.y, -n.z);
    } else if (iso_mode == 2u) {
        n = vec3<f32>(-n.x, n.y, -n.z);
    } else if (iso_mode == 3u) {
        n = vec3<f32>(-n.x, -n.y, n.z);
    }
    return vec4<f32>(cos(f), sin(f) * n);
}

fn skyrmion_boost_vel(pos: vec3<f32>, center: vec3<f32>, L: f32, R_sky: f32, charge: f32, iso_mode: u32, vel: vec3<f32>) -> vec4<f32> {
    let eps = 0.05;
    let speed = length(vel);
    if (speed < 1e-5) { return vec4<f32>(0.0); }
    let dir = vel / speed;
    let up = make_skyrmion(pos + eps * dir, center, L, R_sky, charge, iso_mode);
    let um = make_skyrmion(pos - eps * dir, center, L, R_sky, charge, iso_mode);
    return -speed * (up - um) / (2.0 * eps);
}

@compute @workgroup_size(8, 4, 2)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let M = params.M;
    let sub = gid.x & 7u;
    let cx = gid.x >> 3u;
    let cy = gid.y;
    let cz = gid.z;
    if (cx >= M || cy >= M || cz >= M) { return; }

    let idx = (((cx * M + cy) * M + cz) * 8u) + sub;
    let L = 4.0 * f32(M);
    let pos = vec3<f32>(4.0 * f32(cx), 4.0 * f32(cy), 4.0 * f32(cz)) + POS8[sub];
    let center = vec3<f32>(0.5 * L, 0.5 * L, 0.5 * L);

    var U = vec4<f32>(1.0, 0.0, 0.0, 0.0);
    var V = vec4<f32>(0.0);
    var phi = 0.0;
    let Pi_phi = 0.0;

    if (params.preset == 0u) {
        // PRESET 0: COSMIC SNOW (Pure Kibble-Zurek Big Bang — ZERO planted particles!)
        var acc = vec4<f32>(params.quench_bias, 0.0, 0.0, 0.0);
        let k_max = max(2.0, floor(L / 22.0));
        let n_modes = 56u;
        let two_pi_over_L = 6.2831853 / L;
        let k_target = max(1.5, L / 28.0);
        for (var m = 0u; m < n_modes; m = m + 1u) {
            let b = params.seed * 4099u + m * 977u;
            let krange = i32(k_max);
            let span = u32(2 * krange + 1);
            var kx = i32(pcg_u32(b + 1u) % span) - krange;
            var ky = i32(pcg_u32(b + 2u) % span) - krange;
            var kz = i32(pcg_u32(b + 3u) % span) - krange;
            var k2 = f32(kx * kx + ky * ky + kz * kz);
            if (k2 < 0.5) { kx = 1; k2 = 1.0; }
            let kvec = vec3<f32>(f32(kx), f32(ky), f32(kz)) * two_pi_over_L;
            let arg = dot(pos, kvec);
            let k_mag = sqrt(k2);
            let env = exp(-0.32 * (k_mag - k_target) * (k_mag - k_target) / max(1.0, k_target * 0.55));
            let amp = env / sqrt(k_mag);

            let w0 = randn(b + 11u, b + 12u) * amp;
            let p0 = rand01(b + 13u) * 6.2831853;
            let w1 = randn(b + 21u, b + 22u) * amp;
            let p1 = rand01(b + 23u) * 6.2831853;
            let w2 = randn(b + 31u, b + 32u) * amp;
            let p2 = rand01(b + 33u) * 6.2831853;
            let w3 = randn(b + 41u, b + 42u) * amp;
            let p3 = rand01(b + 43u) * 6.2831853;

            acc += vec4<f32>(
                w0 * cos(arg + p0),
                w1 * cos(arg + p1),
                w2 * cos(arg + p2),
                w3 * cos(arg + p3)
            );
        }
        let sb = idx * 73u + params.seed * 131071u;
        let noise = vec4<f32>(
            randn(sb + 1u, sb + 2u),
            randn(sb + 3u, sb + 4u),
            randn(sb + 5u, sb + 6u),
            randn(sb + 7u, sb + 8u)
        );
        U = normalize(acc + 0.22 * noise);
        let v_raw = 0.25 * vec4<f32>(
            randn(sb + 9u, sb + 10u),
            randn(sb + 11u, sb + 12u),
            randn(sb + 13u, sb + 14u),
            randn(sb + 15u, sb + 16u)
        );
        V = v_raw - dot(v_raw, U) * U;
    } else if (params.preset == 1u) {
        // PRESET 1: HELIUM-4 CUBE FUSION (4 x B=+1 in maximally attractive tetrahedron!)
        let d = 10.5;
        let R_sky = 6.2;
        var offs = array<vec3<f32>, 4>(
            vec3<f32>( d,  d,  d),
            vec3<f32>( d, -d, -d),
            vec3<f32>(-d,  d, -d),
            vec3<f32>(-d, -d,  d),
        );
        var isos = array<u32, 4>(0u, 1u, 2u, 3u);
        var U_prod = vec4<f32>(1.0, 0.0, 0.0, 0.0);
        var V_acc = vec4<f32>(0.0);
        for (var k = 0u; k < 4u; k = k + 1u) {
            let ck = center + offs[k];
            let Uk = make_skyrmion(pos, ck, L, R_sky, 1.0, isos[k]);
            let vel = -0.22 * normalize(offs[k]);
            let Vk = skyrmion_boost_vel(pos, ck, L, R_sky, 1.0, isos[k], vel);
            U_prod = qmul(U_prod, Uk);
            V_acc += Vk;
            let rk = length(min_image(pos - ck, L));
            phi -= 0.09 / sqrt(rk * rk + 36.0);
        }
        U = normalize(U_prod);
        V = V_acc - dot(V_acc, U) * U;
    } else if (params.preset == 2u) {
        // PRESET 2: BINARY GW MERGER (2 x B=+1 orbiting -> spinning B=2 Deuteron donut!)
        let R_sky = 6.5;
        let sep = min(15.0, 0.16 * L);
        let c1 = center + vec3<f32>(sep, 0.0, 0.0);
        let c2 = center - vec3<f32>(sep, 0.0, 0.0);
        let U1 = make_skyrmion(pos, c1, L, R_sky, 1.0, 0u);
        let U2 = make_skyrmion(pos, c2, L, R_sky, 1.0, 3u);
        let v_orb = 0.34;
        let V1 = skyrmion_boost_vel(pos, c1, L, R_sky, 1.0, 0u, vec3<f32>(-0.08, v_orb, 0.0));
        let V2 = skyrmion_boost_vel(pos, c2, L, R_sky, 1.0, 3u, vec3<f32>( 0.08, -v_orb, 0.0));
        U = normalize(qmul(U1, U2));
        let V_raw = V1 + V2;
        V = V_raw - dot(V_raw, U) * U;
        let r1 = length(min_image(pos - c1, L));
        let r2 = length(min_image(pos - c2, L));
        phi = -0.14 / sqrt(r1 * r1 + 36.0) - 0.14 / sqrt(r2 * r2 + 36.0);
    } else if (params.preset == 3u) {
        // PRESET 3: MATTER / ANTIMATTER COLLIDER (B=+1 vs B=-1 annihilation fireball!)
        let R_sky = 6.4;
        let sep = min(18.0, 0.20 * L);
        let c1 = center + vec3<f32>(-sep, -1.8, 0.0);
        let c2 = center + vec3<f32>( sep,  1.8, 0.0);
        let U1 = make_skyrmion(pos, c1, L, R_sky,  1.0, 0u);
        let U2 = make_skyrmion(pos, c2, L, R_sky, -1.0, 0u);
        let V1 = skyrmion_boost_vel(pos, c1, L, R_sky,  1.0, 0u, vec3<f32>( 0.55, 0.0, 0.0));
        let V2 = skyrmion_boost_vel(pos, c2, L, R_sky, -1.0, 0u, vec3<f32>(-0.55, 0.0, 0.0));
        U = normalize(qmul(U1, U2));
        let V_raw = V1 + V2;
        V = V_raw - dot(V_raw, U) * U;
        let r1 = length(min_image(pos - c1, L));
        let r2 = length(min_image(pos - c2, L));
        phi = -0.10 / sqrt(r1 * r1 + 36.0) - 0.10 / sqrt(r2 * r2 + 36.0);
    } else {
        // PRESET 4: NUCLEAR SOUP (16..28 x B=+1 / B=-1 clustering & spontaneous fusion!)
        let R_sky = 5.9;
        let n_nuc = min(28u, max(12u, (M * M) / 64u));
        var U_prod = vec4<f32>(1.0, 0.0, 0.0, 0.0);
        var V_acc = vec4<f32>(0.0);
        for (var k = 0u; k < n_nuc; k = k + 1u) {
            let kb = params.seed * 7919u + k * 3571u;
            let px = (0.14 + 0.72 * rand01(kb + 1u)) * L;
            let py = (0.14 + 0.72 * rand01(kb + 2u)) * L;
            let pz = (0.14 + 0.72 * rand01(kb + 3u)) * L;
            let ck = vec3<f32>(px, py, pz);
            let chg = select(-1.0, 1.0, rand01(kb + 4u) < 0.82);
            let iso = k & 3u;
            let rel = min_image(ck - center, L);
            let rel_n = normalize(rel + vec3<f32>(0.01, 0.0, 0.0));
            let swirl = cross(vec3<f32>(0.0, 0.0, 1.0), rel_n) * 0.24 - rel_n * 0.12;
            let Uk = make_skyrmion(pos, ck, L, R_sky, chg, iso);
            let Vk = skyrmion_boost_vel(pos, ck, L, R_sky, chg, iso, swirl);
            U_prod = qmul(U_prod, Uk);
            V_acc += Vk;
            let rk = length(min_image(pos - ck, L));
            phi -= 0.05 / sqrt(rk * rk + 36.0);
        }
        U = normalize(U_prod);
        V = V_acc - dot(V_acc, U) * U;
    }

    STATE_out[idx] = SiteState(U, V, vec4<f32>(phi, Pi_phi, 0.0, 0.0));
    OBS_out[idx] = vec4<f32>(0.0);
}
`;

// ============================================================================
// SHADER 1B: Live Acoustic Photon Pulse Injector (1 Storage Binding)
// ============================================================================
export const PHOTON_INJECT_WGSL = DIAMOND_COMMON_WGSL + /* wgsl */ `
@group(0) @binding(0) var<uniform> params: SimParams;
@group(0) @binding(1) var<storage, read_write> STATE_buf: array<SiteState>;

@compute @workgroup_size(8, 4, 2)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let M = params.M;
    let sub = gid.x & 7u;
    let cx = gid.x >> 3u;
    let cy = gid.y;
    let cz = gid.z;
    if (cx >= M || cy >= M || cz >= M) { return; }

    let idx = (((cx * M + cy) * M + cz) * 8u) + sub;
    let L = 4.0 * f32(M);
    let pos = vec3<f32>(4.0 * f32(cx), 4.0 * f32(cy), 4.0 * f32(cz)) + POS8[sub];

    let dr = min_image(pos - params.ph_pos.xyz, L);
    let r2 = dot(dr, dr);
    let rad = params.ph_pos.w;
    if (r2 > rad * rad * 12.0) { return; }

    let env = params.ph_k.w * exp(-0.5 * r2 / (rad * rad));
    let phase = dot(params.ph_k.xyz, dr);
    let omega = 1.41421356 * length(params.ph_k.xyz);

    var g = STATE_buf[idx].G;
    g.z += env * cos(phase);
    g.w += omega * env * sin(phase);
    STATE_buf[idx].G = g;
}
`;

// ============================================================================
// SHADER 2: PASS 1 — Exact 16*M^3 Chair-Hexagon Skyrme Gradients (4 Storage Bindings)
// ============================================================================
export const HEX_PASS_WGSL = DIAMOND_COMMON_WGSL + /* wgsl */ `
@group(0) @binding(0) var<uniform> params: SimParams;
@group(0) @binding(1) var<storage, read> STATE_in: array<SiteState>;
@group(0) @binding(2) var<storage, read_write> HEX_G0: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> HEX_G1: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> HEX_G2: array<vec4<f32>>;

@compute @workgroup_size(16, 2, 2)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let M = params.M;
    let h = gid.x & 15u;
    let cx = i32(gid.x >> 4u);
    let cy = i32(gid.y);
    let cz = i32(gid.z);
    if (cx >= i32(M) || cy >= i32(M) || cz >= i32(M)) { return; }

    let hid = (((u32(cx) * M + u32(cy)) * M + u32(cz)) * 16u) + h;
    let k_hex = params.k_hex;
    if (k_hex == 0.0) {
        HEX_G0[hid] = vec4<f32>(0.0);
        HEX_G1[hid] = vec4<f32>(0.0);
        HEX_G2[hid] = vec4<f32>(0.0);
        return;
    }

    let base = h * 6u;
    let v0 = HEX_VERTS[base + 0u];
    let v1 = HEX_VERTS[base + 1u];
    let v2 = HEX_VERTS[base + 2u];
    let v3 = HEX_VERTS[base + 3u];
    let v4 = HEX_VERTS[base + 4u];
    let v5 = HEX_VERTS[base + 5u];

    let u0 = STATE_in[site_idx(cx + v0.x, cy + v0.y, cz + v0.z, u32(v0.w), M)].U;
    let u1 = STATE_in[site_idx(cx + v1.x, cy + v1.y, cz + v1.z, u32(v1.w), M)].U;
    let u2 = STATE_in[site_idx(cx + v2.x, cy + v2.y, cz + v2.z, u32(v2.w), M)].U;
    let u3 = STATE_in[site_idx(cx + v3.x, cy + v3.y, cz + v3.z, u32(v3.w), M)].U;
    let u4 = STATE_in[site_idx(cx + v4.x, cy + v4.y, cz + v4.z, u32(v4.w), M)].U;
    let u5 = STATE_in[site_idx(cx + v5.x, cy + v5.y, cz + v5.z, u32(v5.w), M)].U;

    let D0 = u3 - u0;
    let D1 = u4 - u1;
    let D2 = u5 - u2;

    let n0 = dot(D0, D0);
    let n1 = dot(D1, D1);
    let n2 = dot(D2, D2);
    let d01 = dot(D0, D1);
    let d02 = dot(D0, D2);
    let d12 = dot(D1, D2);

    HEX_G0[hid] = k_hex * ((n1 + n2) * D0 - d01 * D1 - d02 * D2);
    HEX_G1[hid] = k_hex * ((n0 + n2) * D1 - d01 * D0 - d12 * D2);
    HEX_G2[hid] = k_hex * ((n0 + n1) * D2 - d02 * D0 - d12 * D1);
}
`;

// ============================================================================
// SHADER 3: PASS 2 — Exact 8*M^3 Symplectic Geodesic Step (7 Storage Bindings <= 8!)
// ============================================================================
export const SITE_STEP_WGSL = DIAMOND_COMMON_WGSL + /* wgsl */ `
@group(0) @binding(0) var<uniform> params: SimParams;
@group(0) @binding(1) var<storage, read> STATE_in: array<SiteState>;
@group(0) @binding(2) var<storage, read> HEX_G0: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> HEX_G1: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> HEX_G2: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> stats: GlobalStats;
@group(0) @binding(6) var<storage, read_write> STATE_out: array<SiteState>;
@group(0) @binding(7) var<storage, read_write> OBS_out: array<vec4<f32>>;

fn log_tangent(u: vec4<f32>, v: vec4<f32>) -> vec4<f32> {
    let c = clamp(dot(u, v), -0.99999, 0.99999);
    let th = acos(c);
    let sth = sqrt(max(1e-10, 1.0 - c * c));
    let scale = min(2.4, select(1.0 + th * th * 0.1666667, th / sth, th > 1e-3));
    return scale * (v - c * u);
}

@compute @workgroup_size(8, 4, 2)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let M = params.M;
    let sub = gid.x & 7u;
    let cx = i32(gid.x >> 3u);
    let cy = i32(gid.y);
    let cz = i32(gid.z);
    if (cx >= i32(M) || cy >= i32(M) || cz >= i32(M)) { return; }

    let idx = (((u32(cx) * M + u32(cy)) * M + u32(cz)) * 8u) + sub;

    let st = STATE_in[idx];
    let U = st.U;
    let V = st.V;
    let G = st.G;
    let phi = G.x;
    let Pi_phi = G.y;
    let psi_ph = G.z;
    let Pi_ph = G.w;

    let phi_c = clamp(phi, -0.42, 0.42);
    let exp_phi = exp(phi_c);

    // 1. Gather 4 tetrahedral nearest neighbors
    var F_u = vec4<f32>(0.0);
    var e_nn_local = 0.0;
    var f_grav_lap = 0.0;
    var lap_ph = 0.0;

    var Un: array<vec4<f32>, 4>;
    let nb_base = sub * 4u;
    for (var d = 0u; d < 4u; d = d + 1u) {
        let nb = NBR_TABLE[nb_base + d];
        let nidx = site_idx(cx + nb.x, cy + nb.y, cz + nb.z, u32(nb.w), M);
        let st_j = STATE_in[nidx];
        let Uj = st_j.U;
        let Gj = st_j.G;
        Un[d] = Uj;

        let phij_c = clamp(Gj.x, -0.42, 0.42);
        let k_bond = 4.0 * exp(0.5 * (phi_c + phij_c));
        F_u += k_bond * Uj;

        let g0 = dot(U, Uj);
        e_nn_local += 2.0 * (1.0 - g0);

        let dphi = clamp(Gj.x - phi, -0.6, 0.6);
        f_grav_lap += sinh(dphi);

        lap_ph += (Gj.z - psi_ph);
    }

    // 2. Pion mass force
    F_u.x += exp_phi * params.m_pi2;

    // 3. Gather exact 12 Chair-Hexagon Skyrme gradients (zero atomics!)
    if (params.k_hex != 0.0) {
        let hx_base = sub * 12u;
        for (var k = 0u; k < 12u; k = k + 1u) {
            let entry = SITE_HEXES[hx_base + k];
            let hslot = u32(entry.w);
            let h_type = hslot / 6u;
            let slot = hslot - h_type * 6u;
            let hid = hex_idx(cx + entry.x, cy + entry.y, cz + entry.z, h_type, M);
            var gvec: vec4<f32>;
            if (slot == 0u || slot == 3u) {
                gvec = HEX_G0[hid];
            } else if (slot == 1u || slot == 4u) {
                gvec = HEX_G1[hid];
            } else {
                gvec = HEX_G2[hid];
            }
            if (slot < 3u) {
                F_u += gvec;
            } else {
                F_u -= gvec;
            }
        }
    }

    // 4. Symplectic geodesic step on S^3 with exact Einstein kinetic metric factor
    let F_perp = F_u - dot(F_u, U) * U;
    let exp_3phi = exp_phi * exp_phi * exp_phi;
    var A_u = 0.25 * exp_3phi * F_perp;
    let anorm = length(A_u);
    if (anorm > 65.0) {
        A_u *= (65.0 / anorm);
    }

    let dt = params.dt;
    let damp = exp(-params.gamma * dt);

    var V_mid = (V + dt * A_u) * damp;
    V_mid -= dot(V_mid, U) * U;
    let vnorm = length(V_mid);
    let ang = dt * vnorm;
    let sin_over_v = select(dt, sin(ang) / vnorm, vnorm > 1e-6);
    let cos_a = cos(ang);
    let U_new = normalize(cos_a * U + sin_over_v * V_mid);
    var V_new = -sin(ang) * vnorm * U + cos_a * V_mid;
    V_new -= dot(V_new, U_new) * U_new;

    // 5. Live Dynamical Sakharov Gravity (phi, Pi_phi) with c_grav == c_diamond
    let e_pi_local = params.m_pi2 * (1.0 - U.x);
    let e_kin_local = 2.0 * dot(V, V);
    let grav_src = exp_phi * (e_nn_local + e_pi_local) + 3.0 * (e_kin_local / max(0.25, exp_3phi));

    var phi_new = 0.0;
    var Pi_phi_new = 0.0;
    if (params.grav_G > 0.0001) {
        let sigma0 = params.sigma0;
        let src_centered = params.grav_G * (grav_src - stats.grav_src_mean);
        let f_phi = sigma0 * f_grav_lap - src_centered - 0.15 * sigma0 * stats.phi_mean;
        let g_damp = exp(-(0.04 + 0.35 * params.gamma) * dt);
        Pi_phi_new = (Pi_phi + dt * f_phi) * g_damp;
        phi_new = clamp(phi + dt * (Pi_phi_new / sigma0), -0.45, 0.45);
    }

    // 6. Live Curved-Metric Acoustic Photon: c_ph(phi) = c_diamond * exp(2 * phi)
    let ph_damp = exp(-params.photon_damp * dt);
    let Pi_ph_new = (Pi_ph + dt * lap_ph) * ph_damp;
    let exp_4phi = exp_3phi * exp_phi;
    let psi_ph_new = psi_ph + dt * exp_4phi * Pi_ph_new;

    STATE_out[idx] = SiteState(U_new, V_new, vec4<f32>(phi_new, Pi_phi_new, psi_ph_new, Pi_ph_new));

    // 7. Observables: exact local baryon density rho_B, pure kinetic wave energy, phi, photon intensity
    if (params.substep == 1u) {
        let t0 = log_tangent(U, Un[0]);
        let t1 = log_tangent(U, Un[1]);
        let t2 = log_tangent(U, Un[2]);
        let t3 = log_tangent(U, Un[3]);

        let d_sum = det4(U, t0, t1, t2)
                  + det4(U, t0, t3, t1)
                  + det4(U, t0, t2, t3)
                  + det4(U, t1, t3, t2);
        let sgn = select(-1.0, 1.0, sub < 4u);
        let rho_B = (-sgn * 0.025330296) * d_sum;

        // Pure kinetic wave energy keeps static nucleons crystal-clear while shockwaves blaze gold!
        let wave_e = e_kin_local;
        let ph_I = psi_ph_new * psi_ph_new + 0.35 * Pi_ph_new * Pi_ph_new;

        OBS_out[idx] = vec4<f32>(rho_B, wave_e, phi_new, ph_I);
    }
}
`;

// ============================================================================
// SHADER 4: Pack Crisp (2M)^3 Hardware-Filterable rgba16float 3D Volume Texture
// ============================================================================
export const PACK_VOLUME_WGSL = DIAMOND_COMMON_WGSL + /* wgsl */ `
@group(0) @binding(0) var<uniform> params: SimParams;
@group(0) @binding(1) var<storage, read> OBS_in: array<vec4<f32>>;
@group(0) @binding(2) var vol_tex: texture_storage_3d<rgba16float, write>;

@compute @workgroup_size(4, 4, 4)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let M = params.M;
    let dim = M * 2u;
    if (gid.x >= dim || gid.y >= dim || gid.z >= dim) { return; }

    let cx = i32(gid.x >> 1u);
    let cy = i32(gid.y >> 1u);
    let cz = i32(gid.z >> 1u);
    let ox = gid.x & 1u;
    let oy = gid.y & 1u;
    let oz = gid.z & 1u;
    let oct = (ox << 2u) | (oy << 1u) | oz;

    var val = vec4<f32>(0.0);

    if (oct == 0u) {
        val = 0.5 * (OBS_in[site_idx(cx, cy, cz, 0u, M)] + OBS_in[site_idx(cx, cy, cz, 4u, M)]);
    } else if (oct == 3u) {
        val = 0.5 * (OBS_in[site_idx(cx, cy, cz, 1u, M)] + OBS_in[site_idx(cx, cy, cz, 5u, M)]);
    } else if (oct == 5u) {
        val = 0.5 * (OBS_in[site_idx(cx, cy, cz, 2u, M)] + OBS_in[site_idx(cx, cy, cz, 6u, M)]);
    } else if (oct == 6u) {
        val = 0.5 * (OBS_in[site_idx(cx, cy, cz, 3u, M)] + OBS_in[site_idx(cx, cy, cz, 7u, M)]);
    } else if (oct == 4u) {
        val = 0.25 * (
            OBS_in[site_idx(cx, cy, cz, 2u, M)] +
            OBS_in[site_idx(cx, cy, cz, 3u, M)] +
            OBS_in[site_idx(cx + 1, cy, cz, 0u, M)] +
            OBS_in[site_idx(cx, cy, cz, 4u, M)]
        );
    } else if (oct == 2u) {
        val = 0.25 * (
            OBS_in[site_idx(cx, cy, cz, 1u, M)] +
            OBS_in[site_idx(cx, cy, cz, 3u, M)] +
            OBS_in[site_idx(cx, cy + 1, cz, 0u, M)] +
            OBS_in[site_idx(cx, cy, cz, 4u, M)]
        );
    } else if (oct == 1u) {
        val = 0.25 * (
            OBS_in[site_idx(cx, cy, cz, 1u, M)] +
            OBS_in[site_idx(cx, cy, cz, 2u, M)] +
            OBS_in[site_idx(cx, cy, cz + 1, 0u, M)] +
            OBS_in[site_idx(cx, cy, cz, 4u, M)]
        );
    } else {
        val = 0.25 * (
            OBS_in[site_idx(cx, cy, cz, 5u, M)] +
            OBS_in[site_idx(cx, cy, cz, 6u, M)] +
            OBS_in[site_idx(cx, cy, cz, 7u, M)] +
            OBS_in[site_idx(cx + 1, cy + 1, cz + 1, 0u, M)]
        );
    }

    textureStore(vol_tex, vec3<i32>(gid), val);
}
`;

// ============================================================================
// SHADER 5A & 5B: Exact Zero-Atomic Tree Reduction (3 Storage Bindings)
// ============================================================================
export const REDUCE_SLICE_WGSL = DIAMOND_COMMON_WGSL + /* wgsl */ `
@group(0) @binding(0) var<uniform> params: SimParams;
@group(0) @binding(1) var<storage, read> OBS_in: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> STATE_in: array<SiteState>;
@group(0) @binding(3) var<storage, read_write> slice_out: array<GlobalStats>;

var<workgroup> sh_qnet: array<f32, 64>;
var<workgroup> sh_qpos: array<f32, 64>;
var<workgroup> sh_qneg: array<f32, 64>;
var<workgroup> sh_wave: array<f32, 64>;
var<workgroup> sh_phi: array<f32, 64>;
var<workgroup> sh_pmin: array<f32, 64>;
var<workgroup> sh_gsrc: array<f32, 64>;
var<workgroup> sh_mrho: array<f32, 64>;

@compute @workgroup_size(64)
fn main(
    @builtin(workgroup_id) wgid: vec3<u32>,
    @builtin(local_invocation_id) lid: vec3<u32>
) {
    let M = params.M;
    let cx = wgid.x;
    let cxi = i32(cx);
    let tid = lid.x;
    let per_slice = M * M * 8u;
    let base = cx * per_slice;

    var qnet = 0.0;
    var qpos = 0.0;
    var qneg = 0.0;
    var wave = 0.0;
    var phis = 0.0;
    var pmin = 0.0;
    var gsrc = 0.0;
    var mrho = 0.0;

    for (var i = tid; i < per_slice; i = i + 64u) {
        let idx = base + i;
        let ob = OBS_in[idx];
        let st = STATE_in[idx];
        let r = ob.x;
        qnet += r;
        qpos += max(0.0, r);
        qneg += max(0.0, -r);
        wave += ob.y;
        phis += ob.z;
        pmin = min(pmin, ob.z);
        mrho = max(mrho, abs(r));

        // Exact gravitational source average from local state & 4 NN bonds (keeps <phi> == 0!)
        let sub = i & 7u;
        let cell_in_slice = i >> 3u;
        let cyi = i32(cell_in_slice / M);
        let czi = i32(cell_in_slice - u32(cyi) * M);
        let nb_base = sub * 4u;
        var e_nn = 0.0;
        for (var d = 0u; d < 4u; d = d + 1u) {
            let nb = NBR_TABLE[nb_base + d];
            let nidx = site_idx(cxi + nb.x, cyi + nb.y, czi + nb.z, u32(nb.w), M);
            e_nn += 2.0 * (1.0 - dot(st.U, STATE_in[nidx].U));
        }
        let e_pi = params.m_pi2 * (1.0 - st.U.x);
        let e_kin = 2.0 * dot(st.V, st.V);
        let phi_c = clamp(st.G.x, -0.42, 0.42);
        let ep = exp(phi_c);
        gsrc += ep * (e_nn + e_pi) + 3.0 * (e_kin / max(0.25, ep * ep * ep));
    }

    sh_qnet[tid] = qnet;
    sh_qpos[tid] = qpos;
    sh_qneg[tid] = qneg;
    sh_wave[tid] = wave;
    sh_phi[tid] = phis;
    sh_pmin[tid] = pmin;
    sh_gsrc[tid] = gsrc;
    sh_mrho[tid] = mrho;
    workgroupBarrier();

    for (var stride = 32u; stride > 0u; stride = stride >> 1u) {
        if (tid < stride) {
            sh_qnet[tid] += sh_qnet[tid + stride];
            sh_qpos[tid] += sh_qpos[tid + stride];
            sh_qneg[tid] += sh_qneg[tid + stride];
            sh_wave[tid] += sh_wave[tid + stride];
            sh_phi[tid]  += sh_phi[tid + stride];
            sh_pmin[tid]  = min(sh_pmin[tid], sh_pmin[tid + stride]);
            sh_gsrc[tid] += sh_gsrc[tid + stride];
            sh_mrho[tid]  = max(sh_mrho[tid], sh_mrho[tid + stride]);
        }
        workgroupBarrier();
    }

    if (tid == 0u) {
        slice_out[cx] = GlobalStats(
            sh_qnet[0], sh_qpos[0], sh_qneg[0], sh_wave[0],
            sh_phi[0], sh_pmin[0], sh_gsrc[0], sh_mrho[0]
        );
    }
}
`;

export const REDUCE_FINAL_WGSL = DIAMOND_COMMON_WGSL + /* wgsl */ `
@group(0) @binding(0) var<uniform> params: SimParams;
@group(0) @binding(1) var<storage, read> slice_in: array<GlobalStats>;
@group(0) @binding(2) var<storage, read_write> global_out: GlobalStats;

@compute @workgroup_size(1)
fn main() {
    let M = params.M;
    var qnet = 0.0;
    var qpos = 0.0;
    var qneg = 0.0;
    var wave = 0.0;
    var phis = 0.0;
    var pmin = 0.0;
    var gsrc = 0.0;
    var mrho = 0.0;

    for (var cx = 0u; cx < M; cx = cx + 1u) {
        let s = slice_in[cx];
        qnet += s.q_net;
        qpos += s.q_pos;
        qneg += s.q_neg;
        wave += s.wave_e;
        phis += s.phi_mean;
        pmin = min(pmin, s.phi_min);
        gsrc += s.grav_src_mean;
        mrho = max(mrho, s.max_rho);
    }

    let inv_N = 1.0 / f32(8u * M * M * M);
    global_out = GlobalStats(
        qnet,
        qpos,
        qneg,
        wave,
        phis * inv_N,
        pmin,
        gsrc * inv_N,
        mrho
    );
}
`;

// ============================================================================
// SHADER 6: Calibrated Cinematic 3D Volumetric + Glossy Isosurface Raymarcher
// ============================================================================
export const RAYMARCH_WGSL = /* wgsl */ `
struct RenderUniforms {
    cam_pos: vec4<f32>,    // xyz in [-1, 1] box space, w = fov_tan
    cam_right: vec4<f32>,  // xyz, w = aspect
    cam_up: vec4<f32>,     // xyz, w = time
    cam_fwd: vec4<f32>,    // xyz, w = vol_dim (2*M)
    layers: vec4<f32>,     // x = matter_gain, y = grav_gain, z = wave_gain, w = photon_gain
    visuals: vec4<f32>,    // x = exposure, y = box_wire, z = slice_z (0..1, 1=full), w = iso_gloss
};

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var vol_tex: texture_3d<f32>;
@group(0) @binding(2) var vol_samp: sampler;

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
    out.uv = p;
    return out;
}

fn intersect_box(ro: vec3<f32>, rd: vec3<f32>, bmin: vec3<f32>, bmax: vec3<f32>) -> vec2<f32> {
    let safe_rd = select(rd, vec3<f32>(1e-7), abs(rd) < vec3<f32>(1e-7));
    let inv_rd = 1.0 / safe_rd;
    let t0s = (bmin - ro) * inv_rd;
    let t1s = (bmax - ro) * inv_rd;
    let tsmall = min(t0s, t1s);
    let tbig = max(t0s, t1s);
    let tnear = max(max(tsmall.x, tsmall.y), tsmall.z);
    let tfar = min(min(tbig.x, tbig.y), tbig.z);
    return vec2<f32>(tnear, tfar);
}

fn ign(p: vec2<f32>) -> f32 {
    return fract(52.9829189 * fract(dot(p, vec2<f32>(0.06711056, 0.00583715))));
}

fn aces_tonemap(x: vec3<f32>) -> vec3<f32> {
    let a = 2.51;
    let b = 0.03;
    let c = 2.43;
    let d = 0.59;
    let e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), vec3<f32>(0.0), vec3<f32>(1.0));
}

fn box_edge_glow(p: vec3<f32>) -> f32 {
    let a = abs(p) - vec3<f32>(0.5);
    let dx = abs(a.x);
    let dy = abs(a.y);
    let dz = abs(a.z);
    let e_xy = max(dx, dy);
    let e_xz = max(dx, dz);
    let e_yz = max(dy, dz);
    let d_edge = min(e_xy, min(e_xz, e_yz));
    return smoothstep(0.0045, 0.0007, d_edge);
}

@fragment
fn fs_main(in: VSOut) -> @location(0) vec4<f32> {
    let aspect = u.cam_right.w;
    let fov_tan = u.cam_pos.w;

    let rad2 = dot(in.uv * vec2<f32>(aspect * 0.65, 0.85), in.uv * vec2<f32>(aspect * 0.65, 0.85));
    let bg = mix(vec3<f32>(0.018, 0.028, 0.056), vec3<f32>(0.004, 0.006, 0.014), clamp(rad2 * 0.72, 0.0, 1.0));

    let ro = u.cam_pos.xyz;
    let rd = normalize(
        u.cam_fwd.xyz +
        in.uv.x * aspect * fov_tan * u.cam_right.xyz +
        in.uv.y * fov_tan * u.cam_up.xyz
    );

    let slice_max = -0.5 + u.visuals.z;
    let bmin = vec3<f32>(-0.5, -0.5, -0.5);
    let bmax = vec3<f32>( 0.5,  0.5, slice_max);
    let hit = intersect_box(ro, rd, bmin, bmax);

    if (hit.x > hit.y || hit.y < 0.0) {
        return vec4<f32>(pow(aces_tonemap(bg), vec3<f32>(1.0 / 2.2)), 1.0);
    }

    let t_start = max(0.0, hit.x);
    let t_end = hit.y;
    let path_len = t_end - t_start;

    let N_STEPS = 136u;
    let dt = max(0.004, path_len / f32(N_STEPS));
    let jitter = ign(in.pos.xy + vec2<f32>(fract(u.cam_up.w * 7.13) * 64.0, 0.0));
    var t = t_start + dt * jitter;

    let inv_dim = 1.0 / max(16.0, u.cam_fwd.w);
    let matter_gain = u.layers.x;
    let grav_gain = u.layers.y;
    let wave_gain = u.layers.z;
    let photon_gain = u.layers.w;
    let gloss = u.visuals.w;

    let light_dir = normalize(u.cam_right.xyz * 0.55 + u.cam_up.xyz * 0.72 - u.cam_fwd.xyz * 0.42);
    let rim_dir = normalize(-u.cam_right.xyz * 0.65 - u.cam_up.xyz * 0.35 - u.cam_fwd.xyz * 0.65);

    var accum_rgb = vec3<f32>(0.0);
    var trans = 1.0;

    if (u.visuals.y > 0.5 && hit.x > 0.0) {
        let p_front = ro + rd * hit.x;
        let eg = box_edge_glow(p_front);
        accum_rgb += vec3<f32>(0.22, 0.46, 0.82) * eg * 0.44;
    }

    for (var s = 0u; s < N_STEPS; s = s + 1u) {
        if (t > t_end || trans < 0.018) { break; }
        let p = ro + rd * t;
        let uvw = p + vec3<f32>(0.5);
        let smp = textureSampleLevel(vol_tex, vol_samp, uvw, 0.0);

        let rho = smp.x;                  // exact signed baryon density (peaks ~ 0.004..0.008)
        let abs_rho = abs(rho);
        let wave_e = max(0.0, smp.y);     // pure kinetic wave / shockwave energy
        let well = max(0.0, -smp.z);      // Sakharov gravity well depth (-phi)
        let ph_I = max(0.0, smp.w);       // curved-metric acoustic photon intensity

        var emit = vec3<f32>(0.0);
        var sigma_a = 0.0;

        // ---- LAYER 1: MATTER (CYAN) & ANTIMATTER (ROSE-AMBER) TOPOLOGICAL CORES ----
        if (matter_gain > 0.01 && abs_rho > 0.00042) {
            // Calibrated to exact B=+-1 diamond Skyrmion peak rho_B in [0.0005, 0.0085]
            let d_norm = smoothstep(0.00048, 0.0040, abs_rho);
            let core_hot = smoothstep(0.0026, 0.0082, abs_rho);

            let is_matter = rho >= 0.0;
            let col_outer = select(vec3<f32>(1.00, 0.14, 0.46), vec3<f32>(0.02, 0.88, 1.00), is_matter);
            let col_inner = select(vec3<f32>(1.00, 0.78, 0.36), vec3<f32>(0.78, 0.99, 1.00), is_matter);
            let base_col = mix(col_outer, col_inner, core_hot);

            var shade = 1.0;
            var spec = vec3<f32>(0.0);
            if (gloss > 0.05 && d_norm > 0.18) {
                let h = inv_dim * 1.25;
                let gx = abs(textureSampleLevel(vol_tex, vol_samp, uvw + vec3<f32>(h, 0.0, 0.0), 0.0).x)
                       - abs(textureSampleLevel(vol_tex, vol_samp, uvw - vec3<f32>(h, 0.0, 0.0), 0.0).x);
                let gy = abs(textureSampleLevel(vol_tex, vol_samp, uvw + vec3<f32>(0.0, h, 0.0), 0.0).x)
                       - abs(textureSampleLevel(vol_tex, vol_samp, uvw - vec3<f32>(0.0, h, 0.0), 0.0).x);
                let gz = abs(textureSampleLevel(vol_tex, vol_samp, uvw + vec3<f32>(0.0, 0.0, h), 0.0).x)
                       - abs(textureSampleLevel(vol_tex, vol_samp, uvw - vec3<f32>(0.0, 0.0, h), 0.0).x);
                let gvec = vec3<f32>(gx, gy, gz);
                let glen = length(gvec);
                if (glen > 1e-6) {
                    let N = -gvec / glen;
                    let ndl = max(0.0, dot(N, light_dir));
                    let ndr = max(0.0, dot(N, rim_dir));
                    let half_v = normalize(light_dir - rd);
                    let sp = pow(max(0.0, dot(N, half_v)), 26.0);
                    let fres = pow(max(0.0, 1.0 - abs(dot(N, -rd))), 2.5);
                    shade = mix(1.0, 0.42 + 0.90 * ndl + 0.38 * ndr, gloss);
                    spec = (vec3<f32>(0.96, 0.99, 1.0) * sp * 1.55 + col_outer * fres * 1.05) * gloss;
                }
            }

            let density = (d_norm * d_norm * 15.0 + core_hot * 24.0) * matter_gain;
            emit += (base_col * shade * 2.4 + spec * 1.4) * density;
            sigma_a += density * 0.88;
        }

        // ---- LAYER 2: SAKHAROV GRAVITY WELL HALOS (DEEP INDIGO / VIOLET) ----
        if (grav_gain > 0.01 && well > 0.004) {
            let g_val = smoothstep(0.005, 0.075, well);
            let g_col = mix(vec3<f32>(0.18, 0.22, 0.88), vec3<f32>(0.64, 0.26, 1.00), smoothstep(0.018, 0.11, well));
            let g_dens = g_val * g_val * 2.6 * grav_gain;
            emit += g_col * g_dens * 0.95;
            sigma_a += g_dens * 0.16;
        }

        // ---- LAYER 3: KINETIC PION SHOCKWAVES & ANNIHILATION FIREBALLS ----
        if (wave_gain > 0.01 && wave_e > 0.012) {
            let w_val = smoothstep(0.015, 0.45, wave_e);
            let w_hot = smoothstep(0.22, 1.15, wave_e);
            let w_col = mix(vec3<f32>(0.06, 0.78, 0.60), vec3<f32>(1.00, 0.62, 0.10), w_val);
            let w_final = mix(w_col, vec3<f32>(1.00, 0.96, 0.80), w_hot);
            let w_dens = (w_val * 2.3 + w_hot * 5.6) * wave_gain;
            emit += w_final * w_dens * 0.86;
            sigma_a += w_dens * 0.20;
        }

        // ---- LAYER 4: LIVE CURVED-METRIC ACOUSTIC PHOTON PULSE (SOLAR GOLD) ----
        if (photon_gain > 0.01 && ph_I > 0.004) {
            let p_val = smoothstep(0.004, 0.30, ph_I);
            let p_col = mix(vec3<f32>(1.00, 0.78, 0.22), vec3<f32>(1.00, 0.99, 0.92), p_val);
            let p_dens = p_val * 14.0 * photon_gain;
            emit += p_col * p_dens * 2.0;
            sigma_a += p_dens * 0.12;
        }

        if (sigma_a > 1e-5 || dot(emit, emit) > 1e-9) {
            let alpha = 1.0 - exp(-sigma_a * dt);
            let step_contrib = select(emit * dt, emit * (alpha / sigma_a), sigma_a > 1e-4);
            accum_rgb += trans * step_contrib;
            trans *= (1.0 - alpha);
        }

        t += dt;
    }

    if (u.visuals.y > 0.5) {
        let p_back = ro + rd * t_end;
        let eg = box_edge_glow(p_back);
        accum_rgb += trans * vec3<f32>(0.15, 0.30, 0.58) * eg * 0.34;
    }

    let final_lin = (accum_rgb + trans * bg) * u.visuals.x;
    let mapped = aces_tonemap(final_lin);
    let srgb = pow(mapped, vec3<f32>(1.0 / 2.2));
    return vec4<f32>(srgb, 1.0);
}
`;

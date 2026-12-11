// Universal WebGL2 MRT Backend for Coherence Cosmos (v3 — 4-Law Continuous Field Physics)
// Exact 1-to-1 mathematical & visual parity with the WebGPU WGSL shaders:
//   1. Frictionless Thermal O(3) Baby Skyrmion Nuclei (Protons Q=+1, Antiprotons Q=-1)
//   2. Live Long-Range Hyperbolic EM Wave Field (A0, PiA) + Gauge-Invariant +Q*E Lorentz Force
//   3. Cubic-Quintic Quantum Electron Solitons psi_e (-g2*|psi|^2 + g4*|psi|^4)
//   4. Live Out-of-Plane Magnetic Field Bz (packed in texV.a) + Exact Work-Free Gyrotropic Rotation (n x v)
// Zero external dependencies, works over plain HTTP on LAN with zero certificate warnings!

const VS_QUAD = `#version 300 es
precision highp float;
out vec2 v_uv;
void main() {
    vec2 p = vec2(float((gl_VertexID & 1) << 2) - 1.0, float((gl_VertexID & 2) << 1) - 1.0);
    gl_Position = vec4(p, 0.0, 1.0);
    v_uv = p * 0.5 + 0.5;
}
`;

const COMMON_GLSL = `
precision highp float;
precision highp int;

uniform int u_L;
uniform int u_preset;
uniform uint u_seed;
uniform int u_stepCount;

uniform float u_dt;
uniform float u_gammaN;
uniform float u_k4;
uniform float u_mPi2;

uniform float u_qpForce;
uniform float u_qe;
uniform float u_alphaP;
uniform float u_alphaE;

uniform float u_cA2;
uniform float u_kD2;
uniform float u_gammaA;
uniform float u_inv2me;

uniform float u_g2;
uniform float u_muE;
uniform float u_etaE;
uniform float u_baryonBias;

uniform vec4 u_magNL;    // x = g4, y = qB, z = B0, w = alpha_B
uniform vec4 u_brushPos; // x, y in [0, L), z = mode (0=proton,1=anti,2=free e-,3=2p atom,4=photon), w = radius

ivec2 wrapXY(ivec2 p, int L) {
    return ((p % L) + L) % L;
}

uint pcg_u32(uint v_in) {
    uint state = v_in * 747796405u + 2891336453u;
    uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    return (word >> 22u) ^ word;
}

float rand01(uint s) {
    return float(pcg_u32(s)) / 4294967295.0;
}

float randn(uint s0, uint s1) {
    float u1 = max(1e-6, rand01(s0));
    float u2 = rand01(s1);
    return sqrt(-2.0 * log(u1)) * cos(6.2831853 * u2);
}

vec2 minImg(vec2 d, float Lf) {
    return d - Lf * floor(d / Lf + 0.5);
}

vec2 skyStereo(vec2 pos, vec2 center, float Lf, float R_sky, float chg, float phase) {
    vec2 dr = minImg(pos - center, Lf);
    float r = length(dr) + 1e-3;
    float mag = min(80.0, pow(max(1e-5, R_sky / r), 1.55));
    float th = atan(dr.y, dr.x) * chg + phase;
    return vec2(mag * cos(th), mag * sin(th));
}

vec3 stereoToN(vec2 W) {
    float w2 = dot(W, W);
    float inv = 1.0 / (1.0 + w2);
    return normalize(vec3(2.0 * W.x * inv, 2.0 * W.y * inv, (1.0 - w2) * inv));
}

vec3 skyVel(vec2 pos, vec2 center, float Lf, float R_sky, float chg, float phase, vec2 vel) {
    float sp = length(vel);
    if (sp < 1e-5) return vec3(0.0);
    vec2 dir = vel / sp;
    float eps = 0.08;
    vec3 np = stereoToN(skyStereo(pos + eps * dir, center, Lf, R_sky, chg, phase));
    vec3 nm = stereoToN(skyStereo(pos - eps * dir, center, Lf, R_sky, chg, phase));
    return -sp * (np - nm) / (2.0 * eps);
}
`;

// SHADER 1: Initializer (MRT: outN, outV=(v, Bz), outF=(A0, PiA, psi))
const INIT_FS = `#version 300 es
${COMMON_GLSL}
layout(location = 0) out vec4 outN;
layout(location = 1) out vec4 outV;
layout(location = 2) out vec4 outF;

void main() {
    ivec2 gid = ivec2(gl_FragCoord.xy);
    int L = u_L;
    float Lf = float(L);
    vec2 pos = vec2(gid) + 0.5;
    vec2 center = vec2(0.5 * Lf);
    uint idx = uint(gid.y * L + gid.x);

    vec3 n = vec3(0.0, 0.0, 1.0);
    vec3 v = vec3(0.0);
    float A0 = 0.0;
    float PiA = 0.0;
    vec2 psi = vec2(0.0);
    float B0 = u_magNL.z;

    if (u_preset == 0) {
        // PRESET 0: COSMIC GENESIS (Pure Kibble-Zurek Snow -> Moving Protons, Antiprotons, Atoms & Molecules!)
        vec3 acc = vec3(0.0, 0.0, u_baryonBias);
        float k_target = max(3.5, Lf / 42.0);
        int k_max = int(ceil(k_target * 1.65));
        uint span = uint(2 * k_max + 1);
        float two_pi_L = 6.2831853 / Lf;
        for (int m = 0; m < 56; m++) {
            uint b = u_seed * 4099u + uint(m) * 977u;
            int kx = int(pcg_u32(b + 1u) % span) - k_max;
            int ky = int(pcg_u32(b + 2u) % span) - k_max;
            float k2 = float(kx * kx + ky * ky);
            if (k2 < 0.5) { kx = 2; k2 = 4.0; }
            float kmag = sqrt(k2);
            float dk = (kmag - k_target) / max(1.5, k_target * 0.42);
            float amp = exp(-0.45 * dk * dk) / sqrt(kmag);
            float arg = (float(kx) * pos.x + float(ky) * pos.y) * two_pi_L;

            acc += vec3(
                randn(b + 11u, b + 12u) * amp * cos(arg + rand01(b + 13u) * 6.2831853),
                randn(b + 21u, b + 22u) * amp * cos(arg + rand01(b + 23u) * 6.2831853),
                randn(b + 31u, b + 32u) * amp * cos(arg + rand01(b + 33u) * 6.2831853)
            );
        }
        uint sb = idx * 73u + u_seed * 131071u;
        vec3 noise = vec3(randn(sb + 1u, sb + 2u), randn(sb + 3u, sb + 4u), randn(sb + 5u, sb + 6u));
        n = normalize(acc + 0.09 * noise);
        vec3 v_raw = 0.09 * vec3(randn(sb + 7u, sb + 8u), randn(sb + 9u, sb + 10u), randn(sb + 11u, sb + 12u));
        v = v_raw - dot(v_raw, n) * n;

        vec2 p_acc = vec2(0.0);
        for (int m = 0; m < 24; m++) {
            uint b = u_seed * 6151u + uint(m) * 1301u;
            int kx = int(pcg_u32(b + 1u) % span) - k_max;
            int ky = int(pcg_u32(b + 2u) % span) - k_max;
            float ph = rand01(b + 3u) * 6.2831853;
            float arg = (float(kx) * pos.x + float(ky) * pos.y) * two_pi_L + ph;
            p_acc += 0.045 * vec2(cos(arg), sin(arg));
        }
        psi = p_acc;
    } else if (u_preset == 1) {
        // PRESET 1: REACTION LAB (Zero-friction thermal soup: Protons, Free Cyan Electrons, H2 Pairing & Annihilation!)
        int n_atoms = min(64, max(20, (L * L) / 11500));
        int cols = int(ceil(sqrt(float(n_atoms))));
        float cell = Lf / float(cols);
        vec2 W = vec2(0.0);
        vec3 v_acc = vec3(0.0);
        vec2 psi_acc = vec2(0.0);
        for (int k = 0; k < 64; k++) {
            if (k >= n_atoms) break;
            uint kb = u_seed * 7919u + uint(k) * 3571u;
            int gx = k % cols;
            int gy = k / cols;
            vec2 ck = vec2(
                (float(gx) + 0.12 + 0.76 * rand01(kb + 1u)) * cell,
                (float(gy) + 0.12 + 0.76 * rand01(kb + 2u)) * cell
            );
            float r_type = rand01(kb + 3u);
            float chg = (r_type > 0.88) ? -1.0 : 1.0;
            float ph_sky = rand01(kb + 4u) * 6.2831853;
            float R_sky = 4.0;
            W += skyStereo(pos, ck, Lf, R_sky, chg, ph_sky);

            float vang = rand01(kb + 5u) * 6.2831853;
            float vspd = 0.09 + 0.16 * rand01(kb + 6u);
            vec2 vel = vec2(cos(vang), sin(vang)) * vspd;
            vec2 dr = minImg(pos - ck, Lf);
            float r = length(dr);
            if (r < 22.0) {
                v_acc += skyVel(pos, ck, Lf, R_sky, chg, ph_sky, vel);
            }
            A0 += chg * 0.72 * exp(-r * 0.045);

            if (chg > 0.0) {
                if ((k % 3) != 0) {
                    float m_orb = ((k % 4) == 1) ? (((k & 2) == 0) ? 1.0 : -1.0) : 0.0;
                    float th = atan(dr.y, dr.x);
                    float rfac = (abs(m_orb) > 0.5) ? min(1.0, r / 5.5) : 1.0;
                    float env = 0.74 * exp(-0.5 * (r / 9.2) * (r / 9.2)) * rfac;
                    float orb_ph = m_orb * th + (((k % 5) == 0) ? 3.14159 : 0.0);
                    psi_acc += env * vec2(cos(orb_ph), sin(orb_ph));
                } else {
                    float e_ang = rand01(kb + 7u) * 6.2831853;
                    vec2 e_off = vec2(cos(e_ang), sin(e_ang)) * 18.0;
                    vec2 ek = ck + e_off;
                    vec2 edr = minImg(pos - ek, Lf);
                    float er = length(edr);
                    if (er < 24.0) {
                        vec2 kv = normalize(vec2(-e_off.x - 0.5 * e_off.y, -e_off.y + 0.5 * e_off.x)) * 0.17;
                        float e_env = 0.80 * exp(-0.5 * (er / 6.0) * (er / 6.0));
                        float e_ph = dot(kv, edr);
                        psi_acc += e_env * vec2(cos(e_ph), sin(e_ph));
                    }
                }
            }
        }
        n = stereoToN(W);
        v = v_acc - dot(v_acc, n) * n;
        psi = psi_acc;
    } else if (u_preset == 2) {
        // PRESET 2: H2 BOND & CAPTURE LAB
        float sep = 13.0;
        float ox = 54.0;
        float oy = 48.0;
        vec2 centers[8];
        centers[0] = center + vec2(-ox - sep, 0.0);
        centers[1] = center + vec2(-ox + sep, 0.0);
        centers[2] = center + vec2( ox - sep, 0.0);
        centers[3] = center + vec2( ox + sep, 0.0);
        centers[4] = center + vec2(-19.0, -oy);
        centers[5] = center + vec2( 19.0, -oy + 6.0);
        centers[6] = center + vec2( 36.0,  oy);
        centers[7] = center + vec2(-38.0,  oy);

        float chgs[8]   = float[8](1.0, 1.0,  1.0, 1.0,  -1.0, 1.0,  1.0, 1.0);
        float sky_ph[8] = float[8](0.0, 3.14159, 0.0, 0.0, 1.2, 2.1, 0.6, 0.4);
        float has_e[8]  = float[8](1.0, 1.0,  1.0, 1.0,   0.0, 0.0,  0.0, 1.0);
        float e_ph[8]   = float[8](0.0, 0.0,  0.0, 3.14159, 0.0, 0.0, 0.0, 0.0);
        float m_orb[8]  = float[8](0.0, 0.0,  0.0, 0.0,   0.0, 0.0,  0.0, 1.0);
        vec2 vels[8];
        vels[0] = vec2( 0.00,  0.17);
        vels[1] = vec2( 0.00, -0.17);
        vels[2] = vec2(-0.04,  0.05);
        vels[3] = vec2( 0.04, -0.05);
        vels[4] = vec2( 0.08,  0.02);
        vels[5] = vec2(-0.08, -0.02);
        vels[6] = vec2(-0.04, -0.03);
        vels[7] = vec2( 0.05, -0.04);

        vec2 W = vec2(0.0);
        vec3 v_acc = vec3(0.0);
        vec2 psi_acc = vec2(0.0);
        for (int k = 0; k < 8; k++) {
            vec2 ck = centers[k];
            float chg = chgs[k];
            W += skyStereo(pos, ck, Lf, 4.0, chg, sky_ph[k]);
            vec2 dr = minImg(pos - ck, Lf);
            float r = length(dr);
            if (r < 22.0) {
                v_acc += skyVel(pos, ck, Lf, 4.0, chg, sky_ph[k], vels[k]);
            }
            A0 += chg * 0.72 * exp(-r * 0.045);
            if (has_e[k] > 0.5) {
                float th = atan(dr.y, dr.x);
                float m = m_orb[k];
                float rfac = (abs(m) > 0.5) ? min(1.0, r / 6.0) : 1.0;
                float env = 0.72 * exp(-0.5 * (r / 9.5) * (r / 9.5)) * rfac;
                float ph = m * th + e_ph[k];
                psi_acc += env * vec2(cos(ph), sin(ph));
            }
        }
        vec2 e0_dr = minImg(pos - (center + vec2(58.0, oy - 16.0)), Lf);
        float e0_r = length(e0_dr);
        float e0_ph = -0.16 * e0_dr.x + 0.09 * e0_dr.y;
        psi_acc += 0.80 * exp(-0.5 * (e0_r / 6.2) * (e0_r / 6.2)) * vec2(cos(e0_ph), sin(e0_ph));

        vec2 e1_dr = minImg(pos - (center + vec2(-12.0, oy + 18.0)), Lf);
        float e1_r = length(e1_dr);
        float e1_ph = 0.14 * e1_dr.x - 0.10 * e1_dr.y;
        psi_acc += 0.80 * exp(-0.5 * (e1_r / 6.2) * (e1_r / 6.2)) * vec2(cos(e1_ph), sin(e1_ph));

        n = stereoToN(W);
        v = v_acc - dot(v_acc, n) * n;
        psi = psi_acc;
    } else {
        // PRESET 3: MATTER / ANTIMATTER COLLIDER
        int n_pairs = min(28, max(12, L / 24));
        vec2 W = vec2(0.0);
        vec3 v_acc = vec3(0.0);
        vec2 psi_acc = vec2(0.0);
        for (int k = 0; k < 28; k++) {
            if (k >= n_pairs) break;
            uint kb = u_seed * 5381u + uint(k) * 2741u;
            float angle = (float(k) / float(n_pairs)) * 6.2831853 + 0.15 * rand01(kb + 1u);
            float rad = (0.14 + 0.28 * rand01(kb + 2u)) * Lf;
            vec2 ck = center + vec2(cos(angle), sin(angle)) * rad;
            float chg = ((k & 1) == 0) ? 1.0 : -1.0;
            float ph_sky = rand01(kb + 3u) * 6.2831853;
            W += skyStereo(pos, ck, Lf, 4.0, chg, ph_sky);

            vec2 dir_in = -vec2(cos(angle), sin(angle));
            vec2 tang = vec2(-dir_in.y, dir_in.x) * ((chg > 0.0) ? 1.0 : -1.0);
            vec2 vel = dir_in * 0.22 + tang * 0.16;
            vec2 dr = minImg(pos - ck, Lf);
            float r = length(dr);
            if (r < 22.0) {
                v_acc += skyVel(pos, ck, Lf, 4.0, chg, ph_sky, vel);
            }
            A0 += chg * 0.72 * exp(-r * 0.045);
            if (chg > 0.0) {
                float th = atan(dr.y, dr.x);
                float env = 0.74 * exp(-0.5 * (r / 9.5) * (r / 9.5));
                psi_acc += env * vec2(cos(th), sin(th));
            }
        }
        n = stereoToN(W);
        v = v_acc - dot(v_acc, n) * n;
        psi = psi_acc;
    }

    outN = vec4(n, 0.0);
    outV = vec4(v, B0);
    outF = vec4(A0, PiA, psi.x, psi.y);
}
`;

// SHADER 1B: Interactive Brush (+Proton / -Anti / Free e- / 2p Atom / Photon Wave)
const BRUSH_FS = `#version 300 es
${COMMON_GLSL}
uniform sampler2D s_N;
uniform sampler2D s_V;
uniform sampler2D s_F;

layout(location = 0) out vec4 outN;
layout(location = 1) out vec4 outV;
layout(location = 2) out vec4 outF;

void main() {
    ivec2 gid = ivec2(gl_FragCoord.xy);
    int L = u_L;
    float Lf = float(L);
    vec4 stN = texelFetch(s_N, gid, 0);
    vec4 stV = texelFetch(s_V, gid, 0);
    vec4 f = texelFetch(s_F, gid, 0);

    vec2 pos = vec2(gid) + 0.5;
    vec2 bpos = u_brushPos.xy;
    int mode = int(u_brushPos.z + 0.5);
    float rad = u_brushPos.w;

    vec2 dr = minImg(pos - bpos, Lf);
    float r = length(dr);
    if (r <= rad * 6.5) {
        if (mode == 4) {
            float env = exp(-0.5 * (r / (rad * 1.3)) * (r / (rad * 1.3)));
            f.y += 1.45 * env * cos(r * 0.42);
            float th = atan(dr.y, dr.x);
            f.z += 0.35 * env * cos(th * 2.0);
            f.w += 0.35 * env * sin(th * 2.0);
        } else if (mode == 2) {
            float ang = rand01(u_seed + uint(u_stepCount) * 17u) * 6.2831853;
            vec2 kv = vec2(cos(ang), sin(ang)) * 0.14;
            float env = 0.84 * exp(-0.5 * (r / rad) * (r / rad));
            float ph = dot(kv, dr);
            f.z += env * cos(ph);
            f.w += env * sin(ph);
            f.x -= 0.25 * exp(-r * 0.08);
        } else {
            float chg = (mode == 1) ? -1.0 : 1.0;
            float ph = rand01(u_seed + uint(u_stepCount)) * 6.2831853;
            vec2 W_old = stN.xy / max(1e-3, 1.0 + stN.z);
            vec2 W_add = skyStereo(pos, bpos, Lf, rad, chg, ph);
            float mask = smoothstep(rad * 6.0, rad * 2.0, r);
            vec3 n_new = stereoToN(W_old + mask * W_add);
            stN.xyz = n_new;
            stV.xyz = stV.xyz - dot(stV.xyz, n_new) * n_new;
            f.x += chg * 0.72 * exp(-r * 0.048);
            if (mode == 3) {
                float th = atan(dr.y, dr.x);
                float env = 0.76 * exp(-0.5 * (r / 9.5) * (r / 9.5)) * min(1.0, r / 5.5);
                f.z += env * cos(th);
                f.w += env * sin(th);
            } else if (mode == 0) {
                float env = 0.55 * exp(-0.5 * (r / 8.5) * (r / 8.5));
                f.z += env;
            }
        }
    }

    outN = stN;
    outV = stV;
    outF = f;
}
`;

// SHADER 2: PASS 1 — Exact Skyrme Flux + Fused RK2 Cubic-Quintic Psi Midpoint
const FLUX_FS = `#version 300 es
${COMMON_GLSL}
uniform sampler2D s_N;
uniform sampler2D s_F;

layout(location = 0) out vec4 outPx; // xyz = Px, w = psi_mid.x
layout(location = 1) out vec4 outPy; // xyz = Py, w = psi_mid.y
layout(location = 2) out vec4 outFc; // xyz = Fc, w = rho_B

void main() {
    ivec2 g = ivec2(gl_FragCoord.xy);
    int L = u_L;

    ivec2 i_xp = wrapXY(g + ivec2( 1,  0), L);
    ivec2 i_xm = wrapXY(g + ivec2(-1,  0), L);
    ivec2 i_yp = wrapXY(g + ivec2( 0,  1), L);
    ivec2 i_ym = wrapXY(g + ivec2( 0, -1), L);
    ivec2 i_pp = wrapXY(g + ivec2( 1,  1), L);
    ivec2 i_pm = wrapXY(g + ivec2( 1, -1), L);
    ivec2 i_mp = wrapXY(g + ivec2(-1,  1), L);
    ivec2 i_mm = wrapXY(g + ivec2(-1, -1), L);

    vec3 n0   = texelFetch(s_N, g, 0).xyz;
    vec3 n_xp = texelFetch(s_N, i_xp, 0).xyz; vec3 n_xm = texelFetch(s_N, i_xm, 0).xyz;
    vec3 n_yp = texelFetch(s_N, i_yp, 0).xyz; vec3 n_ym = texelFetch(s_N, i_ym, 0).xyz;
    vec3 n_pp = texelFetch(s_N, i_pp, 0).xyz; vec3 n_pm = texelFetch(s_N, i_pm, 0).xyz;
    vec3 n_mp = texelFetch(s_N, i_mp, 0).xyz; vec3 n_mm = texelFetch(s_N, i_mm, 0).xyz;

    vec3 nx = (4.0 * (n_xp - n_xm) + (n_pp - n_mp + n_pm - n_mm)) * 0.083333333;
    vec3 ny = (4.0 * (n_yp - n_ym) + (n_pp - n_pm + n_mp - n_mm)) * 0.083333333;
    vec3 c = cross(nx, ny);
    float q = dot(n0, c);
    float rho_B = -q * 0.07957747;

    vec4 f0 = texelFetch(s_F, g, 0);
    float A0 = f0.x;
    vec2 psi = f0.zw;

    float Phi_sky = u_k4 * q;
    vec3 Px = Phi_sky * cross(ny, n0);
    vec3 Py = Phi_sky * cross(n0, nx);
    vec3 Fc = Phi_sky * c;

    vec2 p_xp = texelFetch(s_F, i_xp, 0).zw; vec2 p_xm = texelFetch(s_F, i_xm, 0).zw;
    vec2 p_yp = texelFetch(s_F, i_yp, 0).zw; vec2 p_ym = texelFetch(s_F, i_ym, 0).zw;
    vec2 p_pp = texelFetch(s_F, i_pp, 0).zw; vec2 p_pm = texelFetch(s_F, i_pm, 0).zw;
    vec2 p_mp = texelFetch(s_F, i_mp, 0).zw; vec2 p_mm = texelFetch(s_F, i_mm, 0).zw;
    vec2 lap_p = (4.0 * (p_xp + p_xm + p_yp + p_ym) + (p_pp + p_pm + p_mp + p_mm) - 20.0 * psi) * 0.16666667;

    float p2 = dot(psi, psi);
    float g4 = u_magNL.x;
    float V_eff = -u_qe * A0 - u_g2 * p2 + g4 * p2 * p2 - u_muE;
    vec2 Hp = -u_inv2me * lap_p + V_eff * psi;

    float vac_amp = 0.016 * max(0.0, A0 - 0.18) * exp(-55.0 * p2);
    vec2 k1 = vec2(
        Hp.y - u_etaE * Hp.x + vac_amp,
       -Hp.x - u_etaE * Hp.y
    );
    vec2 p_mid = psi + 0.5 * u_dt * k1;
    float pmn = length(p_mid);
    if (pmn > 1.6) p_mid *= (1.6 / pmn);

    outPx = vec4(Px, p_mid.x);
    outPy = vec4(Py, p_mid.y);
    outFc = vec4(Fc, rho_B);
}
`;

// SHADER 3: PASS 2 — 4-Law Geodesic S^2 + Gyrotropic Bz + Hyperbolic EM + RK2 Cubic-Quintic Electron Step
const STEP_FS = `#version 300 es
${COMMON_GLSL}
uniform sampler2D s_N;
uniform sampler2D s_V;
uniform sampler2D s_F;
uniform sampler2D s_Px;
uniform sampler2D s_Py;
uniform sampler2D s_Fc;

layout(location = 0) out vec4 outN;
layout(location = 1) out vec4 outV;
layout(location = 2) out vec4 outF;

void main() {
    ivec2 g = ivec2(gl_FragCoord.xy);
    int L = u_L;

    vec3 n0 = texelFetch(s_N, g, 0).xyz;
    vec4 vb0 = texelFetch(s_V, g, 0);
    vec3 v0 = vb0.xyz;
    float Bz0 = vb0.w;
    vec4 f0 = texelFetch(s_F, g, 0);
    float A0 = f0.x;
    float PiA = f0.y;
    vec2 psi0 = f0.zw;

    ivec2 i_xp = wrapXY(g + ivec2( 1,  0), L);
    ivec2 i_xm = wrapXY(g + ivec2(-1,  0), L);
    ivec2 i_yp = wrapXY(g + ivec2( 0,  1), L);
    ivec2 i_ym = wrapXY(g + ivec2( 0, -1), L);
    ivec2 i_pp = wrapXY(g + ivec2( 1,  1), L);
    ivec2 i_pm = wrapXY(g + ivec2( 1, -1), L);
    ivec2 i_mp = wrapXY(g + ivec2(-1,  1), L);
    ivec2 i_mm = wrapXY(g + ivec2(-1, -1), L);

    vec3 n_xp = texelFetch(s_N, i_xp, 0).xyz; vec3 n_xm = texelFetch(s_N, i_xm, 0).xyz;
    vec3 n_yp = texelFetch(s_N, i_yp, 0).xyz; vec3 n_ym = texelFetch(s_N, i_ym, 0).xyz;
    vec3 n_pp = texelFetch(s_N, i_pp, 0).xyz; vec3 n_pm = texelFetch(s_N, i_pm, 0).xyz;
    vec3 n_mp = texelFetch(s_N, i_mp, 0).xyz; vec3 n_mm = texelFetch(s_N, i_mm, 0).xyz;
    vec3 lap_n = (4.0 * (n_xp + n_xm + n_yp + n_ym) + (n_pp + n_pm + n_mp + n_mm) - 20.0 * n0) * 0.16666667;

    vec4 vb_xp = texelFetch(s_V, i_xp, 0); vec4 vb_xm = texelFetch(s_V, i_xm, 0);
    vec4 vb_yp = texelFetch(s_V, i_yp, 0); vec4 vb_ym = texelFetch(s_V, i_ym, 0);
    vec4 vb_pp = texelFetch(s_V, i_pp, 0); vec4 vb_pm = texelFetch(s_V, i_pm, 0);
    vec4 vb_mp = texelFetch(s_V, i_mp, 0); vec4 vb_mm = texelFetch(s_V, i_mm, 0);
    vec4 lap_vb = (4.0 * (vb_xp + vb_xm + vb_yp + vb_ym) + (vb_pp + vb_pm + vb_mp + vb_mm) - 20.0 * vb0) * 0.16666667;
    vec3 lap_v = lap_vb.xyz;
    float lap_B = lap_vb.w;

    vec4 f_xp = texelFetch(s_F, i_xp, 0); vec4 f_xm = texelFetch(s_F, i_xm, 0);
    vec4 f_yp = texelFetch(s_F, i_yp, 0); vec4 f_ym = texelFetch(s_F, i_ym, 0);
    vec4 f_pp = texelFetch(s_F, i_pp, 0); vec4 f_pm = texelFetch(s_F, i_pm, 0);
    vec4 f_mp = texelFetch(s_F, i_mp, 0); vec4 f_mm = texelFetch(s_F, i_mm, 0);
    float lap_A = (4.0 * (f_xp.x + f_xm.x + f_yp.x + f_ym.x) + (f_pp.x + f_pm.x + f_mp.x + f_mm.x) - 20.0 * A0) * 0.16666667;

    vec4 fc0 = texelFetch(s_Fc, g, 0);
    float rho_B = fc0.w;
    vec3 grad = -lap_n;
    grad.z -= u_mPi2;
    grad += fc0.xyz;

    vec3 dPx_dx = (
        4.0 * (texelFetch(s_Px, i_xp, 0).xyz - texelFetch(s_Px, i_xm, 0).xyz) +
              (texelFetch(s_Px, i_pp, 0).xyz - texelFetch(s_Px, i_mp, 0).xyz +
               texelFetch(s_Px, i_pm, 0).xyz - texelFetch(s_Px, i_mm, 0).xyz)
    ) * 0.083333333;
    vec3 dPy_dy = (
        4.0 * (texelFetch(s_Py, i_yp, 0).xyz - texelFetch(s_Py, i_ym, 0).xyz) +
              (texelFetch(s_Py, i_pp, 0).xyz - texelFetch(s_Py, i_pm, 0).xyz +
               texelFetch(s_Py, i_mp, 0).xyz - texelFetch(s_Py, i_mm, 0).xyz)
    ) * 0.083333333;
    grad -= (dPx_dx + dPy_dy);

    // Direct Gauge-Invariant Electric Lorentz Force +Q*E
    vec3 nx = (4.0 * (n_xp - n_xm) + (n_pp - n_mp + n_pm - n_mm)) * 0.083333333;
    vec3 ny = (4.0 * (n_yp - n_ym) + (n_pp - n_pm + n_mp - n_mm)) * 0.083333333;
    float dAx = (4.0 * (f_xp.x - f_xm.x) + (f_pp.x - f_mp.x + f_pm.x - f_mm.x)) * 0.083333333;
    float dAy = (4.0 * (f_yp.x - f_ym.x) + (f_pp.x - f_pm.x + f_mp.x - f_mm.x)) * 0.083333333;
    vec3 F_coul = (u_qpForce * 0.07957747) * (dAx * cross(n0, ny) - dAy * cross(n0, nx));

    // Nimble nuclear inertia (0.42) + gentle Kelvin-Voigt smoothness (0.055*lap_v)
    vec3 F_n = (-grad + F_coul) * 0.42 + 0.055 * lap_v;
    F_n -= dot(F_n, n0) * n0;
    float fn = length(F_n);
    if (fn > 2.5) F_n *= (2.5 / fn);

    float dt = u_dt;
    vec3 v_mid = (v0 + dt * F_n) * exp(-u_gammaN * dt);
    v_mid -= dot(v_mid, n0) * n0;

    // LAW 4: Exact Work-Free Gyrotropic Magnetic Rotation around n0!
    float th_B = dt * u_magNL.y * Bz0;
    v_mid = cos(th_B) * v_mid + sin(th_B) * cross(n0, v_mid);

    // Relativistic speed cap |v| <= 0.22 << c_A = 0.94
    float vn_raw = length(v_mid);
    if (vn_raw > 0.22) v_mid *= (0.22 / vn_raw);

    float vn = length(v_mid);
    float ang = dt * vn;
    float s_over_v = (vn > 1e-6) ? (sin(ang) / vn) : dt;
    float ca = cos(ang);
    vec3 n_new = normalize(ca * n0 + s_over_v * v_mid);
    vec3 v_new = -sin(ang) * vn * n0 + ca * v_mid;
    v_new -= dot(v_new, n_new) * n_new;

    // LAW 2: Live Hyperbolic Long-Range EM Wave (A0, PiA) — Symplectic Leapfrog!
    float e_dens = dot(psi0, psi0);
    float src = u_alphaP * rho_B - u_alphaE * e_dens;
    float PiA_new = clamp((PiA + dt * (u_cA2 * lap_A - u_kD2 * A0 + src)) * exp(-u_gammaA * dt), -2.5, 2.5);
    float A0_new = clamp(A0 + dt * PiA_new, -2.8, 2.8);

    // LAW 4B: Live Magnetic Field Bz driven by exact local curl(J_e) = 2 * (dx psi_r * dy psi_i - dy psi_r * dx psi_i)!
    vec2 px_e = (4.0 * (f_xp.zw - f_xm.zw) + (f_pp.zw - f_mp.zw + f_pm.zw - f_mm.zw)) * 0.083333333;
    vec2 py_e = (4.0 * (f_yp.zw - f_ym.zw) + (f_pp.zw - f_pm.zw + f_mp.zw - f_mm.zw)) * 0.083333333;
    float curl_J = 2.0 * (px_e.x * py_e.y - py_e.x * px_e.y);
    float Bz_new = clamp(Bz0 + dt * (0.16 * lap_B - 0.06 * (Bz0 - u_magNL.z) + u_magNL.w * curl_J), -1.8, 1.8);

    // LAW 3: RK2 Full Step for Cubic-Quintic Quantum Electron Soliton Field psi_e!
    vec2 pm0  = vec2(texelFetch(s_Px, g, 0).w,    texelFetch(s_Py, g, 0).w);
    vec2 pmxp = vec2(texelFetch(s_Px, i_xp, 0).w, texelFetch(s_Py, i_xp, 0).w);
    vec2 pmxm = vec2(texelFetch(s_Px, i_xm, 0).w, texelFetch(s_Py, i_xm, 0).w);
    vec2 pmyp = vec2(texelFetch(s_Px, i_yp, 0).w, texelFetch(s_Py, i_yp, 0).w);
    vec2 pmym = vec2(texelFetch(s_Px, i_ym, 0).w, texelFetch(s_Py, i_ym, 0).w);
    vec2 pmpp = vec2(texelFetch(s_Px, i_pp, 0).w, texelFetch(s_Py, i_pp, 0).w);
    vec2 pmpm = vec2(texelFetch(s_Px, i_pm, 0).w, texelFetch(s_Py, i_pm, 0).w);
    vec2 pmmp = vec2(texelFetch(s_Px, i_mp, 0).w, texelFetch(s_Py, i_mp, 0).w);
    vec2 pmmm = vec2(texelFetch(s_Px, i_mm, 0).w, texelFetch(s_Py, i_mm, 0).w);

    vec2 lap_pm = (4.0 * (pmxp + pmxm + pmyp + pmym) + (pmpp + pmpm + pmmp + pmmm) - 20.0 * pm0) * 0.16666667;
    float pm2 = dot(pm0, pm0);
    float g4 = u_magNL.x;
    float V_eff = -u_qe * A0_new - u_g2 * pm2 + g4 * pm2 * pm2 - u_muE;
    vec2 Hp = -u_inv2me * lap_pm + V_eff * pm0;

    float vac_amp = 0.016 * max(0.0, A0_new - 0.18) * exp(-55.0 * pm2);
    vec2 k2 = vec2(
        Hp.y - u_etaE * Hp.x + vac_amp,
       -Hp.x - u_etaE * Hp.y
    );
    vec2 psi_new = psi0 + dt * k2;
    float pn = length(psi_new);
    if (pn > 1.6) psi_new *= (1.6 / pn);

    outN = vec4(n_new, rho_B);
    outV = vec4(v_new, Bz_new);
    outF = vec4(A0_new, PiA_new, psi_new.x, psi_new.y);
}
`;

// SHADER 4: Direct Full-Bleed Dark-Field Microscope Renderer (Solar-Gold / Crimson / Electric-Cyan / Electric-Violet!)
const RENDER_FS = `#version 300 es
precision highp float;
precision highp int;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D s_N;
uniform sampler2D s_F;
uniform vec4 u_panZoom; // panX, panY, zoom, aspect
uniform vec4 u_visuals; // exposure, ringGain, rippleGain, time
uniform vec4 u_layers;  // nucGain, orbGain, palette, L

vec4 bilerpFetch(sampler2D tex, vec2 uv, float Lf) {
    vec2 p = uv * Lf - 0.5;
    vec2 f = fract(p);
    ivec2 i0 = ivec2(floor(p));
    int L = int(Lf + 0.5);
    ivec2 c00 = ((i0 % L) + L) % L;
    ivec2 c10 = (((i0 + ivec2(1, 0)) % L) + L) % L;
    ivec2 c01 = (((i0 + ivec2(0, 1)) % L) + L) % L;
    ivec2 c11 = (((i0 + ivec2(1, 1)) % L) + L) % L;
    vec4 v00 = texelFetch(tex, c00, 0);
    vec4 v10 = texelFetch(tex, c10, 0);
    vec4 v01 = texelFetch(tex, c01, 0);
    vec4 v11 = texelFetch(tex, c11, 0);
    return mix(mix(v00, v10, f.x), mix(v01, v11, f.x), f.y);
}

vec3 aces(vec3 x) {
    return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void main() {
    float aspect = u_panZoom.w;
    float zoom = max(0.35, u_panZoom.z);
    float Lf = u_layers.w;
    float invL = 1.0 / Lf;

    vec2 centered = (v_uv - 0.5) * vec2(aspect, 1.0);
    vec2 wuv = fract(u_panZoom.xy + centered / zoom);

    vec4 sN = bilerpFetch(s_N, wuv, Lf);
    vec4 sF = bilerpFetch(s_F, wuv, Lf);
    vec4 sF_xp = bilerpFetch(s_F, fract(wuv + vec2(invL, 0.0)), Lf);
    vec4 sF_xm = bilerpFetch(s_F, fract(wuv - vec2(invL, 0.0)), Lf);
    vec4 sF_yp = bilerpFetch(s_F, fract(wuv + vec2(0.0, invL)), Lf);
    vec4 sF_ym = bilerpFetch(s_F, fract(wuv - vec2(0.0, invL)), Lf);

    float rho_B = sN.w;
    float spin_phi = atan(sN.y, sN.x);
    float PiA = sF.y;
    float g_rip = length(0.5 * vec2(sF_xp.y - sF_xm.y, sF_yp.y - sF_ym.y));

    vec2 psi = sF.zw;
    float grad_amp = length(0.5 * vec2(length(sF_xp.zw) - length(sF_xm.zw), length(sF_yp.zw) - length(sF_ym.zw)));
    vec2 px = 0.5 * (sF_xp.zw - sF_xm.zw);
    vec2 py = 0.5 * (sF_yp.zw - sF_ym.zw);
    float j_mag = length(vec2(psi.x * px.y - psi.y * px.x, psi.x * py.y - psi.y * py.x));

    float nuc_occ = 1.0 - 0.88 * smoothstep(0.0020, 0.014, abs(rho_B));

    vec3 rgb = vec3(0.0);

    // LAYER 1: ELECTRIC-CYAN / AQUAMARINE QUANTUM ELECTRONS & COVALENT BRIDGES
    float e2 = dot(psi, psi);
    float orb_gain = u_layers.y;
    if (orb_gain > 0.01 && e2 > 0.016) {
        float phase = atan(psi.y, psi.x);
        vec3 e_col;
        if (u_layers.z < 0.5) {
            e_col = vec3(
                0.02 + 0.14 * (0.5 + 0.5 * cos(phase + 1.2)),
                0.80 + 0.20 * (0.5 + 0.5 * cos(phase - 0.5)),
                0.92 + 0.08 * (0.5 + 0.5 * sin(phase + 0.4))
            );
        } else {
            e_col = vec3(
                0.06 + 0.20 * (0.5 + 0.5 * cos(phase + 0.6)),
                0.68 + 0.30 * (0.5 + 0.5 * cos(phase - 1.4)),
                0.94 + 0.06 * (0.5 + 0.5 * sin(phase + 1.1))
            );
        }

        float e_gate = smoothstep(0.018, 0.055, e2);
        float e_body = pow(max(0.0, smoothstep(0.026, 0.55, e2)), 0.85);
        float e_rim = smoothstep(0.012, 0.10, grad_amp) * e_gate;
        float e_curr = smoothstep(0.008, 0.075, j_mag) * e_gate;

        float d_out = (e2 - 0.065) / 0.024;
        float outer_ring = exp(-d_out * d_out) * smoothstep(0.008, 0.048, grad_amp);
        float d_mid = (e2 - 0.24) / 0.055;
        float mid_ring = exp(-d_mid * d_mid) * smoothstep(0.010, 0.062, grad_amp);
        float bridge_glow = smoothstep(0.06, 0.38, e2) * nuc_occ;

        float ring_boost = u_visuals.y;
        rgb += e_col * (0.50 * e_body + 0.92 * e_rim * ring_boost + 0.78 * e_curr + 0.48 * bridge_glow) * nuc_occ * orb_gain;
        rgb += vec3(0.18, 0.98, 1.00) * (1.45 * outer_ring + 0.90 * mid_ring) * ring_boost * nuc_occ * orb_gain;
    }

    // LAYER 2: RAZOR-SHARP ELECTRIC-VIOLET EM PHOTON SHOCKRINGS (GRADIENT-GATED!)
    float rip_gain = u_visuals.z;
    if (rip_gain > 0.01 && abs(PiA) > 0.020) {
        float rip_edge = smoothstep(0.008, 0.070, g_rip);
        float rip = smoothstep(0.022, 0.18, abs(PiA)) * (0.20 + 1.35 * rip_edge) * rip_gain;
        float pos_m = (PiA >= 0.0) ? 1.0 : 0.0;
        float neg_m = 1.0 - pos_m;
        rgb += vec3(
            rip * (0.54 + 0.34 * neg_m),
            rip * (0.12 + 0.16 * pos_m),
            rip * (1.15 + 0.25 * pos_m)
        ) * 0.95;
    }

    // LAYER 3: COMPACT BLAZING SOLAR-GOLD PROTONS (Q=+1) & CRIMSON ANTIPROTONS (Q=-1)
    float nuc_gain = u_layers.x;
    if (nuc_gain > 0.01 && abs(rho_B) > 0.0018) {
        if (rho_B > 0.0018) {
            float pos_b = smoothstep(0.0020, 0.024, rho_B);
            float pos_core = smoothstep(0.011, 0.036, rho_B);
            float shimmer = 0.5 + 0.5 * sin(spin_phi);
            vec3 gold = vec3(2.25 + 0.25 * shimmer, 1.22 + 0.28 * (1.0 - shimmer), 0.08 + 0.08 * shimmer);
            rgb += (gold * pos_b + vec3(1.20, 0.92, 0.38) * pos_core) * nuc_gain;
        } else {
            float neg_b = smoothstep(0.0020, 0.024, -rho_B);
            float neg_core = smoothstep(0.011, 0.036, -rho_B);
            rgb += (vec3(2.25, 0.06, 0.65) * neg_b + vec3(1.25, 0.38, 0.95) * neg_core) * nuc_gain;
        }
    }

    vec3 mapped = aces(rgb * u_visuals.x);
    fragColor = vec4(pow(mapped, vec3(1.0 / 2.2)), 1.0);
}
`;

export function createWebGL2Backend(canvas) {
    const gl = canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance',
    });
    if (!gl) throw new Error('Neither WebGPU nor WebGL2 is supported by this browser.');

    const extFloat = gl.getExtension('EXT_color_buffer_float');
    const extHalf = gl.getExtension('EXT_color_buffer_half_float');
    if (!extFloat && !extHalf) {
        throw new Error('WebGL2 float/half-float render targets are unavailable on this GPU.');
    }

    function probeRenderable(iFmt, tType) {
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texImage2D(gl.TEXTURE_2D, 0, iFmt, 4, 4, 0, gl.RGBA, tType, null);
        const fb = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.deleteFramebuffer(fb);
        gl.deleteTexture(t);
        return ok;
    }

    const useFloat32 = !!extFloat && probeRenderable(gl.RGBA32F, gl.FLOAT);
    if (!useFloat32 && !(extHalf && probeRenderable(gl.RGBA16F, gl.HALF_FLOAT))) {
        throw new Error('GPU does not support float or half-float WebGL2 MRT render targets.');
    }
    const internalFmt = useFloat32 ? gl.RGBA32F : gl.RGBA16F;
    const texType = useFloat32 ? gl.FLOAT : gl.HALF_FLOAT;

    function compile(type, src, label) {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
            throw new Error(`WebGL2 shader ${label} error:\n${gl.getShaderInfoLog(sh)}`);
        }
        return sh;
    }

    function link(fsSrc, label) {
        const p = gl.createProgram();
        gl.attachShader(p, compile(gl.VERTEX_SHADER, VS_QUAD, 'VS'));
        gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fsSrc, label));
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
            throw new Error(`WebGL2 link ${label} error:\n${gl.getProgramInfoLog(p)}`);
        }
        const u = {};
        const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
        for (let i = 0; i < n; i++) {
            const info = gl.getActiveUniform(p, i);
            u[info.name] = gl.getUniformLocation(p, info.name);
        }
        return { p, u };
    }

    const progs = {
        init: link(INIT_FS, 'INIT'),
        brush: link(BRUSH_FS, 'BRUSH'),
        flux: link(FLUX_FS, 'FLUX'),
        step: link(STEP_FS, 'STEP'),
        render: link(RENDER_FS, 'RENDER'),
    };
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    let res = null;
    let ping = 0;

    function makeTex(L) {
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
        gl.texImage2D(gl.TEXTURE_2D, 0, internalFmt, L, L, 0, gl.RGBA, texType, null);
        return t;
    }

    function makeFBO(textures) {
        const fb = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        const bufs = [];
        for (let i = 0; i < textures.length; i++) {
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, textures[i], 0);
            bufs.push(gl.COLOR_ATTACHMENT0 + i);
        }
        gl.drawBuffers(bufs);
        const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
        if (status !== gl.FRAMEBUFFER_COMPLETE) {
            throw new Error(`WebGL2 MRT framebuffer incomplete: 0x${status.toString(16)}`);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        return fb;
    }

    function destroy() {
        if (!res) return;
        for (const t of [...res.N, ...res.V, ...res.F, res.Px, res.Py, res.Fc]) gl.deleteTexture(t);
        for (const fb of [...res.fbState, res.fbFlux]) gl.deleteFramebuffer(fb);
        res = null;
    }

    function allocate(L) {
        destroy();
        ping = 0;
        const N = [makeTex(L), makeTex(L)];
        const V = [makeTex(L), makeTex(L)];
        const F = [makeTex(L), makeTex(L)];
        const Px = makeTex(L);
        const Py = makeTex(L);
        const Fc = makeTex(L);
        const fbState = [makeFBO([N[0], V[0], F[0]]), makeFBO([N[1], V[1], F[1]])];
        const fbFlux = makeFBO([Px, Py, Fc]);
        res = { L, total: L * L, N, V, F, Px, Py, Fc, fbState, fbFlux };
    }

    function bindTex(unit, tex, loc) {
        if (loc === undefined || loc === null) return;
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1i(loc, unit);
    }

    function setSimUniforms(u, state, brushCfg = null) {
        if (u.u_L) gl.uniform1i(u.u_L, state.L);
        if (u.u_preset) gl.uniform1i(u.u_preset, state.preset);
        if (u.u_seed) gl.uniform1ui(u.u_seed, state.seed >>> 0);
        if (u.u_stepCount) gl.uniform1i(u.u_stepCount, state.stepCount);
        if (u.u_dt) gl.uniform1f(u.u_dt, state.dt);
        if (u.u_gammaN) gl.uniform1f(u.u_gammaN, state.gamma_n);
        if (u.u_k4) gl.uniform1f(u.u_k4, state.k4);
        if (u.u_mPi2) gl.uniform1f(u.u_mPi2, state.m_pi2);
        if (u.u_qpForce) gl.uniform1f(u.u_qpForce, state.qp_force);
        if (u.u_qe) gl.uniform1f(u.u_qe, state.qe);
        if (u.u_alphaP) gl.uniform1f(u.u_alphaP, state.alpha_p);
        if (u.u_alphaE) gl.uniform1f(u.u_alphaE, state.alpha_e);
        if (u.u_cA2) gl.uniform1f(u.u_cA2, state.cA2);
        if (u.u_kD2) gl.uniform1f(u.u_kD2, state.kD2);
        if (u.u_gammaA) gl.uniform1f(u.u_gammaA, state.gamma_A);
        if (u.u_inv2me) gl.uniform1f(u.u_inv2me, state.inv_2me);
        if (u.u_g2) gl.uniform1f(u.u_g2, state.g2);
        if (u.u_muE) gl.uniform1f(u.u_muE, state.mu_e);
        if (u.u_etaE) gl.uniform1f(u.u_etaE, state.eta_e);
        if (u.u_baryonBias) gl.uniform1f(u.u_baryonBias, state.baryon_bias);
        if (u.u_magNL) gl.uniform4f(u.u_magNL, state.g4, state.qB, state.B0, state.alpha_B);
        if (u.u_brushPos) {
            if (brushCfg) gl.uniform4f(u.u_brushPos, brushCfg.x, brushCfg.y, brushCfg.mode, brushCfg.rad);
            else gl.uniform4f(u.u_brushPos, 0, 0, 0, 0);
        }
    }

    function stepOnce(state) {
        const L = res.L;
        const q = 1 - ping;
        gl.viewport(0, 0, L, L);

        gl.bindFramebuffer(gl.FRAMEBUFFER, res.fbFlux);
        gl.useProgram(progs.flux.p);
        setSimUniforms(progs.flux.u, state);
        bindTex(0, res.N[ping], progs.flux.u.s_N);
        bindTex(1, res.F[ping], progs.flux.u.s_F);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        gl.bindFramebuffer(gl.FRAMEBUFFER, res.fbState[q]);
        gl.useProgram(progs.step.p);
        setSimUniforms(progs.step.u, state);
        bindTex(0, res.N[ping], progs.step.u.s_N);
        bindTex(1, res.V[ping], progs.step.u.s_V);
        bindTex(2, res.F[ping], progs.step.u.s_F);
        bindTex(3, res.Px, progs.step.u.s_Px);
        bindTex(4, res.Py, progs.step.u.s_Py);
        bindTex(5, res.Fc, progs.step.u.s_Fc);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        ping = q;
    }

    return {
        name: useFloat32 ? 'WebGL2·fp32' : 'WebGL2·fp16',
        isMobileDefault: true,
        resize() {},
        allocate(L) { allocate(L); },
        reset(state) {
            ping = 0;
            const L = res.L;
            gl.viewport(0, 0, L, L);
            gl.bindFramebuffer(gl.FRAMEBUFFER, res.fbState[0]);
            gl.useProgram(progs.init.p);
            setSimUniforms(progs.init.u, state);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            stepOnce(state);
        },
        applyBrush(state, brushCfg) {
            const L = res.L;
            const q = 1 - ping;
            gl.viewport(0, 0, L, L);
            gl.bindFramebuffer(gl.FRAMEBUFFER, res.fbState[q]);
            gl.useProgram(progs.brush.p);
            setSimUniforms(progs.brush.u, state, brushCfg);
            bindTex(0, res.N[ping], progs.brush.u.s_N);
            bindTex(1, res.V[ping], progs.brush.u.s_V);
            bindTex(2, res.F[ping], progs.brush.u.s_F);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            ping = q;
        },
        stepAndRender(state, view, nSub, nowSec, onStats) {
            for (let s = 0; s < nSub; s++) {
                stepOnce(state);
                state.stepCount += 1;
            }

            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.useProgram(progs.render.p);
            const u = progs.render.u;
            const aspect = canvas.width / Math.max(1, canvas.height);
            gl.uniform4f(u.u_panZoom, view.panX, view.panY, view.zoom, aspect);
            gl.uniform4f(u.u_visuals, state.exposure, state.ringGain, state.rippleGain, nowSec);
            gl.uniform4f(u.u_layers, state.nucGain, state.orbGain, state.palette, res.L);
            bindTex(0, res.N[ping], u.s_N);
            bindTex(1, res.F[ping], u.s_F);
            gl.drawArrays(gl.TRIANGLES, 0, 3);

            if (onStats && state.frameCount % 60 === 0) {
                onStats(null);
            }
        },
    };
}

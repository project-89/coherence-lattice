import "./glossary_terms.js";
/* ================================================================
   Track 5 Ch 17: Physics Coda — Unified Dual-Channel Duality Equation
   ================================================================ */

import { wireEquation } from '../common.js';

document.addEventListener('DOMContentLoaded', () => {
  wireEquation('eq-duality', {
    theta: { name: 'Phase field θ_i(t)', pronounce: 'theta-i', description: 'Fast oscillator degrees of freedom flowing over the coupling manifold.' },
    K: { name: 'Coupling topology K_ij(t)', pronounce: 'kay eye-jay', description: 'Slow riverbed geometry evolving via Coherence-Locked Reinforcement (dK/dt ≠ 0).' },
    L: { name: 'Graph Laplacian L(K)', pronounce: 'ell of kay', description: 'Carries both local Shannon phase balance and global spectral connectivity λ₂ (Fiedler gap).' },
    BKT: { name: 'BKT topological wall K_BKT = 2/π', pronounce: 'two over pi', description: 'Exact phase-unbinding fixed point separating vortex plasma from quasi-long-range order.' }
  });
});

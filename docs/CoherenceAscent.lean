/-
Companion to INTELLIGENCE_CONJECTURE.md. Imports the Foundation definitions
at the mother repository's pin. No additional model of intelligence is assumed.
From a built foundation/ checkout run  lake env lean ../docs/CoherenceAscent.lean
-/
import Foundation.Rung0_Substrate.CoherenceCapitalPlatonicLohe
import Foundation.Rung0_Substrate.SpineCoherenceAscent
import Foundation.Rung0_Substrate.JointCoherenceAscentExtensions
import Foundation.Rung0_Substrate.AmplitudeJointCoherenceAscent
import Foundation.Rung0_Substrate.ThermalJointCoherenceAscent

namespace CoherenceLattice.Ascent
open Foundation.Rung0 Foundation.Rung0.SpineCoherenceAscent
open Foundation.Rung0.JointCoherenceAscent Foundation.Rung0.CoherenceCapitalLohe
open Foundation.Rung0.ZeroNNFrontier Foundation.Rung0.SpectralLoheNystrom
noncomputable section
set_option autoImplicit false

variable {n m : ℕ}

def circle (φ : Fin n → ℝ) (i : Fin n) : Fin 2 → ℝ :=
  ![Real.cos (φ i), Real.sin (φ i)]

def weight (g : BondGraph n m) (k : Fin m → NNReal) :=
  Matrix.of (Spine.Kr (bondCoupling g k))

def maintenance (r : ℝ) (k : Fin m → NNReal) := ∑ e, clrCost r (k e)

def diversity (p : ℝ) (φ : Fin n → ℝ) :=
  participationRatio (gramMatrix (circle φ)) ^ p

def spectral (g : BondGraph n m) (p : ℝ) (φ : Fin n → ℝ) (k : Fin m → NNReal) :=
  spectralCoherenceCapital p (weight g k) (circle φ)

theorem unit_circle (φ : Fin n → ℝ) (i : Fin n) : normSq (circle φ i) = 1 := by
  simpa [normSq, dot, circle, Fin.sum_univ_two, pow_two] using Real.cos_sq_add_sin_sq (φ i)

theorem diversity_pos (hn : 0 < n) (p : ℝ) (φ : Fin n → ℝ) : 0 < diversity p φ := by
  have h := (unit_sphere_participationRatio_bounds hn (circle φ) (unit_circle φ)).2.2.2.2.2.1
  exact Real.rpow_pos_of_pos (lt_of_lt_of_le zero_lt_one h) p

/-- Each bond contributes once, including parallel bonds. No factor of two. -/
theorem common_alignment (g : BondGraph n m) (φ : Fin n → ℝ) (k : Fin m → NNReal) :
    alignmentObservable (weight g k) (circle φ) =
      -Spine.energy (bondCoupling g k) (Spine.unitState φ) := by
  simp [alignmentObservable, frobInner, weight, gramMatrix, dot, circle,
        Spine.energy, Spine.unitState, Fin.sum_univ_two, ← Real.Angle.coe_sub, Real.cos_sub]

theorem spectral_eq (g : BondGraph n m) (r p : ℝ) (φ : Fin n → ℝ) (k : Fin m → NNReal) :
    spectral g p φ k =
      (freeCapital g r φ (fun e => (k e : ℝ)) + maintenance r k) * diversity p φ := by
  unfold spectral spectralCoherenceCapital capital maintenance diversity
  rw [common_alignment, freeCapital_eq_spine, sub_add_cancel]

/-- The product that recovers gross alignment uses total bond mass and
the mean cosine weighted by that same mass. -/
theorem weighted_product (g : BondGraph n m) (r : ℝ) (φ : Fin n → ℝ) (k : Fin m → NNReal)
    (h : 0 < ∑ e, (k e : ℝ)) :
    capital (alignmentObservable (weight g k) (circle φ) / ∑ e, (k e : ℝ))
        (∑ e, (k e : ℝ)) - maintenance r k =
      freeCapital g r φ (fun e => (k e : ℝ)) := by
  unfold capital maintenance
  rw [div_mul_cancel₀ _ h.ne', common_alignment, freeCapital_eq_spine]

theorem recover_free (hn : 0 < n) (g : BondGraph n m) (r p : ℝ)
    (φ : Fin n → ℝ) (k : Fin m → NNReal) :
    spectral g p φ k / diversity p φ - maintenance r k =
      freeCapital g r φ (fun e => (k e : ℝ)) := by
  rw [spectral_eq g r, mul_div_cancel_right₀ _ (diversity_pos hn p φ).ne', add_sub_cancel_right]

/-- Removing the diversity factor and charging maintenance transfers the
spine theorem even as the shape, total weight and cost all change. -/
theorem corrected_ascent (hn : 0 < n) (g : BondGraph n m) (η r p : ℝ)
    (hη : 0 ≤ η) (hr : 0 < r) (φ : ℝ → Fin n → ℝ) (k : ℝ → Fin m → NNReal)
    (t : ℝ) (hpos : ∀ e, 0 < k t e)
    (hφ : ∀ i, HasDerivAt (fun s => φ s i)
      (Spine.phaseDrift (bondCoupling g (k t)) (Spine.unitState (φ t)) i) t)
    (hk : ∀ e, HasDerivAt (fun s => (k s e : ℝ))
      (Spine.clr η r⁻¹ (bondDiff g (φ t) e) (k t e)) t) :
    0 ≤ deriv (fun s => spectral g p (φ s) (k s) / diversity p (φ s) - maintenance r (k s)) t := by
  simp_rw [recover_free hn, freeCapital_eq_spine]
  exact coherence_ascent_on_spine g η r hη hr.ne' φ k t hpos hφ hk

/-- Exact finite-change test for the *uncorrected* spectral score, including
when the participation factor changes. No division by alignment. -/
theorem transfer_iff (g : BondGraph n m) (r p : ℝ)
    (φ ψ : Fin n → ℝ) (k l : Fin m → NNReal) :
    spectral g p φ k ≤ spectral g p ψ l ↔
      (freeCapital g r φ (fun e => (k e : ℝ)) + maintenance r k) *
        (diversity p φ - diversity p ψ) ≤
      ((freeCapital g r ψ (fun e => (l e : ℝ)) - freeCapital g r φ (fun e => (k e : ℝ))) +
        (maintenance r l - maintenance r k)) * diversity p ψ := by
  rw [spectral_eq g r p φ, spectral_eq g r p ψ]
  constructor <;> intro h <;> linarith only [h]

/- The next three equalities compare values. Equality on the unit circle
does not assert that unconstrained amplitude dynamics stay on that circle. -/
open AmplitudeJointCoherenceAscent ThermalJointCoherenceAscent

theorem amplitude_on_circle (V : ℝ → ℝ) (g : BondGraph n m) (r : ℝ)
    (φ : Fin n → ℝ) (k : Fin m → ℝ) :
    slFreeCapital V g r (fun i => Real.cos (φ i)) (fun i => Real.sin (φ i)) k =
      freeCapital g r φ k - n * V 1 := by
  simp [slFreeCapital, freeCapital, ampAlign, bondDiff, Real.cos_sub,
    Real.cos_sq_add_sin_sq, sub_right_comm]

theorem driven_value (V : ℝ → ℝ) (g : BondGraph n m) (r : ℝ)
    (ux uy x y : Fin n → ℝ) (k : Fin m → ℝ) :
    slDrivenCapital V g r ux uy x y k =
      slFreeCapital V g r x y k + ∑ i, (x i * ux i + y i * uy i) := by
  unfold slDrivenCapital slEnergy slFreeCapital
  ring

/-- A common coupling vector for every configuration. Normalization makes
the maintenance term count exactly once. -/
theorem thermal_average {Ω : Type*} [Fintype Ω] (g : BondGraph n m) (r T : ℝ)
    (φ : Ω → Fin n → ℝ) (k : Fin m → ℝ) (q : Ω → ℝ) (hq : ∑ ω, q ω = 1) :
    thermalCapital T (clrCost r) (fun ω e => Real.cos (bondDiff g (φ ω) e)) q k =
      (∑ ω, q ω * freeCapital g r (φ ω) k) - T * ∑ ω, q ω * Real.log (q ω) := by
  unfold thermalCapital alignment freeCapital
  simp_rw [mul_sub, Finset.sum_sub_distrib]
  rw [← Finset.sum_mul, hq, one_mul]
  ring

/- A live, aligned edge. The phases stay equal and its positive strength
follows the CLR at the observation time. This is a derivative comparison,
not a global existence or convergence claim. -/
def edge : BondGraph 2 1 := ⟨fun _ => 0, fun _ => 1⟩

theorem aligned_spectral (p : ℝ) (k : NNReal) :
    spectral edge p 0 (fun _ => k) = (k : ℝ) := by
  have h := (unit_sphere_participationRatio_bounds (by decide : 0 < 2)
    (circle 0) (unit_circle 0)).2.2.2.2.2.2.2.2.1.mpr (fun _ _ => Or.inl rfl)
  rw [spectral_eq edge 1]
  simp [freeCapital, maintenance, bondDiff, diversity, h]

theorem opposite_rates (p : ℝ) (k : ℝ → NNReal) (t : ℝ) (hpos : 0 < (k t : ℝ))
    (hk : HasDerivAt (fun s => (k s : ℝ)) (clrDrift 1 1 1 (k t)) t) :
    0 < deriv (fun s => freeCapital edge 1 0 (fun _ => (k s : ℝ))) t ∧
    deriv (fun s => spectral edge p 0 (fun _ => k s)) t < 0 := by
  obtain ⟨hR, hlt⟩ := R0_pos_lt_self _ hpos
  have hdrop : clrDrift 1 1 1 (k t) < 0 := by
    unfold clrDrift
    linarith
  have h := (joint_coherence_ascent edge 1 1 (by norm_num) one_ne_zero
    (fun _ => 0) (fun s _ => (k s : ℝ)) t (fun _ => hpos)
    (fun i => by simpa [phaseGrad, bondDiff] using hasDerivAt_const t (0 : ℝ))
    (fun e => by simpa [bondDiff] using hk)).1
  have hgap : clrCostSlope 1 (k t) - 1 ≠ 0 := by
    intro heq
    rw [clrDrift_eq_mobility_form 1 1 1 _ hpos one_ne_zero, heq, mul_zero] at hdrop
    exact (lt_irrefl _ hdrop)
  constructor
  · rw [h.deriv]
    apply add_pos_of_nonneg_of_pos (Finset.sum_nonneg fun _ _ => sq_nonneg _)
    simpa [bondDiff, clrMobility] using mul_pos hR (sq_pos_of_ne_zero hgap)
  · simp_rw [aligned_spectral]
    exact hk.deriv.trans_lt hdrop

/-- Explicit positive curve realizing the CLR tangent at t = 0, k = 1.
No claim about the exponential solving the nonlinear ODE away from zero. -/
theorem live_witness (p : ℝ) :
    ∃ k : ℝ → NNReal, k 0 = 1 ∧
      HasDerivAt (fun s => (k s : ℝ)) (clrDrift 1 1 1 (k 0)) 0 ∧
      0 < deriv (fun s => freeCapital edge 1 0 (fun _ => (k s : ℝ))) 0 ∧
      deriv (fun s => spectral edge p 0 (fun _ => k s)) 0 < 0 := by
  let a := clrDrift 1 1 1 1
  let k : ℝ → NNReal := fun s => ⟨Real.exp (a * s), (Real.exp_pos _).le⟩
  have h0 : k 0 = 1 := by
    apply NNReal.eq
    change Real.exp (a * 0) = (1 : ℝ)
    rw [mul_zero, Real.exp_zero]
  have hk : HasDerivAt (fun s => (k s : ℝ)) (clrDrift 1 1 1 (k 0)) 0 := by
    rw [h0, NNReal.coe_one]
    change HasDerivAt (fun s => Real.exp (a * s)) a 0
    simpa using ((hasDerivAt_id' (0 : ℝ)).const_mul a).exp
  exact ⟨k, h0, hk, opposite_rates p k 0 (by rw [h0]; simp) hk⟩

#print axioms unit_circle
#print axioms diversity_pos
#print axioms common_alignment
#print axioms spectral_eq
#print axioms weighted_product
#print axioms recover_free
#print axioms corrected_ascent
#print axioms transfer_iff
#print axioms amplitude_on_circle
#print axioms driven_value
#print axioms thermal_average
#print axioms aligned_spectral
#print axioms opposite_rates
#print axioms live_witness

end
end CoherenceLattice.Ascent

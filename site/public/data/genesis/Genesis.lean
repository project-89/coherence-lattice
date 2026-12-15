/-
Copyright (c) 2026 Project 89 and contributors. Apache-2.0.
Genesis • exact mathematics behind the clock, memory and scale instruments.
Check with Foundation 8991bf39354599224e3a1d93f606bccffdbddafa.
The statements use real arithmetic. Floating point, trig/Bessel evaluation,
time discretisation error and fidelity to physical systems are separate questions.
-/
import Foundation.Rung2_Matter_3D.AdaptiveMetaOscillatorCoarseGrainingAndScaleHandoff

namespace Genesis

open Foundation.Rung2.AdaptiveMetaOscillatorCoarseGrainingAndScaleHandoff
open Foundation.Rung2.UnifiedAlignmentCliffordCLRLivingSlabAndKirchhoffThresholds
  (alignedCliffordCLR_U1)
open Foundation.Rung0.CliffordMotherPrimitive (R_U1)
open RealInnerProductSpace

noncomputable section

/-- One Euler step of a reciprocal pair on an unwrapped angular chart. -/
def turn (x y ω k h : ℝ) := x + h * (ω + k * Real.sin (y - x))

/-- The interaction redistributes angular advance without changing its total. -/
theorem reciprocal_sum (x y u v k h : ℝ) :
    turn x y u k h + turn y x v k h = x + y + h * (u + v) := by
  unfold turn
  rw [show x - y = -(y - x) by ring, Real.sin_neg]
  ring

/-- After an identical phase reset, the next displacement contrast isolates link memory.
A zero sine or zero step can hide a surviving difference in the links. -/
theorem probe_contrast (x y ω k₁ k₂ h : ℝ) :
    turn x y ω k₁ h - turn x y ω k₂ h =
      h * (k₁ - k₂) * Real.sin (y - x) := by
  unfold turn
  ring

/-- A right-angle stimulus on the adjacent site separates two couplings.
The shared rate may include other identical forces at the measured site. -/
theorem listen_identity (ω k₁ k₂ h : ℝ) :
    turn 0 (Real.pi / 2) ω k₁ h - turn 0 (Real.pi / 2) ω k₂ h = h * (k₁ - k₂) := by
  rw [probe_contrast, sub_zero, Real.sin_pi_div_two, mul_one]

/-- Replacing a sector by its mean for a sign query only. The caller must
bound deviations at every port, including the ones near a boundary. -/
theorem safe_sector {n : ℕ} (x : Fin n → ℝ) (m d : ℝ)
    (bound : ∀ i, |x i - m| ≤ d) (margin : d < |m|) (i : Fin n) :
    (0 < x i ↔ 0 < m) ∧ (x i < 0 ↔ m < 0) := by
  have H := abs_lt.mp ((bound i).trans_lt margin)
  rcases le_total 0 m with h | h
  · rw [abs_of_nonneg h] at H
    constructor <;> constructor <;> intro <;> linarith
  · rw [abs_of_nonpos h] at H
    constructor <;> constructor <;> intro <;> linarith

/-- Equal states with equal inputs remain equal under the same deterministic update. -/
theorem matched_twin {S : Type*} (step : ℕ → S → S) (a b : ℕ → S)
    (ha : ∀ n, a (n+1) = step n (a n)) (hb : ∀ n, b (n+1) = step n (b n))
    (reset : a 0 = b 0) (n : ℕ) : a n = b n := by
  induction n with
  | zero => exact reset
  | succ n ih => rw [ha, hb, ih]

/-- The geometric rate budget in Module 92, with the face and the bulk kept distinct. -/
def faceBudget {E : Type*} [NormedAddCommGroup E] [InnerProductSpace ℝ E]
    {ι : Type*} (I : Finset ι) (w K : ι → ℝ) (a b : ι → E) (A B : E) (η : ℝ) : ℝ :=
  let τA := ‖(∑ e ∈ I, w e • a e) - A‖
  let τB := ‖(∑ e ∈ I, w e • b e) - B‖
  let va := ∑ e ∈ I, w e * ‖a e - A‖ ^ 2
  let vb := ∑ e ∈ I, w e * ‖b e - B‖ ^ 2
  η * (1 / 2 * Real.sqrt (2 * (va + vb) * wVar I w K) + 1 / 2 * wVar I w K +
    (τA * ‖B‖ + ‖A‖ * τB + Real.sqrt va * Real.sqrt vb) * R_U1 (wMean I w K))

/-- Compare the mean of individually updated links to a single Euler update
of the mean. Same starting links, same step, same learning parameters. -/
theorem face_euler {E : Type*} [NormedAddCommGroup E] [InnerProductSpace ℝ E]
    {ι : Type*} (I : Finset ι) (w K : ι → ℝ) (a b : ι → E) (A B : E)
    {lo hi η r h : ℝ} (hlo : 0 < lo) (hη : 0 < η) (hh : 0 ≤ h)
    (hw : ∀ e ∈ I, 0 ≤ w e) (hw1 : ∑ e ∈ I, w e = 1)
    (hK : ∀ e ∈ I, K e ∈ Set.Icc lo hi)
    (ha : ∀ e ∈ I, ‖a e‖ = 1) (hb : ∀ e ∈ I, ‖b e‖ = 1) (hA : ‖A‖ ≤ 1) :
    |wMean I w (fun e => K e + h * alignedCliffordCLR_U1 η r ⟪a e, b e⟫ (K e)) -
      (wMean I w K + h * alignedCliffordCLR_U1 η r ⟪A, B⟫ (wMean I w K))| ≤
      h * faceBudget I w K a b A B η := by
  have hrate := (geometric_block_rotor_clr_fidelity_u1_su2 (rEff := r)
    I w K a b A B hlo hη hw hw1 hK ha hb hA).1
  have linear (f : ι → ℝ) : wMean I w (fun e => K e + h * f e) =
      wMean I w K + h * wMean I w f := by
    unfold wMean
    rw [Finset.mul_sum, ← Finset.sum_add_distrib]
    exact Finset.sum_congr rfl fun i _ => by ring
  rw [linear (fun e => alignedCliffordCLR_U1 η r ⟪a e, b e⟫ (K e)),
    add_sub_add_left_eq_sub, ← mul_sub, abs_mul, abs_of_nonneg hh]
  exact mul_le_mul_of_nonneg_left hrate hh

/-- A threshold decision can only be coarsened when its strict margin beats
the uncertainty. Equality is deliberately left to the fine calculation. -/
theorem strict_read {fine coarse threshold budget : ℝ}
    (bound : |fine - coarse| ≤ budget) (room : budget < |coarse - threshold|) :
    (threshold < fine ↔ threshold < coarse) ∧ (fine < threshold ↔ coarse < threshold) := by
  rcases abs_le.mp bound with ⟨h₁, h₂⟩
  rcases lt_abs.mp room with h | h <;> constructor <;> constructor <;> intro <;> linarith

/-- A cell containing a leaf and its successive ancestors need only supply a
radius that covers each child ball. This statement uses no probabilistic
independence and works for any finite depth, including a single child. -/
theorem hierarchy_radius {E : Type*} [NormedAddCommGroup E]
    (center : ℕ → E) (radius : ℕ → ℝ) (leaf : 0 ≤ radius 0)
    (n : ℕ) (cover : ∀ j < n,
      radius j + ‖center j - center (j+1)‖ ≤ radius (j+1)) :
    ‖center 0 - center n‖ ≤ radius n := by
  induction n with
  | zero => simpa using leaf
  | succ n ih =>
    have prev := ih (fun j hj => cover j (Nat.lt_succ_of_lt hj))
    calc
      _ = ‖(center 0 - center n) + (center n - center (n+1))‖ := by
        rw [sub_add_sub_cancel]
      _ ≤ ‖center 0 - center n‖ + ‖center n - center (n+1)‖ := norm_add_le _ _
      _ ≤ radius n + ‖center n - center (n+1)‖ := by gcongr
      _ ≤ radius (n+1) := cover n (Nat.lt_succ_self n)

/-- Project a clock onto a unit axis. If the decision margin at the chosen
ancestor beats the propagated radius, the fine and coarse decisions coincide.
This certifies a particular read, without claiming that time evolution closes. -/
theorem folded_projection {E : Type*} [NormedAddCommGroup E] [InnerProductSpace ℝ E]
    (center : ℕ → E) (radius : ℕ → ℝ) (leaf : 0 ≤ radius 0)
    (n : ℕ) (cover : ∀ j < n,
      radius j + ‖center j - center (j+1)‖ ≤ radius (j+1))
    (axis : E) (unit : ‖axis‖ = 1) (threshold : ℝ)
    (room : radius n < |⟪center n, axis⟫ - threshold|) :
    (threshold < ⟪center 0, axis⟫ ↔ threshold < ⟪center n, axis⟫) ∧
    (⟪center 0, axis⟫ < threshold ↔ ⟪center n, axis⟫ < threshold) := by
  apply strict_read _ room
  rw [← inner_sub_left]
  exact (abs_real_inner_le_norm _ _).trans (by
    rw [unit, mul_one]
    exact hierarchy_radius center radius leaf n cover)

/-- One more level may amplify the old error before adding its own defect. -/
theorem next_level {f : ℝ → ℝ} {x y z L prior localError : ℝ}
    (hL : 0 ≤ L) (previous : |x - y| ≤ prior)
    (stable : |f x - f y| ≤ L * |x - y|) (localStep : |f y - z| ≤ localError) :
    |f x - z| ≤ L * prior + localError := by
  exact (abs_sub_le (f x) (f y) z).trans
    (add_le_add (stable.trans (mul_le_mul_of_nonneg_left previous hL)) localStep)

/-- A contracting comparison cannot amplify a bound that covers its own
persistent defect. Each step still needs its recurrence checked. -/
theorem enduring_budget {e : ℕ → ℝ} {q δ cap : ℝ} (hq : 0 ≤ q)
    (floor : q * cap + δ ≤ cap) (initial : e 0 ≤ cap)
    (step : ∀ n, e (n+1) ≤ q * e n + δ) (n : ℕ) : e n ≤ cap := by
  induction n with
  | zero => exact initial
  | succ n ih => exact (step n).trans ((add_le_add_left (mul_le_mul_of_nonneg_left ih hq) δ).trans floor)

end
end Genesis

#print axioms Genesis.reciprocal_sum
#print axioms Genesis.probe_contrast
#print axioms Genesis.matched_twin
#print axioms Genesis.face_euler
#print axioms Genesis.strict_read
#print axioms Genesis.next_level
#print axioms Genesis.enduring_budget
#print axioms Genesis.listen_identity
#print axioms Genesis.safe_sector
#print axioms Genesis.hierarchy_radius
#print axioms Genesis.folded_projection

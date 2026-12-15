/-
Copyright (c) 2026 Project 89 and contributors. Apache-2.0.
Genesis • What remains after the swimmers leave?

The water uses the four-neighbour discrete phase step in Cone. Only the
neighbourhood is different at a seam. These statements work for any finite
neighbour set, including a periodic sheet. The new links are read at the
following tick. No assumption that links freeze during the wait is needed.

The browser stores principal angles. We give the increment on the lifted
chart and explicitly check when reducing by whole turns cannot hide it.
The floating-point solver, interventions and measurements are checked apart.
-/
import Response
import Foundation.Rung0_Substrate.R0Monotone
import Mathlib.Analysis.Real.Pi.Bounds

namespace Genesis.Wake

open Genesis.Cone
noncomputable section
variable {ι : Type*}

/-- After matching the phases and free rates, only the previous links can
    cause the first separation. Contributions from several edges may cancel. -/
theorem first_difference (N : Finset ι) (θ K L : ι → ℝ) (i : ι) (ω h : ℝ) :
    euler N θ K i ω h - euler N θ L i ω h =
      h * ∑ j ∈ N, (K j - L j) * Real.sin (θ j - θ i) := by
  unfold euler
  simp_rw [sub_mul, Finset.sum_sub_distrib]
  ring

/-- Synchronous free motion is a blind preparation, even for unequal links. -/
theorem flat_step (N : Finset ι) (K : ι → ℝ) (i : ι) (u ω h : ℝ) :
    euler N (fun _ => u) K i ω h = u + h * ω := by
  simp [euler]

/-- All clocks keep exactly the common angle for as long as the rates are
    uniform and there are no kicks. K may change at *every* step. The chart
    operation must be the same at each site. -/
theorem flat_wait (N : ι → Finset ι) (K : ℕ → ι → ι → ℝ)
    (θ : ℕ → ι → ℝ) (u ω : ℕ → ℝ) (chart : ℝ → ℝ) (h : ℝ)
    (start : ∀ i, θ 0 i = u 0)
    (clock : ∀ t, u (t+1) = chart (u t + h * ω t))
    (water : ∀ t i, θ (t+1) i = chart (euler (N i) (θ t) (K t i) i (ω t) h))
    (n : ℕ) (i : ι) : θ n i = u n := by
  induction n generalizing i with
  | zero => exact start i
  | succ t ih =>
      have flat : θ t = fun _ => u t := funext ih
      rw [water, flat, flat_step, clock]

/-- While phases are equal the cosine is one. This still changes a link.
    The coefficient 0.9935 is 1 - (0.04 × 0.65) / 4. -/
def aligned (k : ℝ) : ℝ :=
  k + 0.04 * 0.65 * (Foundation.Bessel.R0 k - k / 4)

/-- The exact circular response keeps the live link in the invariant band. -/
theorem aligned_band {k : ℝ} (hk : k ∈ Set.Icc (0 : ℝ) 4) :
    aligned k ∈ Set.Icc (0 : ℝ) 4 := by
  simpa only [one_mul, aligned] using link_envelope hk
    (show (1:ℝ) ∈ Set.Icc (-1 : ℝ) 1 by constructor <;> norm_num) (bessel_envelope k hk.1)

/-- Distinct link histories cannot coalesce in one aligned step. The
    lower bound uses Foundation's monotonicity of the Bessel response. -/
theorem aligned_gap {a b : ℝ} (ha : 0 ≤ a) (hab : a ≤ b) :
    0.9935 * (b - a) ≤ aligned b - aligned a := by
  have mono := Foundation.Bessel.R0_strictMonoOn.monotoneOn
    (show a ∈ Set.Ici (0:ℝ) from ha) (show b ∈ Set.Ici (0:ℝ) from ha.trans hab) hab
  unfold aligned
  linarith

/-- A silent interval of any finite length preserves a strict difference
    in the exact living rule. The lower bound shrinks and gives no promise
    of detectability at finite precision. -/
theorem finite_wait {a b : ℝ} (ha : a ∈ Set.Icc (0 : ℝ) 4)
    (hb : b ∈ Set.Icc (0 : ℝ) 4) (hab : a < b) (n : ℕ) :
    0 < (0.9935 : ℝ)^n * (b - a) ∧
    (0.9935 : ℝ)^n * (b - a) ≤ aligned^[n] b - aligned^[n] a := by
  induction n generalizing a b with
  | zero => simpa using sub_pos.mpr hab
  | succ n ih =>
    have gap := aligned_gap ha.1 hab.le
    have pos : 0 < (0.9935 : ℝ) := by norm_num
    have kept := mul_pos pos (sub_pos.mpr hab)
    have prev := ih (aligned_band ha) (aligned_band hb) (sub_pos.mp (kept.trans_le gap))
    rw [pow_succ, mul_assoc, Function.iterate_succ_apply, Function.iterate_succ_apply]
    exact ⟨mul_pos (pow_pos pos n) kept,
      (mul_le_mul_of_nonneg_left gap (pow_pos pos n).le).trans prev.2⟩

/-- Turn just site q by a quarter. Each direct neighbour i reads one bond
    from the old time slice, even though that bond also changes this tick. -/
theorem quarter_probe (N : Finset ι) (θ K L : ι → ℝ) (i q : ι) (ω h : ℝ)
    (adj : q ∈ N) (tilt : θ q - θ i = Real.pi / 2)
    (flat : ∀ j ∈ N, j ≠ q → θ j = θ i) :
    euler N θ K i ω h - euler N θ L i ω h = h * (K q - L q) := by
  rw [first_difference, Finset.sum_eq_single_of_mem q adj]
  · rw [tilt, Real.sin_pi_div_two, mul_one]
  · intro j hj ne
    simp [flat j hj ne]

/-- Pick an edge that was strictly stronger in one history at the start
    of the silent interval. Turn its source by a quarter after the wait.
    The neighbour must move farther in that history on the very next tick.
    The representatives of the common starting angles can wrap freely. -/
theorem read_after_wait (N : Finset ι) (θ K L : ι → ℝ) (i q : ι) (ω : ℝ)
    (adj : q ∈ N) (tilt : θ q - θ i = Real.pi / 2)
    (flat : ∀ j ∈ N, j ≠ q → θ j = θ i)
    {a b : ℝ} (ha : a ∈ Set.Icc (0 : ℝ) 4) (hb : b ∈ Set.Icc (0 : ℝ) 4)
    (hab : a < b) (n : ℕ) (l : L q = aligned^[n] a) (k : K q = aligned^[n] b)
    (z : ι → ℤ) :
    0 < 0.04 * ((0.9935 : ℝ)^n * (b - a)) ∧
    0.04 * ((0.9935 : ℝ)^n * (b - a)) ≤
      euler N (fun j => θ j + z j * (2 * Real.pi)) K i ω 0.04 -
      euler N (fun j => θ j + z j * (2 * Real.pi)) L i ω 0.04 := by
  have gap := finite_wait ha hb hab n
  rw [chart_step, chart_step, add_sub_add_right_eq_sub,
      quarter_probe N θ K L i q ω 0.04 adj tilt flat, k, l]
  exact ⟨mul_pos (by norm_num) gap.1, mul_le_mul_of_nonneg_left gap.2 (by norm_num)⟩

/-- A site that is neither the probe nor adjacent to it stays blind at
    this tick. No neighbourhood assumption is needed outside N. -/
theorem quiet_neighbourhood (N : Finset ι) (θ K L : ι → ℝ) (i : ι) (ω h : ℝ)
    (flat : ∀ j ∈ N, θ j = θ i) :
    euler N θ K i ω h = euler N θ L i ω h := by
  apply sub_eq_zero.mp
  rw [first_difference, Finset.sum_eq_zero]
  · exact mul_zero _
  · intro j hj
    simp [flat j hj]

/-- At h = 0.04 and K between 0 and 4, the single-edge signal is at most
    0.16 radians. It lies strictly inside the principal arc. -/
theorem probe_margin {x y k l : ℝ} (hk : k ∈ Set.Icc (0 : ℝ) 4)
    (hl : l ∈ Set.Icc (0 : ℝ) 4) (signal : x - y = 0.04 * (k - l)) :
    |x - y| ≤ 0.16 ∧ |x - y| < Real.pi := by
  have bound : |x - y| ≤ 0.16 := by
    rw [signal, abs_le]
    constructor <;> linarith [hk.1, hk.2, hl.1, hl.2]
  exact ⟨bound, lt_of_le_of_lt bound (by linarith [Real.pi_gt_three])⟩

/-- A receiver can wrap at the boundary of the chart. Among all lifts,
    the unique one within a half turn of zero is the predicted signal. -/
theorem unique_short_arc {x y : ℝ} (m : ℤ)
    (hx : |x| < Real.pi) (hy : |y| ≤ Real.pi)
    (same : x - y = m * (2 * Real.pi)) : x = y := by
  obtain ⟨xa, xb⟩ := abs_lt.mp hx
  obtain ⟨ya, yb⟩ := abs_le.mp hy
  rcases lt_trichotomy m 0 with h | h | h
  · have small : (m : ℝ) ≤ -1 := by exact_mod_cast (show m ≤ -1 by omega)
    nlinarith [Real.pi_pos]
  · subst m
    simp only [Int.cast_zero, zero_mul] at same
    exact sub_eq_zero.mp same
  · have large : (1 : ℝ) ≤ m := by exact_mod_cast (show 1 ≤ m by omega)
    nlinarith [Real.pi_pos]

end
end Genesis.Wake

#print axioms Genesis.Wake.first_difference
#print axioms Genesis.Wake.flat_step
#print axioms Genesis.Wake.flat_wait
#print axioms Genesis.Wake.aligned_band
#print axioms Genesis.Wake.aligned_gap
#print axioms Genesis.Wake.finite_wait
#print axioms Genesis.Wake.quarter_probe
#print axioms Genesis.Wake.read_after_wait
#print axioms Genesis.Wake.quiet_neighbourhood
#print axioms Genesis.Wake.probe_margin
#print axioms Genesis.Wake.unique_short_arc

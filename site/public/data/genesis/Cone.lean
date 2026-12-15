/-
Copyright (c) 2026 Project 89 and contributors. Apache-2.0.
Genesis • finite-horizon forecasts on the open oscillator sheet.
Check with the Mathlib revision used by Genesis.lean.

All results concern the discrete Euler system over the reals. The response
bound is a hypothesis. Table interpolation and floating-point evaluation
in the browser require separate checks.
-/
import Mathlib.Analysis.SpecialFunctions.Trigonometric.Bounds
import Mathlib.Tactic.Linarith
import Mathlib.Tactic.Ring

namespace Genesis.Cone

noncomputable section

variable {ι : Type*}

/-- One site reads the old phases and the old strengths of its incident links.
On an open square sheet the neighbour set has at most four members. -/
def euler (N : Finset ι) (θ K : ι → ℝ) (i : ι) (ω h : ℝ) : ℝ :=
  θ i + h * (ω + ∑ j ∈ N, K j * Real.sin (θ j - θ i))

/-- The oriented area and dot product used in the field update give the
signed pull and the alignment for the same pair of phases. -/
theorem field_projections (x y : ℝ) :
    Real.cos x * Real.sin y - Real.sin x * Real.cos y = Real.sin (y - x) ∧
    Real.cos x * Real.cos y + Real.sin x * Real.sin y = Real.cos (y - x) := by
  rw [Real.sin_sub, Real.cos_sub]
  constructor <;> ring

/-- Choose an integer number of turns once per site, then keep that choice
throughout the forecast. One step preserves these offsets exactly. -/
theorem chart_step (N : Finset ι) (θ K : ι → ℝ) (i : ι) (ω h : ℝ) (z : ι → ℤ) :
    euler N (fun j => θ j + z j * (2 * Real.pi)) K i ω h =
      euler N θ K i ω h + z i * (2 * Real.pi) := by
  have same (j : ι) :
      Real.sin (θ j + z j * (2 * Real.pi) - (θ i + z i * (2 * Real.pi))) =
        Real.sin (θ j - θ i) := by
    convert Real.sin_add_int_mul_two_pi (θ j - θ i) (z j - z i) using 2
    rw [Int.cast_sub]
    ring
  unfold euler
  simp_rw [same]
  ring

/-- The living link step uses h = 0.04, η = 0.65 and 2/R = 1/4. The lower
bound uses response ≤ k/2. The upper bound uses response ≤ 1. -/
theorem link_envelope {k c response : ℝ} (hk : k ∈ Set.Icc (0 : ℝ) 4)
    (hc : c ∈ Set.Icc (-1 : ℝ) 1) (hr : response ∈ Set.Icc 0 (min 1 (k / 2))) :
    k + 0.04 * 0.65 * (c * response - k / 4) ∈ Set.Icc (0 : ℝ) 4 := by
  have lo := mul_le_mul_of_nonneg_right hc.1 hr.1
  have hi := mul_le_mul_of_nonneg_right hc.2 hr.1
  obtain ⟨r₁, r₂⟩ := le_min_iff.mp hr.2
  constructor
  · linarith [hk.1]
  · linarith [hk.2]

/-- The link can adapt at every tick. Only its history up to the tick
of interest needs to obey the law. -/
theorem link_history (K c : ℕ → ℝ) (r : ℝ → ℝ) (initial : K 0 ∈ Set.Icc (0 : ℝ) 4)
    (response : ∀ k ∈ Set.Icc (0 : ℝ) 4, r k ∈ Set.Icc 0 (min 1 (k / 2)))
    (T : ℕ) (align : ∀ t < T, c t ∈ Set.Icc (-1 : ℝ) 1)
    (adapt : ∀ t < T, K (t + 1) = K t + 0.04 * 0.65 * (c t * r (K t) - K t / 4)) :
    K T ∈ Set.Icc (0 : ℝ) 4 := by
  induction T with
  | zero => exact initial
  | succ t ih =>
    have prev := ih (fun s hs => align s (Nat.lt_succ_of_lt hs))
      (fun s hs => adapt s (Nat.lt_succ_of_lt hs))
    rw [adapt t (Nat.lt_succ_self _)]
    exact link_envelope prev (align t (Nat.lt_succ_self _)) (response _ prev)

/-- Even a site with four incident links at their maximum spends only
0.64 of the unit step budget. Boundaries can have fewer neighbours. -/
theorem square_budget (N : Finset ι) (K : ι → ℝ) (degree : N.card ≤ 4)
    (links : ∀ j ∈ N, K j ≤ 4) :
    0.04 * (∑ j ∈ N, K j) ≤ (0.64 : ℝ) := by
  have total := Finset.sum_le_card_nsmul N K 4 links
  rw [nsmul_eq_mul] at total
  have card : (N.card : ℝ) ≤ 4 := by exact_mod_cast degree
  linarith

/-- On a common arc no wider than π, a neighbour can pull a site toward
either endpoint by at most its distance to that endpoint. -/
theorem sine_bounds {x y a b : ℝ} (hx : x ∈ Set.Icc a b) (hy : y ∈ Set.Icc a b)
    (width : b - a ≤ Real.pi) : Real.sin (y - x) ∈ Set.Icc (a - x) (b - x) := by
  rcases le_total x y with h | h
  · have pos := Real.sin_nonneg_of_nonneg_of_le_pi (sub_nonneg.mpr h)
      (by linarith [hx.1, hy.2])
    exact ⟨(sub_nonpos.mpr hx.1).trans pos,
      (Real.sin_le (sub_nonneg.mpr h)).trans (sub_le_sub_right hy.2 x)⟩
  · have neg := Real.sin_nonpos_of_nonpos_of_neg_pi_le (sub_nonpos.mpr h)
      (by linarith [hx.2, hy.1])
    have aux := Real.sin_le (sub_nonneg.mpr h)
    rw [← neg_sub y x, Real.sin_neg] at aux
    exact ⟨by linarith [hy.1], neg.trans (sub_nonneg.mpr hx.2)⟩

/-- A local maximum principle. Sum the two bounds on each signed pull
with the current link weights. Only the natural speed can carry the site
outside the old interval when the total scaled weight is at most one. -/
theorem euler_bounds (N : Finset ι) (θ K : ι → ℝ) (i : ι) {a b u v ω h : ℝ}
    (self : θ i ∈ Set.Icc a b) (near : ∀ j ∈ N, θ j ∈ Set.Icc a b)
    (speed : ω ∈ Set.Icc u v) (width : b - a ≤ Real.pi) (hh : 0 ≤ h)
    (links : ∀ j ∈ N, 0 ≤ K j) (budget : h * (∑ j ∈ N, K j) ≤ 1) :
    euler N θ K i ω h ∈ Set.Icc (a + h * u) (b + h * v) := by
  have arc (j) (hj : j ∈ N) := sine_bounds self (near j hj) width
  have lo : (∑ j ∈ N, K j) * (a - θ i) ≤ ∑ j ∈ N, K j * Real.sin (θ j - θ i) := by
    rw [Finset.sum_mul]
    exact Finset.sum_le_sum fun j hj => mul_le_mul_of_nonneg_left (arc j hj).1 (links j hj)
  have hi : (∑ j ∈ N, K j * Real.sin (θ j - θ i)) ≤ (∑ j ∈ N, K j) * (b - θ i) := by
    rw [Finset.sum_mul]
    exact Finset.sum_le_sum fun j hj => mul_le_mul_of_nonneg_left (arc j hj).2 (links j hj)
  unfold euler
  constructor
  · linarith only [mul_le_mul_of_nonpos_right budget (sub_nonpos.mpr self.1),
      mul_le_mul_of_nonneg_left lo hh, mul_le_mul_of_nonneg_left speed.1 hh]
  · linarith only [mul_le_mul_of_nonneg_right budget (sub_nonneg.mpr self.2),
      mul_le_mul_of_nonneg_left hi hh, mul_le_mul_of_nonneg_left speed.2 hh]

/-- S H is the target. Working backwards, each earlier slice must contain
both the next slice and all its neighbours. There is no restriction on
phases or inputs outside this cone. The equality excludes additional
forcing on each required update. Link strengths may change every tick. -/
structure Evolution (N : ι → Finset ι) (S : ℕ → Finset ι) (H : ℕ) (h : ℝ)
    (θ : ℕ → ι → ℝ) (ω : ι → ℝ) (K : ℕ → ι → ι → ℝ) : Prop where
  nested : ∀ t < H, S (t + 1) ⊆ S t
  covers : ∀ t < H, ∀ i ∈ S (t + 1), N i ⊆ S t
  links : ∀ t < H, ∀ i ∈ S (t + 1), ∀ j ∈ N i, 0 ≤ K t i j
  budget : ∀ t < H, ∀ i ∈ S (t + 1), h * (∑ j ∈ N i, K t i j) ≤ 1
  step : ∀ t < H, ∀ i ∈ S (t + 1), θ (t + 1) i = euler (N i) (θ t) (K t i) i (ω i) h

variable {N : ι → Finset ι} {S : ℕ → Finset ι} {H : ℕ} {h a b u v : ℝ}
  {θ : ℕ → ι → ℝ} {ω : ι → ℝ} {K : ℕ → ι → ι → ℝ}

/-- A site needed at time t belongs to every earlier slice. -/
theorem slice_subset (nested : ∀ t < H, S (t + 1) ⊆ S t) {s t : ℕ}
    (hst : s ≤ t) (ht : t ≤ H) : S t ⊆ S s := by
  induction t, hst using Nat.le_induction with
  | base => exact Finset.Subset.refl _
  | succ t _ ih => exact Finset.Subset.trans (nested t ht) (ih (Nat.le_of_succ_le ht))

/-- Derive the sign and weight assumptions from the lab's living update
on a sheet of degree at most four. Only links inside the initial cone
need initial bounds. Only updates feeding the next slice are constrained. -/
theorem square_evolution (nested : ∀ t < H, S (t + 1) ⊆ S t)
    (covers : ∀ t < H, ∀ i ∈ S (t + 1), N i ⊆ S t)
    (degree : ∀ i ∈ S 0, (N i).card ≤ 4)
    (initial : ∀ i ∈ S 0, ∀ j ∈ N i, j ∈ S 0 → K 0 i j ∈ Set.Icc (0 : ℝ) 4)
    (r : ℝ → ℝ) (response : ∀ k ∈ Set.Icc (0 : ℝ) 4, r k ∈ Set.Icc 0 (min 1 (k / 2)))
    (adapt : ∀ t < H, ∀ i ∈ S (t + 1), ∀ j ∈ N i,
      K (t + 1) i j = K t i j + 0.04 * 0.65 *
        (Real.cos (θ t j - θ t i) * r (K t i j) - K t i j / 4))
    (step : ∀ t < H, ∀ i ∈ S (t + 1), θ (t + 1) i = euler (N i) (θ t) (K t i) i (ω i) 0.04) :
    Evolution N S H 0.04 θ ω K := by
  have bounds (t) (ht : t < H) (i) (hi : i ∈ S (t + 1)) (j) (hj : j ∈ N i) :
      K t i j ∈ Set.Icc (0 : ℝ) 4 := by
    have i₀ := slice_subset nested (Nat.zero_le _) (Nat.succ_le_of_lt ht) hi
    have j₀ := slice_subset nested (Nat.zero_le _) ht.le (covers t ht i hi hj)
    refine link_history (fun s => K s i j) (fun s => Real.cos (θ s j - θ s i)) r
      (initial i i₀ j hj j₀) response t (fun _ _ => abs_le.mp (Real.abs_cos_le_one _)) ?_
    intro s hs
    have earlier := slice_subset nested (Nat.succ_le_succ hs.le) (Nat.succ_le_of_lt ht) hi
    exact adapt s (hs.trans ht) i earlier j hj
  refine ⟨nested, covers, fun t ht i hi j hj => (bounds t ht i hi j hj).1, ?_, step⟩
  intro t ht i hi
  have i₀ := slice_subset nested (Nat.zero_le _) (Nat.succ_le_of_lt ht) hi
  exact (square_budget (N i) (K t i) (degree i i₀)
    (fun j hj => (bounds t ht i hi j hj).2)).trans (by norm_num)

/-- An integer shift per site picks one common real chart for the initial
cone, even when the original phases straddle a cut of the circle. -/
theorem chart_evolution (run : Evolution N S H h θ ω K) (z : ι → ℤ) :
    Evolution N S H h (fun t i => θ t i + z i * (2 * Real.pi)) ω K := by
  refine ⟨run.nested, run.covers, run.links, run.budget, ?_⟩
  intro t ht i hi
  rw [run.step t ht i hi, chart_step]

/-- Future phases on the shrinking slices stay in a translating interval.
Its width grows only with the spread of natural speeds. It suffices to
check the half-turn condition once at the forecast horizon. -/
theorem phase_enclosure (run : Evolution N S H h θ ω K) (hh : 0 ≤ h) (huv : u ≤ v)
    (initial : ∀ i ∈ S 0, θ 0 i ∈ Set.Icc a b)
    (speeds : ∀ i ∈ S 0, ω i ∈ Set.Icc u v)
    (width : b - a + H * h * (v - u) ≤ Real.pi)
    (t : ℕ) (ht : t ≤ H) (i : ι) (hi : i ∈ S t) :
    θ t i ∈ Set.Icc (a + t * h * u) (b + t * h * v) := by
  induction t generalizing i with
  | zero => simpa using initial i hi
  | succ t ih =>
    have prev := ih (Nat.le_of_succ_le ht)
    have arc : b + t * h * v - (a + t * h * u) ≤ Real.pi := by
      have time : (t : ℝ) ≤ H := Nat.cast_le.mpr (Nat.le_of_succ_le ht)
      have growth := mul_le_mul_of_nonneg_right (mul_le_mul_of_nonneg_right time hh)
        (sub_nonneg.mpr huv)
      linarith only [width, growth]
    have step := euler_bounds (N i) (θ t) (K t i) i
      (prev i (run.nested t ht hi)) (fun j hj => prev j (run.covers t ht i hi hj))
      (speeds i (slice_subset run.nested (Nat.zero_le _) ht hi)) arc hh
      (run.links t ht i hi) (run.budget t ht i hi)
    rw [run.step t ht i hi, Nat.cast_succ]
    constructor
    · linarith only [step.1]
    · linarith only [step.2]

/-- Sine is 1-Lipschitz, so the angular half-width bounds the height error.
A strict clearance rules out contact with the waterline at either end. -/
theorem midpoint_sign {x low high water : ℝ} (inside : x ∈ Set.Icc low high)
    (room : (high - low) / 2 < |Real.sin ((low + high) / 2) - water|) :
    (water < Real.sin x ↔ water < Real.sin ((low + high) / 2)) ∧
    (Real.sin x < water ↔ Real.sin ((low + high) / 2) < water) := by
  have radius : |x - (low + high) / 2| ≤ (high - low) / 2 := by
    exact abs_le.mpr ⟨by linarith [inside.1], by linarith [inside.2]⟩
  obtain ⟨lo, hi⟩ := abs_le.mp ((Real.abs_sin_sub_sin_le _ _).trans radius)
  rcases lt_abs.mp room with h | h <;> constructor <;> constructor <;> intro <;> linarith

/-- A single projected midpoint answers every target site's threshold
question at H. The conclusion concerns that read only, in exact reals. -/
theorem forecast_sign (run : Evolution N S H h θ ω K) (hh : 0 ≤ h) (huv : u ≤ v)
    (initial : ∀ i ∈ S 0, θ 0 i ∈ Set.Icc a b)
    (speeds : ∀ i ∈ S 0, ω i ∈ Set.Icc u v)
    (width : b - a + H * h * (v - u) ≤ Real.pi) (water : ℝ)
    (room : ((b + H * h * v) - (a + H * h * u)) / 2 <
      |Real.sin (((a + H * h * u) + (b + H * h * v)) / 2) - water|) :
    let height := Real.sin (((a + H * h * u) + (b + H * h * v)) / 2)
    ∀ i ∈ S H, (water < Real.sin (θ H i) ↔ water < height) ∧
      (Real.sin (θ H i) < water ↔ height < water) := by
  intro height i hi
  exact midpoint_sign (phase_enclosure run hh huv initial speeds width H le_rfl i hi) room

/-- The predictor may unwrap just the initial observations. The conclusion
reads the original field at H, with no change to its stored phases. -/
theorem chart_forecast (run : Evolution N S H h θ ω K) (hh : 0 ≤ h) (huv : u ≤ v)
    (z : ι → ℤ) (initial : ∀ i ∈ S 0, θ 0 i + z i * (2 * Real.pi) ∈ Set.Icc a b)
    (speeds : ∀ i ∈ S 0, ω i ∈ Set.Icc u v)
    (width : b - a + H * h * (v - u) ≤ Real.pi) (water : ℝ)
    (room : ((b + H * h * v) - (a + H * h * u)) / 2 <
      |Real.sin (((a + H * h * u) + (b + H * h * v)) / 2) - water|) :
    let height := Real.sin (((a + H * h * u) + (b + H * h * v)) / 2)
    ∀ i ∈ S H, (water < Real.sin (θ H i) ↔ water < height) ∧
      (Real.sin (θ H i) < water ↔ height < water) := by
  simpa only [Real.sin_add_int_mul_two_pi] using
    forecast_sign (chart_evolution run z) hh huv initial speeds width water room

end
end Genesis.Cone

#print axioms Genesis.Cone.field_projections
#print axioms Genesis.Cone.chart_step
#print axioms Genesis.Cone.link_envelope
#print axioms Genesis.Cone.link_history
#print axioms Genesis.Cone.square_budget
#print axioms Genesis.Cone.sine_bounds
#print axioms Genesis.Cone.euler_bounds
#print axioms Genesis.Cone.slice_subset
#print axioms Genesis.Cone.square_evolution
#print axioms Genesis.Cone.chart_evolution
#print axioms Genesis.Cone.phase_enclosure
#print axioms Genesis.Cone.midpoint_sign
#print axioms Genesis.Cone.forecast_sign
#print axioms Genesis.Cone.chart_forecast

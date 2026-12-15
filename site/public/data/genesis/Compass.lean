/-
Copyright (c) 2026 Project 89 and contributors. Apache-2.0.
Genesis • a residual certificate for the Compass electronic instrument.
Check with the Mathlib revision used by Genesis.lean.

After whitening, the lab uses a symmetric operator on nine real coordinates.
These proofs work in a real inner-product space. They concern exact inputs at
one geometry. Numerical factorization, integral accuracy and errors along a
nuclear trajectory are separate questions.
-/
import Mathlib

namespace Genesis.Compass

open RealInnerProductSpace
noncomputable section

variable {E : Type*} [NormedAddCommGroup E] [InnerProductSpace ℝ E]
variable {A : E →ₗ[ℝ] E} {x y : E} {μ δ ev : ℝ}

/-- For unit y this is P = I − y yᵀ. -/
def project (y v : E) : E := v - ⟪y, v⟫ • y

def residual (A : E →ₗ[ℝ] E) (y : E) (μ : ℝ) : E := A y - μ • y

/-- The full-space test applies P(A − τI)P + y yᵀ without constructing
a basis for the complement. Its last term fills the removed direction. -/
def testOperator (A : E →ₗ[ℝ] E) (y : E) (τ : ℝ) (v : E) : E :=
  project y (A (project y v) - τ • project y v) + ⟪y, v⟫ • y

/-- Expanding the projections gives the rank updates used by the lab.
The only matrix-vector product needed to form those updates is A y. -/
theorem expanded_test (symmetric : A.IsSymmetric) (unit : ‖y‖ = 1)
    (center : ⟪y, A y⟫ = μ) (τ : ℝ) (v : E) :
    testOperator A y τ v =
      A v - τ • v - ⟪y, v⟫ • A y - ⟪A y, v⟫ • y + ((μ + τ + 1) * ⟪y, v⟫) • y := by
  simp only [testOperator, project, map_sub, map_smul, inner_sub_right,
    real_inner_smul_right, real_inner_self_eq_norm_sq, unit, center, ← symmetric y v]
  module

theorem projection_geometry (unit : ‖y‖ = 1) (v : E) :
    ⟪y, project y v⟫ = 0 ∧ ‖project y v‖ ^ 2 = ‖v‖ ^ 2 - ⟪y, v⟫ ^ 2 := by
  unfold project
  constructor
  · rw [inner_sub_right, real_inner_smul_right, real_inner_self_eq_norm_sq, unit]
    ring
  · rw [norm_sub_sq_real, real_inner_smul_right, norm_smul, unit, Real.norm_eq_abs,
      mul_one, sq_abs, real_inner_comm y v]
    ring

theorem projected_form (A : E →ₗ[ℝ] E) (y : E) (τ : ℝ) (v : E) :
    ⟪v, testOperator A y τ v⟫ =
      ⟪project y v, A (project y v)⟫ - τ * ‖project y v‖ ^ 2 + ⟪y, v⟫ ^ 2 := by
  have symmetric (w : E) : ⟪v, project y w⟫ = ⟪project y v, w⟫ := by
    unfold project
    rw [inner_sub_left, inner_sub_right, real_inner_smul_left, real_inner_smul_right,
      real_inner_comm y v]
    ring
  rw [testOperator, inner_add_right, symmetric, inner_sub_right, real_inner_smul_right,
    real_inner_self_eq_norm_sq, real_inner_smul_right, real_inner_comm y v]
  ring

/-- Nonnegative quadratic form on the full space is equivalent to a
non-strict lower bound on the complement. -/
theorem projected_psd (A : E →ₗ[ℝ] E) (unit : ‖y‖ = 1) (τ : ℝ) :
    (∀ v, 0 ≤ ⟪v, testOperator A y τ v⟫) ↔
    (∀ z, ⟪y, z⟫ = 0 → τ * ‖z‖ ^ 2 ≤ ⟪z, A z⟫) := by
  constructor
  · intro test z hz
    simpa [projected_form, project, hz, sub_nonneg] using test z
  · intro bound v
    rw [projected_form]
    exact add_nonneg (sub_nonneg.mpr (bound _ (projection_geometry unit v).1))
      (sq_nonneg _)

/-- A positive definite test gives a strict bound at every nonzero
complement vector. Equality in the weak bound may therefore be rejected. -/
theorem projected_spd (A : E →ₗ[ℝ] E) (unit : ‖y‖ = 1) (τ : ℝ) :
    (∀ v ≠ 0, 0 < ⟪v, testOperator A y τ v⟫) ↔
    (∀ z ≠ 0, ⟪y, z⟫ = 0 → τ * ‖z‖ ^ 2 < ⟪z, A z⟫) := by
  constructor
  · intro test z nz hz
    simpa [projected_form, project, hz, sub_pos] using test z nz
  · intro bound v nv
    rw [projected_form]
    by_cases hp : project y v = 0
    · have ne : ⟪y, v⟫ ≠ 0 := by
        intro h
        exact nv (by simpa [project, h] using hp)
      simpa [hp] using sq_pos_of_ne_zero ne
    · exact add_pos_of_pos_of_nonneg
        (sub_pos.mpr (bound _ hp (projection_geometry unit v).1)) (sq_nonneg _)

/-- The trial energy μ, the trial vector y and the measured complement
floor μ + δ. This contains no information about the exact eigenvector. -/
structure Guard (A : E →ₗ[ℝ] E) (y : E) (μ δ : ℝ) : Prop where
  symmetric : A.IsSymmetric
  unit : ‖y‖ = 1
  center : ⟪y, A y⟫ = μ
  positive : 0 < δ
  floor : ∀ z, ⟪y, z⟫ = 0 → (μ + δ) * ‖z‖ ^ 2 ≤ ⟪z, A z⟫

theorem guard_from_spd (symmetric : A.IsSymmetric) (unit : ‖y‖ = 1)
    (center : ⟪y, A y⟫ = μ) (positive : 0 < δ)
    (test : ∀ v ≠ 0, 0 < ⟪v, testOperator A y (μ + δ) v⟫) :
    Guard A y μ δ := by
  refine ⟨symmetric, unit, center, positive, ?_⟩
  intro z hz
  by_cases zero : z = 0
  · simp [zero]
  · exact ((projected_spd A unit _).mp test z zero hz).le

/-- A normalized mode no higher than the trial energy, with its global
sign chosen to face the trial vector. Ground ordering is proved below. -/
structure Mode (A : E →ₗ[ℝ] E) (y x : E) (μ ev : ℝ) : Prop where
  unit : ‖x‖ = 1
  eigen : A x = ev • x
  low : ev ≤ μ
  aligned : 0 ≤ ⟪y, x⟫

/-- In finite dimension a minimum on the unit sphere supplies such a
mode. This rules out an empty comparison class for the electronic block. -/
theorem mode_exists [FiniteDimensional ℝ E] (symmetric : A.IsSymmetric)
    (unit : ‖y‖ = 1) (center : ⟪y, A y⟫ = μ) : ∃ ev x, Mode A y x μ ev := by
  haveI := FiniteDimensional.proper_rclike ℝ E
  let T := symmetric.toSelfAdjoint
  have hy : y ∈ Metric.sphere (0 : E) 1 := by simpa using unit
  obtain ⟨v, hv, hmin⟩ := (isCompact_sphere (0 : E) 1).exists_isMinOn
    ⟨y, hy⟩ T.val.reApplyInnerSelf_continuous.continuousOn
  have hv1 : ‖v‖ = 1 := by simpa using hv
  have low : ⟪v, A v⟫ ≤ μ := by
    rw [← center, real_inner_comm (A v) v, real_inner_comm (A y) y]
    exact hmin hy
  have sphere : IsMinOn T.val.reApplyInnerSelf (Metric.sphere (0 : E) ‖v‖) v := by
    rw [hv1]
    exact hmin
  have eq : A v = ⟪v, A v⟫ • v := by
    have stationary := T.prop.eq_smul_self_of_isLocalExtrOn (Or.inl sphere.localize)
    change A v = (⟪A v, v⟫ / ‖v‖ ^ 2) • v at stationary
    simpa [hv1, real_inner_comm v (A v)] using stationary
  rcases le_total 0 ⟪y, v⟫ with h | h
  · exact ⟨_, v, hv1, eq, low, h⟩
  · exact ⟨_, -v, by simpa using hv1, by rw [map_neg, smul_neg]; exact congrArg Neg.neg eq, low,
      by simpa [inner_neg_right] using h⟩

theorem positive_overlap (g : Guard A y μ δ) (mode : Mode A y x μ ev) :
    0 < ⟪y, x⟫ := by
  rcases mode.aligned.eq_or_lt with zero | pos
  · have h := g.floor x zero.symm
    rw [mode.eigen, real_inner_smul_right, real_inner_self_eq_norm_sq, mode.unit] at h
    linarith [g.positive, mode.low]
  · exact pos

/-- Subtracting any multiple of an eigenvector leaves the quadratic form
of A − ev I unchanged. The coefficient need not be an orthogonal projection. -/
theorem shifted_form (symmetric : A.IsSymmetric) (eigen : A x = ev • x) (v : E) (b : ℝ) :
    ⟪v - b • x, A (v - b • x)⟫ - ev * ‖v - b • x‖ ^ 2 =
      ⟪v, A v⟫ - ev * ‖v‖ ^ 2 := by
  have cross : ⟪x, A v⟫ = ev * ⟪x, v⟫ := by
    rw [← symmetric, eigen, real_inner_smul_left]
  rw [map_sub, map_smul, eigen]
  simp only [← real_inner_self_eq_norm_sq, inner_sub_right, inner_sub_left,
    real_inner_smul_right, real_inner_smul_left, cross]
  ring

/-- The same floor holds on the complement of the exact mode. To test a
vector v there, subtract a multiple of x until it is perpendicular to y.
This can only increase its norm and preserves the shifted form. -/
theorem complement_order (g : Guard A y μ δ) (mode : Mode A y x μ ev)
    (v : E) (orth : ⟪x, v⟫ = 0) : (μ + δ) * ‖v‖ ^ 2 ≤ ⟪v, A v⟫ := by
  let b := ⟪y, v⟫ / ⟪y, x⟫
  have perp : ⟪y, v - b • x⟫ = 0 := by
    rw [inner_sub_right, real_inner_smul_right, show b * ⟪y, x⟫ = ⟪y, v⟫ from
      div_mul_cancel₀ _ (positive_overlap g mode).ne', sub_self]
  have longer : ‖v‖ ^ 2 ≤ ‖v - b • x‖ ^ 2 := by
    rw [norm_sub_sq_real, real_inner_smul_right, real_inner_comm x v, orth]
    linarith [sq_nonneg ‖b • x‖]
  have width : 0 ≤ μ + δ - ev := by linarith [mode.low, g.positive]
  linarith only [mul_le_mul_of_nonneg_left longer width, g.floor _ perp,
    shifted_form g.symmetric mode.eigen v b]

/-- The comparison eigenvalue is the global minimum and the only
directions attaining it lie on the line through x. -/
theorem rayleigh_floor (g : Guard A y μ δ) (mode : Mode A y x μ ev) (v : E) :
    ev * ‖v‖ ^ 2 ≤ ⟪v, A v⟫ ∧
    (⟪v, A v⟫ = ev * ‖v‖ ^ 2 ↔ v = ⟪x, v⟫ • x) := by
  have floor := complement_order g mode _ (projection_geometry mode.unit v).1
  have unchanged : ⟪project x v, A (project x v)⟫ - ev * ‖project x v‖ ^ 2 =
      ⟪v, A v⟫ - ev * ‖v‖ ^ 2 := shifted_form g.symmetric mode.eigen _ _
  have bound : (μ + δ - ev) * ‖project x v‖ ^ 2 ≤ ⟪v, A v⟫ - ev * ‖v‖ ^ 2 := by
    linarith only [floor, unchanged]
  have pos : 0 < μ + δ - ev := by linarith [g.positive, mode.low]
  constructor
  · exact sub_nonneg.mp ((mul_nonneg pos.le (sq_nonneg _)).trans bound)
  · constructor
    · intro eq
      have zero : project x v = 0 := by
        by_contra ne
        have strict := mul_pos pos (sq_pos_of_ne_zero (norm_ne_zero_iff.mpr ne))
        linarith only [bound, eq, strict]
      exact sub_eq_zero.mp zero
    · intro aligned
      have zero : project x v = 0 := sub_eq_zero.mpr aligned
      rw [zero] at unchanged
      exact sub_eq_zero.mp (by simpa using unchanged.symm)

/-- A zero residual by itself only says stationary. With the complement
guard the trial vector is a ground state, and no excited state can pass. -/
theorem guarded_stationary (g : Guard A y μ δ) (stationary : residual A y μ = 0) (v : E) :
    μ * ‖v‖ ^ 2 ≤ ⟪v, A v⟫ ∧
    (⟪v, A v⟫ = μ * ‖v‖ ^ 2 ↔ v = ⟪y, v⟫ • y) := by
  exact rayleigh_floor g ⟨g.unit, sub_eq_zero.mp stationary, le_rfl,
    by rw [real_inner_self_eq_norm_sq]; exact sq_nonneg _⟩ v

theorem residual_orthogonal (unit : ‖y‖ = 1) (center : ⟪y, A y⟫ = μ) :
    ⟪y, residual A y μ⟫ = 0 := by
  rw [residual, inner_sub_right, center, real_inner_smul_right, real_inner_self_eq_norm_sq, unit]
  ring

/-- With a = ⟨y,x⟩, z = x − a y and r = A y − μ y, these are the
parallel and perpendicular parts of the eigenvector equation. -/
theorem residual_identities (g : Guard A y μ δ) (mode : Mode A y x μ ev) :
    let z := project y x
    let r := residual A y μ
    (μ - ev) * ⟪y, x⟫ = -⟪z, r⟫ ∧
    ⟪z, A z⟫ = ev * ‖z‖ ^ 2 - ⟪y, x⟫ * ⟪z, r⟫ := by
  intro z r
  have perp : ⟪z, y⟫ = 0 := by rw [real_inner_comm]; exact (projection_geometry g.unit x).1
  constructor
  · have cross : ⟪x, A y⟫ = ev * ⟪x, y⟫ := by
      rw [← g.symmetric, mode.eigen, real_inner_smul_left]
    have cancel : ⟪y, r⟫ = 0 := residual_orthogonal g.unit g.center
    unfold z project
    rw [inner_sub_left, real_inner_smul_left, cancel]
    unfold r residual
    rw [inner_sub_right, real_inner_smul_right, cross, real_inner_comm y x]
    ring
  · have along : ⟪z, x⟫ = ‖z‖ ^ 2 := by
      calc
        _ = ⟪z, x - ⟪y, x⟫ • y⟫ := by rw [inner_sub_right, real_inner_smul_right, perp]; ring
        _ = _ := real_inner_self_eq_norm_sq z
    have image : A z = ev • x - ⟪y, x⟫ • A y := by
      unfold z project
      rw [map_sub, map_smul, mode.eigen]
    unfold r residual
    rw [image, inner_sub_right, inner_sub_right, real_inner_smul_right, real_inner_smul_right,
      real_inner_smul_right, along, perp]
    ring

/-- The complement equation retains the actual separation μ + δ − ev,
which is at least δ. No division by a possibly vanishing sine is needed. -/
theorem scaled_angle (g : Guard A y μ δ) (mode : Mode A y x μ ev) :
    (μ + δ - ev) * ‖project y x‖ ≤ ⟪y, x⟫ * ‖residual A y μ‖ := by
  let z := project y x
  let r := residual A y μ
  have floor := g.floor z (projection_geometry g.unit x).1
  have eq : ⟪z, A z⟫ = ev * ‖z‖ ^ 2 - ⟪y, x⟫ * ⟪z, r⟫ := (residual_identities g mode).2
  have cross : -⟪z, r⟫ ≤ ‖z‖ * ‖r‖ := (neg_le_abs _).trans (abs_real_inner_le_norm z r)
  change (μ + δ - ev) * ‖z‖ ≤ ⟪y, x⟫ * ‖r‖
  rcases (norm_nonneg z).eq_or_lt with zero | pos
  · rw [← zero, mul_zero]
    exact mul_nonneg mode.aligned (norm_nonneg _)
  · apply (mul_le_mul_iff_right₀ pos).mp
    linarith only [floor, eq, mul_le_mul_of_nonneg_left cross mode.aligned]

/-- The norm of the component missed by y is the sine of the angle
between the two rays. Its computable upper bound is residual over gap. -/
theorem residual_angle (g : Guard A y μ δ) (mode : Mode A y x μ ev) :
    Real.sqrt (1 - ⟪y, x⟫ ^ 2) = ‖project y x‖ ∧
    ‖project y x‖ ≤ ‖residual A y μ‖ / δ := by
  have geom := (projection_geometry g.unit x).2
  rw [mode.unit, one_pow] at geom
  refine ⟨by rw [← geom, Real.sqrt_sq (norm_nonneg _)], ?_⟩
  have align : ⟪y, x⟫ ≤ 1 := by
    simpa [g.unit, mode.unit] using (abs_le.mp (abs_real_inner_le_norm y x)).2
  rw [le_div_iff₀ g.positive]
  linarith only [scaled_angle g mode,
    mul_le_mul_of_nonneg_right mode.low (norm_nonneg (project y x)),
    mul_le_mul_of_nonneg_right align (norm_nonneg (residual A y μ))]

/-- With signs aligned, chord distance is at most √2 times the sine. -/
theorem state_error (g : Guard A y μ δ) (mode : Mode A y x μ ev) :
    ‖x - y‖ ≤ Real.sqrt 2 * (‖residual A y μ‖ / δ) := by
  have align : ⟪y, x⟫ ≤ 1 := by
    simpa [g.unit, mode.unit] using (abs_le.mp (abs_real_inner_le_norm y x)).2
  have chord : ‖x - y‖ ≤ Real.sqrt 2 * ‖project y x‖ := by
    apply (sq_le_sq₀ (norm_nonneg _) (by positivity)).mp
    rw [norm_sub_sq_real, mul_pow, Real.sq_sqrt (by norm_num : (0 : ℝ) ≤ 2),
      (projection_geometry g.unit x).2, mode.unit, g.unit, real_inner_comm y x]
    linarith only [mul_nonneg mode.aligned (sub_nonneg.mpr align)]
  exact chord.trans (mul_le_mul_of_nonneg_left (residual_angle g mode).2 (Real.sqrt_nonneg _))

/-- Combining both residual identities gives a quadratic bound before
we replace the unknown separation by its guaranteed lower bound. -/
theorem quadratic_gap (g : Guard A y μ δ) (mode : Mode A y x μ ev) :
    (μ - ev) * (μ + δ - ev) ≤ ‖residual A y μ‖ ^ 2 := by
  have parallel : (μ - ev) * ⟪y, x⟫ ≤ ‖project y x‖ * ‖residual A y μ‖ := by
    rw [(residual_identities g mode).1]
    exact (neg_le_abs _).trans (abs_real_inner_le_norm _ _)
  have width : 0 ≤ μ + δ - ev := by linarith [g.positive, mode.low]
  apply (mul_le_mul_iff_right₀ (positive_overlap g mode)).mp
  linarith only [mul_le_mul_of_nonneg_right parallel width,
    mul_le_mul_of_nonneg_right (scaled_angle g mode) (norm_nonneg (residual A y μ))]

/-- The trial energy overestimates the ground energy by at most s²/δ. -/
theorem temple_bound (g : Guard A y μ δ) (mode : Mode A y x μ ev) :
    0 ≤ μ - ev ∧ μ - ev ≤ ‖residual A y μ‖ ^ 2 / δ := by
  refine ⟨sub_nonneg.mpr mode.low, (le_div_iff₀ g.positive).mpr ?_⟩
  linarith only [quadratic_gap g mode, sq_nonneg (μ - ev)]

/-- C and D denote the whitened derivatives of H and G respectively.
The repulsion derivative dV is common to the trial and exact force. -/
def force (C D : E →ₗ[ℝ] E) (energy dV : ℝ) (v : E) : ℝ :=
  -⟪v, (C - energy • D) v⟫ - dV

/-- L and T represent an invertible factor and its transpose. The lab
uses T = Lᵀ. Whiten each block B by applying L⁻¹ B L⁻ᵀ. -/
def whiten (L T : E ≃ₗ[ℝ] E) (B : E →ₗ[ℝ] E) : E →ₗ[ℝ] E :=
  L.symm.toLinearMap.comp (B.comp T.symm.toLinearMap)

/-- Given an exact factorization G = L T, the coordinate change c = T⁻¹v
preserves bilinear forms, converts metric normalization to Euclidean
normalization and carries the generalized eigenproblem in both directions. -/
theorem whitened_coordinates (L T : E ≃ₗ[ℝ] E) (H G : E →ₗ[ℝ] E)
    (transpose : ∀ u v, ⟪u, L v⟫ = ⟪T u, v⟫)
    (factor : ∀ u, G u = L (T u)) (symmetric : H.IsSymmetric) :
    (∀ (B : E →ₗ[ℝ] E) u v, ⟪u, whiten L T B v⟫ = ⟪T.symm u, B (T.symm v)⟫) ∧
    (whiten L T H).IsSymmetric ∧
    ∀ v, ⟪T.symm v, G (T.symm v)⟫ = ‖v‖ ^ 2 ∧
      ∀ e : ℝ, H (T.symm v) = e • G (T.symm v) ↔ whiten L T H v = e • v := by
  have form (B : E →ₗ[ℝ] E) (u v : E) :
      ⟪u, whiten L T B v⟫ = ⟪T.symm u, B (T.symm v)⟫ := by
    change ⟪u, L.symm (B (T.symm v))⟫ = _
    simpa only [LinearEquiv.apply_symm_apply] using
      (transpose (T.symm u) (L.symm (B (T.symm v)))).symm
  refine ⟨form, ?_, ?_⟩
  · intro u v
    calc
      _ = ⟪v, whiten L T H u⟫ := real_inner_comm _ _
      _ = ⟪T.symm v, H (T.symm u)⟫ := form _ _ _
      _ = ⟪H (T.symm u), T.symm v⟫ := real_inner_comm _ _
      _ = ⟪T.symm u, H (T.symm v)⟫ := symmetric _ _
      _ = _ := (form _ _ _).symm
  · intro v
    rw [factor, T.apply_symm_apply, transpose, T.apply_symm_apply, real_inner_self_eq_norm_sq]
    refine ⟨rfl, ?_⟩
    intro e
    change H (T.symm v) = e • L v ↔ L.symm (H (T.symm v)) = e • v
    constructor
    · intro eq
      rw [eq, map_smul, L.symm_apply_apply]
    · intro eq
      simpa using congrArg L eq

/-- Differentiate the generalized Rayleigh quotient at fixed coefficient
direction. Whiten the derivatives with the factor at the current geometry.
No derivative of the numerical search path is part of this partial force. -/
theorem fixed_ray_force (L T : E ≃ₗ[ℝ] E) (H G : ℝ → E →ₗ[ℝ] E) (V : ℝ → ℝ)
    (r : ℝ) (dH dG : E →ₗ[ℝ] E) (dV : ℝ) (unit : ‖y‖ = 1)
    (transpose : ∀ u v, ⟪u, L v⟫ = ⟪T u, v⟫)
    (factor : ∀ u, G r u = L (T u)) (symmetric : (H r).IsSymmetric)
    (ham : HasDerivAt (fun t => H t (T.symm y)) (dH (T.symm y)) r)
    (metric : HasDerivAt (fun t => G t (T.symm y)) (dG (T.symm y)) r)
    (repulsion : HasDerivAt V dV r) :
    let c := T.symm y
    let q := ⟪y, whiten L T (H r) y⟫
    (-deriv (fun t => ⟪c, H t c⟫ / ⟪c, G t c⟫ + V t) r) =
      force (whiten L T dH) (whiten L T dG) q dV y := by
  intro c q
  obtain ⟨form, _, coordinates⟩ := whitened_coordinates L T (H r) (G r) transpose factor symmetric
  have normalized : ⟪c, G r c⟫ = 1 := by simpa [unit] using (coordinates y).1
  have num : HasDerivAt (fun t => ⟪c, H t c⟫) ⟪c, dH c⟫ r := by
    simpa only [inner_zero_left, add_zero] using (hasDerivAt_const r c).inner ℝ ham
  have den : HasDerivAt (fun t => ⟪c, G t c⟫) ⟪c, dG c⟫ r := by
    simpa only [inner_zero_left, add_zero] using (hasDerivAt_const r c).inner ℝ metric
  have slope : HasDerivAt (fun t => ⟪c, H t c⟫ / ⟪c, G t c⟫ + V t)
      ((⟪c, dH c⟫ * ⟪c, G r c⟫ - ⟪c, H r c⟫ * ⟪c, dG c⟫) / ⟪c, G r c⟫ ^ 2 + dV) r :=
    (num.div den (by rw [normalized]; exact one_ne_zero)).add repulsion
  rw [slope.deriv, normalized]
  unfold force q c
  simp only [LinearMap.sub_apply, LinearMap.smul_apply, inner_sub_right,
    real_inner_smul_right, form]
  ring

def BoundedForm (B : E →ₗ[ℝ] E) (M : ℝ) : Prop :=
  ∀ u v, |⟪u, B v⟫| ≤ M * ‖u‖ * ‖v‖

/-- Change the two slots one at a time. This estimate does not require
symmetry of the derivative matrix. -/
theorem quadratic_change {B : E →ₗ[ℝ] E} {M : ℝ} (bound : BoundedForm B M)
    (hx : ‖x‖ = 1) (hy : ‖y‖ = 1) :
    |⟪x, B x⟫ - ⟪y, B y⟫| ≤ 2 * M * ‖x - y‖ := by
  have split : ⟪x, B x⟫ - ⟪y, B y⟫ = ⟪x - y, B x⟫ + ⟪y, B (x - y)⟫ := by
    rw [map_sub, inner_sub_left, inner_sub_right]
    ring
  rw [split]
  refine (abs_add_le _ _).trans ((add_le_add (bound (x - y) x) (bound y (x - y))).trans ?_)
  rw [hx, hy]
  exact le_of_eq (by ring)

/-- Changing the energy in C − energy D contributes its own term.
Changing the vector alone would miss the moving-overlap correction. -/
theorem force_split (C D : E →ₗ[ℝ] E) (μ ev dV : ℝ) (x y : E) :
    force C D μ dV y - force C D ev dV x =
      (⟪x, (C - μ • D) x⟫ - ⟪y, (C - μ • D) y⟫) + (μ - ev) * ⟪x, D x⟫ := by
  simp only [force, LinearMap.sub_apply, LinearMap.smul_apply, inner_sub_right,
    real_inner_smul_right]
  ring

def radius (M N s δ : ℝ) : ℝ := 2 * Real.sqrt 2 * M * s / δ + N * s ^ 2 / δ

/-- One nuclear coordinate at one geometry. The vector error enters
linearly in the residual, and the energy correction enters quadratically. -/
theorem force_bound (g : Guard A y μ δ) (mode : Mode A y x μ ev)
    {C D : E →ₗ[ℝ] E} {M N : ℝ} (hM : 0 ≤ M) (hN : 0 ≤ N)
    (matrix : BoundedForm (C - μ • D) M) (metric : BoundedForm D N) (dV : ℝ) :
    |force C D μ dV y - force C D ev dV x| ≤ radius M N ‖residual A y μ‖ δ := by
  have first := (quadratic_change matrix mode.unit g.unit).trans
    (mul_le_mul_of_nonneg_left (state_error g mode) (by positivity))
  have d : |⟪x, D x⟫| ≤ N := by simpa [mode.unit] using metric x x
  have second : |(μ - ev) * ⟪x, D x⟫| ≤ ‖residual A y μ‖ ^ 2 / δ * N := by
    rw [abs_mul, abs_of_nonneg (temple_bound g mode).1]
    exact (mul_le_mul_of_nonneg_left d (temple_bound g mode).1).trans
      (mul_le_mul_of_nonneg_right (temple_bound g mode).2 hN)
  rw [force_split]
  refine (abs_add_le _ _).trans ((add_le_add first second).trans ?_)
  unfold radius
  exact le_of_eq (by ring)

section Coordinates
open scoped Matrix.Norms.Frobenius

abbrev Coordinates (n : ℕ) := EuclideanSpace ℝ (Fin n)
abbrev Block (n : ℕ) := Matrix (Fin n) (Fin n) ℝ

variable {n : ℕ}

/-- The Frobenius norm is the square root of the sum of the squared
entries. Use an explicit name to distinguish it from other matrix norms. -/
def frobenius (B : Block n) : ℝ := ‖B‖

theorem frobenius_formula (B : Block n) :
    frobenius B = Real.sqrt (∑ i, ∑ j, (B i j) ^ 2) := by
  simp only [frobenius, Matrix.frobenius_norm_def, Real.sqrt_eq_rpow,
    Real.rpow_two, Real.norm_eq_abs, sq_abs]

/-- Regard a vector as a single-column matrix to bound the matrix-vector
product, then apply Cauchy–Schwarz to the outer slot. -/
theorem frobenius_bound (B : Block n) :
    BoundedForm (Matrix.toEuclideanLin B) (frobenius B) := by
  intro u v
  have op : ‖Matrix.toEuclideanLin B v‖ ≤ frobenius B * ‖v‖ := by
    have h := Matrix.frobenius_norm_mul B (Matrix.replicateCol Unit (WithLp.ofLp v))
    rw [← Matrix.replicateCol_mulVec, Matrix.frobenius_norm_replicateCol,
      Matrix.frobenius_norm_replicateCol] at h
    exact h
  refine (abs_real_inner_le_norm _ _).trans
    ((mul_le_mul_of_nonneg_left op (norm_nonneg u)).trans ?_)
  exact le_of_eq (by ring)

/-- The instrument bounds the two derivative blocks separately without
relying on cancellation in C − μD. -/
theorem moving_form (C D : Block n) (μ : ℝ) :
    BoundedForm (Matrix.toEuclideanLin C - μ • Matrix.toEuclideanLin D)
      (frobenius C + |μ| * frobenius D) := by
  have h := frobenius_bound (C - μ • D)
  rw [map_sub, map_smul] at h
  have triangle : frobenius (C - μ • D) ≤ frobenius C + |μ| * frobenius D := by
    unfold frobenius
    simpa only [norm_smul, Real.norm_eq_abs] using norm_sub_le C (μ • D)
  intro u v
  exact (h u v).trans (mul_le_mul_of_nonneg_right
    (mul_le_mul_of_nonneg_right triangle (norm_nonneg u)) (norm_nonneg v))

def coordinateRadius (C D : Block n) (μ s δ : ℝ) : ℝ :=
  radius (frobenius C + |μ| * frobenius D) (frobenius D) s δ

/-- The factored expression used in the six-coordinate maximum. -/
theorem coordinate_formula (C D : Block n) (μ s δ : ℝ) :
    coordinateRadius C D μ s δ =
      (2 * Real.sqrt 2 * (frobenius C + |μ| * frobenius D) + s * frobenius D) * s / δ := by
  unfold coordinateRadius radius
  ring

/-- Coordinate force bound with the actual Frobenius inputs and no
remaining abstract matrix-norm assumptions. -/
theorem coordinate_force {A : Coordinates n →ₗ[ℝ] Coordinates n} {x y : Coordinates n}
    (g : Guard A y μ δ) (mode : Mode A y x μ ev) (C D : Block n) (dV : ℝ) :
    |force (Matrix.toEuclideanLin C) (Matrix.toEuclideanLin D) μ dV y -
      force (Matrix.toEuclideanLin C) (Matrix.toEuclideanLin D) ev dV x| ≤
      coordinateRadius C D μ ‖residual A y μ‖ δ := by
  exact force_bound g mode (by unfold frobenius; positivity) (norm_nonneg _)
    (moving_form C D μ) (frobenius_bound D) dV

def peak (C D : Fin 6 → Block n) (μ s δ : ℝ) : ℝ :=
  Finset.univ.sup' Finset.univ_nonempty (fun i => coordinateRadius (C i) (D i) μ s δ)

def cartesian (C D : Fin 6 → Block n) (dV : Fin 6 → ℝ) (energy : ℝ) (v : Coordinates n)
    (i : Fin 6) : ℝ :=
  force (Matrix.toEuclideanLin (C i)) (Matrix.toEuclideanLin (D i)) energy (dV i) v

/-- The maximum of the six computed radii controls every Cartesian force
component simultaneously, including the derivative of the moving basis. -/
theorem all_coordinates {A : Coordinates n →ₗ[ℝ] Coordinates n} {x y : Coordinates n}
    (g : Guard A y μ δ) (mode : Mode A y x μ ev)
    (C D : Fin 6 → Block n) (dV : Fin 6 → ℝ) (i : Fin 6) :
    |cartesian C D dV μ y i - cartesian C D dV ev x i| ≤
      peak C D μ ‖residual A y μ‖ δ := by
  exact (coordinate_force g mode (C i) (D i) (dV i)).trans
    (Finset.le_sup' (fun j => coordinateRadius (C j) (D j) μ ‖residual A y μ‖ δ)
      (Finset.mem_univ i))

section Budget
open scoped Classical

/-- Inspect indices 0 through budget, including the original seed.
Stop at the first ready candidate, the cap, or an extra stopping condition
such as a tiny residual. The final filter still requires both readiness
and isolation. An early stop never overrides either test. -/
def checkedIndex (budget : ℕ) (ready isolated stopEarly : ℕ → Prop) : Option ℕ :=
  let first := (List.range (budget + 1)).find?
    (fun i => decide (ready i ∨ i = budget ∨ stopEarly i))
  first.filter (fun i => decide (ready i ∧ isolated i))

theorem checked_index {budget i : ℕ} {ready isolated stopEarly : ℕ → Prop}
    (issued : checkedIndex budget ready isolated stopEarly = some i) :
    i ≤ budget ∧ ready i ∧ isolated i := by
  unfold checkedIndex at issued
  obtain ⟨chosen, ok⟩ := Option.filter_eq_some_iff.mp issued
  exact ⟨Nat.le_of_lt_succ (List.mem_range.mp (List.mem_of_find?_eq_some chosen)),
    of_decide_eq_true ok⟩

/-- An insufficient budget cannot force the release of an unqualified
candidate. This is a safety statement and gives no convergence guarantee. -/
theorem budget_withhold (budget : ℕ) (ready isolated stopEarly : ℕ → Prop)
    (failed : ∀ i ≤ budget, ¬(ready i ∧ isolated i)) :
    checkedIndex budget ready isolated stopEarly = none := by
  cases result : checkedIndex budget ready isolated stopEarly with
  | none => rfl
  | some i =>
    have hi := checked_index result
    exact (failed i hi.1 hi.2).elim

/-- Both numeric tolerances at the same geometry. The energy-only
comparison omits the second conjunct and is outside the release theorem. -/
def readyBoth (A : Coordinates n →ₗ[ℝ] Coordinates n)
    (C D : Fin 6 → Block n) (δ tol : ℝ) (v : Coordinates n) : Prop :=
  let q := ⟪v, A v⟫
  let s := ‖residual A v q‖
  s ^ 2 / δ ≤ tol ∧ peak C D q s δ ≤ tol

def isolatedAt (A : Coordinates n →ₗ[ℝ] Coordinates n) (δ : ℝ) (v : Coordinates n) : Prop :=
  ∀ w ≠ 0, 0 < ⟪w, testOperator A v (⟪v, A v⟫ + δ) w⟫

/-- End-to-end local release in exact arithmetic. The trial sequence may
come from any search. No ground energy, ground vector, or reference force
is an input to the release test. The conclusion supplies a true ground
pair and bounds the energy and all six force errors at the accepted index. -/
theorem budget_release {A : Coordinates n →ₗ[ℝ] Coordinates n}
    (symmetric : A.IsSymmetric) (positive : 0 < δ)
    (C D : Fin 6 → Block n) (dV : Fin 6 → ℝ) (tol : ℝ)
    (budget : ℕ) (trial : ℕ → Coordinates n) (unit : ∀ j ≤ budget, ‖trial j‖ = 1)
    (stopEarly : ℕ → Prop) (i : ℕ)
    (issued : checkedIndex budget (readyBoth A C D δ tol ∘ trial)
      (isolatedAt A δ ∘ trial) stopEarly = some i) :
    let v := trial i
    let q := ⟪v, A v⟫
    i ≤ budget ∧ ∃ ev x, Mode A v x q ev ∧
      (∀ w, ev * ‖w‖ ^ 2 ≤ ⟪w, A w⟫) ∧
      0 ≤ q - ev ∧ q - ev ≤ tol ∧
      ∀ k, |cartesian C D dV q v k - cartesian C D dV ev x k| ≤ tol := by
  intro v q
  obtain ⟨within, ready, isolated⟩ := checked_index issued
  have norm : ‖v‖ = 1 := unit i within
  have g : Guard A v q δ := guard_from_spd symmetric norm rfl positive isolated
  obtain ⟨ev, x, mode⟩ := mode_exists symmetric norm g.center
  have error := temple_bound g mode
  exact ⟨within, ev, x, mode, fun w => (rayleigh_floor g mode w).1, error.1,
    error.2.trans ready.1, fun k => (all_coordinates g mode C D dV k).trans ready.2⟩

end Budget
end Coordinates

/-- The normalized downhill tangent exists for a nonzero residual. -/
def descent (A : E →ₗ[ℝ] E) (y : E) (μ : ℝ) : E :=
  (-‖residual A y μ‖⁻¹) • residual A y μ

/-- The tangent is orthogonal to y and the off-diagonal element of the
compressed symmetric matrix is exactly minus the residual norm. -/
theorem tangent_entries (unit : ‖y‖ = 1) (center : ⟪y, A y⟫ = μ)
    (moving : residual A y μ ≠ 0) :
    let d := descent A y μ
    ‖d‖ = 1 ∧ ⟪y, d⟫ = 0 ∧ ⟪d, A y⟫ = -‖residual A y μ‖ := by
  have pos := norm_pos_iff.mpr moving
  have perp := residual_orthogonal unit center
  have square : ⟪residual A y μ, A y⟫ = ‖residual A y μ‖ ^ 2 := by
    have zero : ⟪residual A y μ, y⟫ = 0 := by rw [real_inner_comm]; exact perp
    calc
      _ = ⟪residual A y μ, A y - μ • y⟫ := by
        rw [inner_sub_right, real_inner_smul_right, zero]
        ring
      _ = _ := real_inner_self_eq_norm_sq (residual A y μ)
  dsimp only [descent]
  constructor
  · rw [norm_smul, Real.norm_eq_abs, abs_neg, abs_of_pos (inv_pos.mpr pos),
      inv_mul_cancel₀ pos.ne']
  · constructor
    · rw [real_inner_smul_right, perp, mul_zero]
    · rw [real_inner_smul_left, square]
      field_simp

/-- The full search plane is a real two-state circle. Write ν = ⟨d,Ad⟩.
Its double-angle coefficients are (μ+ν)/2, (μ−ν)/2 and −s, so a single
plane turn has the same energy law as the even bond block. -/
theorem rayleigh_plane (symmetric : A.IsSymmetric) (unit : ‖y‖ = 1)
    (center : ⟪y, A y⟫ = μ) (moving : residual A y μ ≠ 0) (β : ℝ) :
    let d := descent A y μ
    let ν := ⟪d, A d⟫
    let w := Real.cos β • y + Real.sin β • d
    ‖w‖ = 1 ∧
    ⟪w, A w⟫ = μ * Real.cos β ^ 2 - 2 * ‖residual A y μ‖ * Real.sin β * Real.cos β +
      ν * Real.sin β ^ 2 ∧
    ⟪w, A w⟫ = (μ + ν) / 2 + (μ - ν) / 2 * Real.cos (2 * β) -
      ‖residual A y μ‖ * Real.sin (2 * β) := by
  intro d ν w
  obtain ⟨normd, perp, off⟩ := tangent_entries unit center moving
  have other : ⟪y, A d⟫ = -‖residual A y μ‖ := by
    rw [← symmetric, real_inner_comm]
    exact off
  unfold d at other
  have reduced : ⟪w, A w⟫ = μ * Real.cos β ^ 2 -
      2 * ‖residual A y μ‖ * Real.sin β * Real.cos β + ν * Real.sin β ^ 2 := by
    unfold w ν d
    simp only [map_add, map_smul, inner_add_left, inner_add_right,
      real_inner_smul_right, real_inner_smul_left, center, off, other]
    ring
  refine ⟨?_, reduced, ?_⟩
  · apply (sq_eq_sq₀ (norm_nonneg _) zero_le_one).mp
    unfold w d
    rw [norm_add_sq_real, norm_smul, norm_smul, unit, normd, real_inner_smul_left,
      real_inner_smul_right, perp, Real.norm_eq_abs, Real.norm_eq_abs, mul_one, mul_one,
      sq_abs, sq_abs]
    linarith only [Real.cos_sq_add_sin_sq β]
  · rw [reduced, Real.cos_two_mul', Real.sin_two_mul]
    linear_combination (μ + ν) / 2 * Real.cos_sq_add_sin_sq β

end
end Genesis.Compass

#print axioms Genesis.Compass.expanded_test
#print axioms Genesis.Compass.projection_geometry
#print axioms Genesis.Compass.projected_form
#print axioms Genesis.Compass.projected_psd
#print axioms Genesis.Compass.projected_spd
#print axioms Genesis.Compass.guard_from_spd
#print axioms Genesis.Compass.mode_exists
#print axioms Genesis.Compass.positive_overlap
#print axioms Genesis.Compass.shifted_form
#print axioms Genesis.Compass.complement_order
#print axioms Genesis.Compass.rayleigh_floor
#print axioms Genesis.Compass.guarded_stationary
#print axioms Genesis.Compass.residual_orthogonal
#print axioms Genesis.Compass.residual_identities
#print axioms Genesis.Compass.scaled_angle
#print axioms Genesis.Compass.residual_angle
#print axioms Genesis.Compass.state_error
#print axioms Genesis.Compass.quadratic_gap
#print axioms Genesis.Compass.temple_bound
#print axioms Genesis.Compass.whitened_coordinates
#print axioms Genesis.Compass.fixed_ray_force
#print axioms Genesis.Compass.quadratic_change
#print axioms Genesis.Compass.force_split
#print axioms Genesis.Compass.force_bound
#print axioms Genesis.Compass.frobenius_formula
#print axioms Genesis.Compass.frobenius_bound
#print axioms Genesis.Compass.moving_form
#print axioms Genesis.Compass.coordinate_formula
#print axioms Genesis.Compass.coordinate_force
#print axioms Genesis.Compass.all_coordinates
#print axioms Genesis.Compass.checked_index
#print axioms Genesis.Compass.budget_withhold
#print axioms Genesis.Compass.budget_release
#print axioms Genesis.Compass.tangent_entries
#print axioms Genesis.Compass.rayleigh_plane

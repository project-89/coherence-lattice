/-
Copyright (c) 2026 Project 89 and contributors. Apache-2.0.
Genesis • a common hemisphere certifies a fold of a sphere-valued field.
Check with the Mathlib revision used by Genesis.lean.

The raw endpoint fields must be continuous on the same domain, with
compatible barycentric descriptions. A cell's witness need not agree
with its neighbours' witnesses. The test is sufficient and concerns
real arithmetic. No numerical winding estimator is identified with degree.
-/
import Mathlib

namespace Genesis.Homotopy

open RealInnerProductSpace
open scoped unitInterval
noncomputable section

variable {E : Type*} [NormedAddCommGroup E] [InnerProductSpace ℝ E]
variable {n : ℕ} {p : Fin n → ℝ} {a b : Fin n → E} {w : E}

structure Barycentric (p : Fin n → ℝ) : Prop where
  nonneg : ∀ i, 0 ≤ p i
  total : ∑ i, p i = 1

def bary (p : Fin n → ℝ) (a : Fin n → E) : E := ∑ i, p i • a i

def blend (t : I) (u v : E) : E := (1 - (t : ℝ)) • u + (t : ℝ) • v

/-- Mixing the raw corners before spatial interpolation gives the same
vector as mixing the two interpolated fields. Normalization comes last. -/
theorem interpolate_corners (p : Fin n → ℝ) (a b : Fin n → E) (t : I) :
    bary p (fun i => blend t (a i) (b i)) = blend t (bary p a) (bary p b) := by
  unfold bary blend
  simp only [smul_add, Finset.sum_add_distrib, Finset.smul_sum]
  congr 1 <;> exact Finset.sum_congr rfl fun i _ => smul_comm _ _ _

/-- A uniform lower bound on the corner projections holds on the whole
closed simplex, including faces with some zero weights. -/
theorem barycentric_margin (weights : Barycentric p) {m : ℝ}
    (lower : ∀ i, m ≤ ⟪w, a i⟫) : m ≤ ⟪w, bary p a⟫ := by
  rw [bary, inner_sum]
  calc
    m = ∑ i, p i * m := by rw [← Finset.sum_mul, weights.total, one_mul]
    _ ≤ _ := Finset.sum_le_sum fun i _ => by
      rw [real_inner_smul_right]
      exact mul_le_mul_of_nonneg_left (lower i) (weights.nonneg i)

/-- At least one weight is positive, even at a vertex or on a shared face. -/
theorem barycentric_positive (weights : Barycentric p)
    (positive : ∀ i, 0 < ⟪w, a i⟫) : 0 < ⟪w, bary p a⟫ := by
  obtain ⟨i, hi, ne⟩ := Finset.exists_ne_zero_of_sum_ne_zero
    (show (∑ j, p j) ≠ 0 by rw [weights.total]; exact one_ne_zero)
  rw [bary, inner_sum]
  simp_rw [real_inner_smul_right]
  exact Finset.sum_pos' (fun j _ => mul_nonneg (weights.nonneg j) (positive j).le)
    ⟨i, hi, mul_pos ((weights.nonneg i).lt_of_ne ne.symm) (positive i)⟩

/-- The same projection bound survives the entire time interval. -/
theorem blend_margin {u v : E} {m : ℝ}
    (left : m ≤ ⟪w, u⟫) (right : m ≤ ⟪w, v⟫) (t : I) :
    m ≤ ⟪w, blend t u v⟫ := by
  rw [blend, inner_add_right, real_inner_smul_right, real_inner_smul_right]
  linarith only [mul_le_mul_of_nonneg_left left (sub_nonneg.mpr t.property.2),
    mul_le_mul_of_nonneg_left right t.property.1]

theorem blend_nonzero {u v : E} (left : 0 < ⟪w, u⟫) (right : 0 < ⟪w, v⟫)
    (t : I) : blend t u v ≠ 0 := by
  have lower := blend_margin (w := w) (min_le_left ⟪w, u⟫ ⟪w, v⟫) (min_le_right _ _) t
  have positive := (lt_min left right).trans_le lower
  intro zero
  rw [zero, inner_zero_right] at positive
  exact lt_irrefl _ positive

/-- One open hemisphere containing both sets of corners rules out zero
at every barycentric position and every interpolation time. -/
theorem cell_nonzero (weights : Barycentric p)
    (fine : ∀ i, 0 < ⟪w, a i⟫) (folded : ∀ i, 0 < ⟪w, b i⟫) (t : I) :
    blend t (bary p a) (bary p b) ≠ 0 := by
  exact blend_nonzero (barycentric_positive weights fine) (barycentric_positive weights folded) t

/-- With a non-unit witness, divide its projection margin by its norm.
For a unit witness the margin itself bounds the distance from zero. -/
theorem cell_clearance (weights : Barycentric p) {m : ℝ} (pole : 0 < ‖w‖)
    (fine : ∀ i, m ≤ ⟪w, a i⟫) (folded : ∀ i, m ≤ ⟪w, b i⟫) (t : I) :
    m / ‖w‖ ≤ ‖blend t (bary p a) (bary p b)‖ := by
  have lower := blend_margin (barycentric_margin weights fine)
    (barycentric_margin weights folded) t
  rw [div_le_iff₀ pole, mul_comm]
  exact lower.trans ((le_abs_self _).trans (abs_real_inner_le_norm _ _))

/-- The lab tries the normalized sum of the eight fine and folded corners.
Mathlib assigns zero to the normalization of zero, which cannot pass. -/
def poleSum (a b : Fin 4 → E) : E := (∑ i, a i) + ∑ i, b i

def pole (a b : Fin 4 → E) : E := NormedSpace.normalize (poleSum a b)

def margin (a b : Fin 4 → E) : ℝ :=
  Finset.univ.inf' Finset.univ_nonempty
    (fun i => min ⟪pole a b, a i⟫ ⟪pole a b, b i⟫)

theorem eight_corners (a b : Fin 4 → E) :
    0 < margin a b ↔ ∀ i, 0 < ⟪pole a b, a i⟫ ∧ 0 < ⟪pole a b, b i⟫ := by
  simp [margin]

/-- The measured minimum over the eight projections is a lower bound
over a continuum of space-time points. Strict positivity also certifies
that the raw sum was safe to normalize. -/
theorem tetra_margin {a b : Fin 4 → E} (passed : 0 < margin a b)
    {p : Fin 4 → ℝ} (weights : Barycentric p) (t : I) :
    poleSum a b ≠ 0 ∧ ‖pole a b‖ = 1 ∧
    margin a b ≤ ‖blend t (bary p a) (bary p b)‖ := by
  have nz : poleSum a b ≠ 0 := by
    intro h
    have positive := ((eight_corners a b).mp passed 0).1
    simp [pole, h] at positive
  have unit : ‖pole a b‖ = 1 := NormedSpace.norm_normalize nz
  have lower (i : Fin 4) :
      margin a b ≤ min ⟪pole a b, a i⟫ ⟪pole a b, b i⟫ :=
    Finset.inf'_le (fun j => min ⟪pole a b, a j⟫ ⟪pole a b, b j⟫) (Finset.mem_univ i)
  refine ⟨nz, unit, ?_⟩
  have bound := cell_clearance weights (show 0 < ‖pole a b‖ by rw [unit]; exact zero_lt_one)
    (fun i => (le_min_iff.mp (lower i)).1) (fun i => (le_min_iff.mp (lower i)).2) t
  simpa only [unit, div_one] using bound

variable {X J : Type*} [TopologicalSpace X] {f g : C(X, E)}

/-- The two globally continuous raw fields use the same cells and the
same coordinates within each cell. A point on a shared boundary need
only supply one such representation. -/
def Covered (f g : C(X, E)) (fine folded : J → Fin n → E) : Prop :=
  ∀ x, ∃ j p, Barycentric p ∧ f x = bary p (fine j) ∧ g x = bary p (folded j)

def Clear (f g : C(X, E)) : Prop := ∀ (t : I) (x : X), blend t (f x) (g x) ≠ 0

/-- The pole can change from cell to cell. Only the raw endpoint maps
enter the interpolation, so no choice of pole must vary continuously. -/
theorem mesh_nonzero {fine folded : J → Fin n → E} (cover : Covered f g fine folded)
    (shared : ∀ j, ∃ w : E, ∀ i, 0 < ⟪w, fine j i⟫ ∧ 0 < ⟪w, folded j i⟫) :
    Clear f g := by
  intro t x
  obtain ⟨j, p, weights, hx, hy⟩ := cover x
  obtain ⟨w, side⟩ := shared j
  rw [hx, hy]
  exact cell_nonzero weights (fun i => (side i).1) (fun i => (side i).2) t

theorem tetra_nonzero {fine folded : J → Fin 4 → E} (cover : Covered f g fine folded)
    (passed : ∀ j, 0 < margin (fine j) (folded j)) : Clear f g := by
  exact mesh_nonzero cover fun j => ⟨pole (fine j) (folded j), (eight_corners _ _).mp (passed j)⟩

theorem endpoint_nonzero (safe : Clear f g) : (∀ x, f x ≠ 0) ∧ (∀ x, g x ≠ 0) := by
  constructor
  · intro x
    simpa [blend] using safe 0 x
  · intro x
    simpa [blend] using safe 1 x

abbrev UnitSphere (E : Type*) [NormedAddCommGroup E] := ↥(Metric.sphere (0 : E) 1)

/-- Radial projection of a nowhere-zero continuous field. -/
def normalizedField (f : C(X, E)) (nz : ∀ x, f x ≠ 0) : C(X, UnitSphere E) where
  toFun x := ⟨NormedSpace.normalize (f x), by
    rw [Metric.mem_sphere, dist_zero_right]
    exact NormedSpace.norm_normalize (nz x)⟩
  continuous_toFun := by
    apply Continuous.subtype_mk
    exact (f.continuous.norm.inv₀ (fun x => norm_ne_zero_iff.mpr (nz x))).smul f.continuous

def rawPath (f g : C(X, E)) : C(I × X, E) where
  toFun p := blend p.1 (f p.2) (g p.2)
  continuous_toFun := by unfold blend; fun_prop

/-- An actual continuous homotopy into the unit sphere. It interpolates
the raw vectors and then projects radially at every time, including both
endpoints. For four real components the target is S³. -/
theorem sphere_homotopy (safe : Clear f g) :
    ∃ H : ContinuousMap.Homotopy
      (normalizedField f (endpoint_nonzero safe).1)
      (normalizedField g (endpoint_nonzero safe).2),
      ∀ (t : I) (x : X), (H (t, x)).val = NormedSpace.normalize (blend t (f x) (g x)) := by
  let path := normalizedField (rawPath f g) (fun p => safe p.1 p.2)
  have first (x : X) : path (0, x) = normalizedField f (endpoint_nonzero safe).1 x := by
    apply Subtype.ext
    change NormedSpace.normalize (blend 0 (f x) (g x)) = NormedSpace.normalize (f x)
    simp [blend]
  have last (x : X) : path (1, x) = normalizedField g (endpoint_nonzero safe).2 x := by
    apply Subtype.ext
    change NormedSpace.normalize (blend 1 (f x) (g x)) = NormedSpace.normalize (g x)
    simp [blend]
  exact ⟨⟨path, first, last⟩, fun _ _ => rfl⟩

/-- End-to-end result from the eight-corner test on every tetrahedron. -/
theorem tetra_homotopy {fine folded : J → Fin 4 → E} (cover : Covered f g fine folded)
    (passed : ∀ j, 0 < margin (fine j) (folded j)) :
    let endpoints := endpoint_nonzero (tetra_nonzero cover passed)
    ContinuousMap.Homotopic (normalizedField f endpoints.1) (normalizedField g endpoints.2) := by
  obtain ⟨H, _⟩ := sphere_homotopy (tetra_nonzero cover passed)
  exact ⟨H⟩

/-- Any homotopy-invariant observable agrees at the endpoints. Its
invariance is an explicit input, including for an integer winding number. -/
theorem fold_invariant {Y : Type*} (read : C(X, UnitSphere E) → Y)
    (invariant : ∀ u v, ContinuousMap.Homotopic u v → read u = read v)
    (safe : Clear f g) :
    read (normalizedField f (endpoint_nonzero safe).1) =
      read (normalizedField g (endpoint_nonzero safe).2) := by
  obtain ⟨H, _⟩ := sphere_homotopy safe
  exact invariant _ _ ⟨H⟩

omit [InnerProductSpace ℝ E] in
/-- An invariant is constant at every intermediate field as well. -/
theorem invariant_along {Y : Type*} (read : C(X, UnitSphere E) → Y)
    (invariant : ∀ u v, ContinuousMap.Homotopic u v → read u = read v)
    {u v : C(X, UnitSphere E)} (H : ContinuousMap.Homotopy u v) (t : I) :
    read u = read (H.curry t) := by
  let part : ContinuousMap.Homotopy u (H.curry t) :=
    { toFun := fun p => H (p.1 * t, p.2)
      continuous_toFun := H.continuous.comp (show Continuous (fun p : I × X =>
        (p.1 * t, p.2)) by fun_prop)
      map_zero_left := by intro x; simp
      map_one_left := by intro x; simp }
  exact invariant _ _ ⟨part⟩

/-- A fold can change all four directions. Replacing a constant unit
field with a perpendicular unit field passes the eight-corner test. -/
theorem perpendicular_pass {u v : E} (hu : ‖u‖ = 1) (hv : ‖v‖ = 1)
    (orth : ⟪u, v⟫ = 0) : 0 < margin (fun _ => u) (fun _ => v) := by
  let z := poleSum (fun _ => u) (fun _ => v)
  have total : z = (4 : ℝ) • (u + v) := by
    simp only [z, poleSum, Fin.sum_univ_four]
    module
  have left : ⟪z, u⟫ = 4 := by
    rw [total, real_inner_smul_left, inner_add_left, real_inner_self_eq_norm_sq,
      hu, real_inner_comm u v, orth]
    norm_num
  have right : ⟪z, v⟫ = 4 := by
    rw [total, real_inner_smul_left, inner_add_left, orth, real_inner_self_eq_norm_sq, hv]
    norm_num
  have nz : z ≠ 0 := by intro zero; rw [zero, inner_zero_left] at left; norm_num at left
  apply (eight_corners _ _).mpr
  intro i
  change 0 < ⟪‖z‖⁻¹ • z, u⟫ ∧ 0 < ⟪‖z‖⁻¹ • z, v⟫
  rw [real_inner_smul_left, real_inner_smul_left, left, right]
  have pos := inv_pos.mpr (norm_pos_iff.mpr nz)
  constructor <;> exact mul_pos pos (by norm_num)

abbrev Four := EuclideanSpace ℝ (Fin 4)

/-- Even homotopic S³ fields can have a singular straight interpolation.
The constant north and south maps are connected via an equatorial point,
but their direct midpoint is the zero vector everywhere. -/
theorem antipodal_example (X : Type*) [TopologicalSpace X] [Nonempty X] :
    ∃ F G : C(X, UnitSphere Four), F ≠ G ∧ ContinuousMap.Homotopic F G ∧
      ∀ x, blend (⟨1 / 2, by constructor <;> norm_num⟩ : I) (F x).val (G x).val = 0 := by
  let north : Four := EuclideanSpace.single 0 1
  let east : Four := EuclideanSpace.single 1 1
  have hn : ‖north‖ = 1 := by simp [north]
  have he : ‖east‖ = 1 := by simp [east]
  have hs : ‖-north‖ = 1 := by rw [norm_neg, hn]
  have orth : ⟪north, east⟫ = 0 := by
    simp [north, east, EuclideanSpace.inner_single_left]
  let raw := fun u : Four => ContinuousMap.const X u
  have leg (u v : Four) (hu : ‖u‖ = 1) (hv : ‖v‖ = 1) (h : ⟪u, v⟫ = 0) :
      Clear (raw u) (raw v) := by
    intro t x
    have both := (eight_corners _ _).mp (perpendicular_pass hu hv h) 0
    exact blend_nonzero both.1 both.2 t
  have first := leg north east hn he orth
  have last := leg east (-north) he hs (by rw [inner_neg_right, real_inner_comm north east,
    orth, neg_zero])
  obtain ⟨H, _⟩ := sphere_homotopy first
  obtain ⟨K, _⟩ := sphere_homotopy last
  let F := normalizedField (raw north) (endpoint_nonzero first).1
  let G := normalizedField (raw (-north)) (endpoint_nonzero last).2
  have start (x : X) : (F x).val = north := NormedSpace.normalize_eq_self_of_norm_eq_one hn
  have stop (x : X) : (G x).val = -north := NormedSpace.normalize_eq_self_of_norm_eq_one hs
  refine ⟨F, G, ?_, ⟨H.trans K⟩, ?_⟩
  · intro same
    obtain ⟨x⟩ := ‹Nonempty X›
    have opposite : north = -north := (start x).symm.trans (by rw [same, stop x])
    have absurd : ⟪north, north⟫ = ⟪north, -north⟫ := congrArg (inner ℝ north) opposite
    rw [inner_neg_right, real_inner_self_eq_norm_sq, hn] at absurd
    norm_num at absurd
  · intro x
    rw [start, stop]
    change (1 - (1 / 2 : ℝ)) • north + (1 / 2 : ℝ) • (-north) = 0
    module

/-! ## The independent circle test on an oriented plaquette

The S³ homotopy does not supply a continuous choice of principal phase
differences for a circle field. The next tests refer to U(1) separately.
-/

open Real

/-- The principal increment on the edge from i to i+1, cyclically. -/
def edge (a : Fin 4 → Angle) (i : Fin 4) : ℝ := (a (i + 1) - a i).toReal

def circulation (a : Fin 4 → Angle) : ℝ := ∑ i, edge a i

/-- The four increments telescope modulo 2π, so the circulation is
an integer multiple of 2π even before imposing an edge clearance. -/
theorem plaquette_integer (a : Fin 4 → Angle) :
    ∃ k : ℤ, circulation a = (k : ℝ) * (2 * π) := by
  have zero : (circulation a : Angle) = 0 := by
    simp only [circulation, edge, Fin.sum_univ_four, Angle.coe_add, Angle.coe_toReal]
    change a 1 - a 0 + (a 2 - a 1) + (a 3 - a 2) + (a 0 - a 3) = 0
    abel
  obtain ⟨k, hk⟩ := Angle.coe_eq_zero_iff.mp zero
  exact ⟨k, by simpa only [zsmul_eq_mul] using hk.symm⟩

/-- Continuous increments cannot change an integer winding number.
The intermediate value theorem would force a half-integer somewhere. -/
theorem plaquette_constant {τ : ℝ} (period : 0 < τ) (d : Fin 4 → I → ℝ)
    (cont : ∀ i, Continuous (d i)) (k : I → ℤ)
    (quantized : ∀ t, (∑ i, d i t) = (k t : ℝ) * τ) (s t : I) :
    k s = k t := by
  have continuous : Continuous (fun r => (k r : ℝ)) := by
    have eq : (fun r => (k r : ℝ)) = fun r => (∑ i, d i r) / τ := by
      funext r
      rw [quantized, mul_div_cancel_right₀ _ period.ne']
    rw [eq]
    exact (continuous_finsetSum _ (fun i _ => cont i)).div_const _
  have impossible (x y : I) (lt : k x < k y) : False := by
    have step : (k x : ℝ) + 1 ≤ k y := by exact_mod_cast (show k x + 1 ≤ k y by omega)
    obtain ⟨z, hz⟩ := intermediate_value_univ x y continuous
      (show (k x : ℝ) + 1 / 2 ∈ Set.Icc (k x : ℝ) (k y : ℝ) by constructor <;> linarith)
    have lower : k x < k z := by exact_mod_cast (show (k x : ℝ) < k z by linarith)
    have upper : k z < k x + 1 := by exact_mod_cast (show (k z : ℝ) < k x + 1 by linarith)
    omega
  exact le_antisymm (le_of_not_gt (impossible t s)) (le_of_not_gt (impossible s t))

/-- Each vertex follows its chosen real turn. A shortest turn is allowed
but the proof only needs the edge bounds. -/
def turn (a : Fin 4 → Angle) (β : Fin 4 → ℝ) (t : I) : Fin 4 → Angle :=
  fun i => a i + ↑((t : ℝ) * β i)

/-- If the initial and proposed unwrapped final increments are strictly
inside (-π,π), every interpolated edge keeps that same principal branch.
The vertex turns cancel around the loop, preserving the full circulation. -/
theorem plaquette_guard (a : Fin 4 → Angle) (β : Fin 4 → ℝ)
    (fine : ∀ i, |edge a i| < π)
    (guard : ∀ i, |edge a i + β (i + 1) - β i| < π) (t : I) :
    (∀ i, edge (turn a β t) i = edge a i + (t : ℝ) * (β (i + 1) - β i) ∧
      |edge (turn a β t) i| < π) ∧ circulation (turn a β t) = circulation a := by
  have exactEdge (i : Fin 4) :
      edge (turn a β t) i = edge a i + (t : ℝ) * (β (i + 1) - β i) ∧
      |edge (turn a β t) i| < π := by
    have interior : |edge a i + (t : ℝ) * (β (i + 1) - β i)| < π := by
      have inside : Convex ℝ (Set.Ioo (-π) π) := convex_Ioo _ _
      have h := inside (abs_lt.mp (fine i)) (abs_lt.mp (guard i))
        (sub_nonneg.mpr t.property.2) t.property.1 (sub_add_cancel 1 (t : ℝ))
      apply abs_lt.mpr
      rw [show edge a i + (t : ℝ) * (β (i + 1) - β i) =
        (1 - (t : ℝ)) • edge a i + (t : ℝ) • (edge a i + β (i + 1) - β i) by
          simp only [smul_eq_mul]; ring]
      exact h
    have lifted : turn a β t (i + 1) - turn a β t i =
        ((edge a i + (t : ℝ) * (β (i + 1) - β i) : ℝ) : Angle) := by
      rw [mul_sub, Angle.coe_add, Angle.coe_sub, edge, Angle.coe_toReal]
      unfold turn
      abel
    have eq : edge (turn a β t) i = edge a i + (t : ℝ) * (β (i + 1) - β i) := by
      rw [edge, lifted]
      exact Angle.toReal_coe_eq_self_iff.mpr ⟨(abs_lt.mp interior).1, (abs_lt.mp interior).2.le⟩
    exact ⟨eq, eq.symm ▸ interior⟩
  refine ⟨exactEdge, ?_⟩
  unfold circulation
  simp_rw [fun i => (exactEdge i).1]
  rw [Finset.sum_add_distrib, ← Finset.mul_sum]
  have telescopes : ∑ i : Fin 4, (β (i + 1) - β i) = 0 := by
    rw [Fin.sum_univ_four]
    change β 1 - β 0 + (β 2 - β 1) + (β 3 - β 2) + (β 0 - β 3) = 0
    ring
  rw [telescopes, mul_zero, add_zero]

/-- With the principal turn from a to b at each vertex, the guard
certifies one common integer for both endpoints and the whole path. -/
theorem plaquette_winding (a b : Fin 4 → Angle) (fine : ∀ i, |edge a i| < π)
    (guard : ∀ i, |edge a i + (b (i + 1) - a (i + 1)).toReal - (b i - a i).toReal| < π) :
    ∃ k : ℤ, circulation a = (k : ℝ) * (2 * π) ∧
      circulation b = (k : ℝ) * (2 * π) ∧
      ∀ t : I, circulation (turn a (fun i => (b i - a i).toReal) t) = (k : ℝ) * (2 * π) := by
  let β := fun i => (b i - a i).toReal
  obtain ⟨k, hk⟩ := plaquette_integer a
  have along (t : I) : circulation (turn a β t) = (k : ℝ) * (2 * π) :=
    (plaquette_guard a β fine guard t).2.trans hk
  have finish : turn a β 1 = b := by
    funext i
    simp [turn, β, Angle.coe_toReal]
  exact ⟨k, hk, finish ▸ along 1, along⟩

end
end Genesis.Homotopy

#print axioms Genesis.Homotopy.interpolate_corners
#print axioms Genesis.Homotopy.barycentric_margin
#print axioms Genesis.Homotopy.barycentric_positive
#print axioms Genesis.Homotopy.blend_margin
#print axioms Genesis.Homotopy.blend_nonzero
#print axioms Genesis.Homotopy.cell_nonzero
#print axioms Genesis.Homotopy.cell_clearance
#print axioms Genesis.Homotopy.eight_corners
#print axioms Genesis.Homotopy.tetra_margin
#print axioms Genesis.Homotopy.mesh_nonzero
#print axioms Genesis.Homotopy.tetra_nonzero
#print axioms Genesis.Homotopy.endpoint_nonzero
#print axioms Genesis.Homotopy.sphere_homotopy
#print axioms Genesis.Homotopy.tetra_homotopy
#print axioms Genesis.Homotopy.fold_invariant
#print axioms Genesis.Homotopy.invariant_along
#print axioms Genesis.Homotopy.perpendicular_pass
#print axioms Genesis.Homotopy.antipodal_example
#print axioms Genesis.Homotopy.plaquette_integer
#print axioms Genesis.Homotopy.plaquette_constant
#print axioms Genesis.Homotopy.plaquette_guard
#print axioms Genesis.Homotopy.plaquette_winding

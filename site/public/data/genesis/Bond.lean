/-
Copyright (c) 2026 Project 89 and contributors. Apache-2.0.
Genesis • the even H₂ block, its circle of states and a living relaxation.
Check with the Mathlib revision used by Genesis.lean.

All equalities concern real arithmetic. The ground state is the minimum
within this two-orbital even sector. No integral evaluation, spectral
ordering across sectors or accuracy of a molecular basis is assumed here.
-/
import Mathlib

namespace Genesis.Bond

noncomputable section

/-- Two labelled electron coordinates, each in the same left/right
atomic basis. Each atomic orbital has norm one and their overlap is s. -/
structure Config where
  ll : ℝ
  lr : ℝ
  rl : ℝ
  rr : ℝ

/-- The product overlap has entries Sᵢₖ Sⱼₗ with S = [[1,s],[s,1]]. -/
def overlap (s : ℝ) (p q : Config) : ℝ :=
  p.ll * (q.ll + s*q.lr + s*q.rl + s^2*q.rr) +
  p.lr * (s*q.ll + q.lr + s^2*q.rl + s*q.rr) +
  p.rl * (s*q.ll + s^2*q.lr + q.rl + s*q.rr) +
  p.rr * (s^2*q.ll + s*q.lr + s*q.rl + q.rr)

/-- x g² + y u², where g = (L + R)/√(2(1+s)) and u = (L − R)/√(2(1−s)).
Each denominator enters twice in its two-electron product. -/
def pair (s x y : ℝ) : Config :=
  let p := x / (2 * (1 + s))
  let q := y / (2 * (1 - s))
  ⟨p + q, p - q, p - q, p + q⟩

def exchange (w : Config) : Config := ⟨w.rr, w.rl, w.lr, w.ll⟩

/-- The product metric becomes the ordinary dot product in the g²,u² frame. -/
theorem orthonormal_products {s : ℝ} (hs : |s| < 1) (x y z w : ℝ) :
    overlap s (pair s x y) (pair s z w) = x * z + y * w := by
  have hp : 0 < 1 + s := by linarith [(abs_lt.mp hs).1]
  have hm : 0 < 1 - s := by linarith [(abs_lt.mp hs).2]
  dsimp [overlap, pair]
  field_simp
  ring

/-- Simultaneous exchange of the two atomic centres fixes exactly the
span of the two even products. -/
theorem even_span {s : ℝ} (hs : |s| < 1) (w : Config) :
    exchange w = w ↔ ∃ x y, w = pair s x y := by
  constructor
  · rcases w with ⟨p, q, r, t⟩
    intro same
    have ht : t = p := congrArg Config.ll same
    have hr : r = q := congrArg Config.lr same
    subst t
    subst r
    have hp : 0 < 1 + s := by linarith [(abs_lt.mp hs).1]
    have hm : 0 < 1 - s := by linarith [(abs_lt.mp hs).2]
    refine ⟨(p + q) * (1 + s), (p - q) * (1 - s), ?_⟩
    dsimp [pair]
    congr 1 <;> field_simp <;> ring
  · rintro ⟨x, y, rfl⟩
    rfl

/-- A Hamiltonian that respects centre exchange cannot take an even
input outside this block. -/
theorem block_invariant {s : ℝ} (hs : |s| < 1) (H : Config → Config)
    (commutes : ∀ w, exchange (H w) = H (exchange w)) (x y : ℝ) :
    ∃ z w, H (pair s x y) = pair s z w := by
  apply (even_span hs _).mp
  rw [commutes]
  rfl

def quadratic (m a b x y : ℝ) : ℝ :=
  x * ((m + a) * x + b * y) + y * (b * x + (m - a) * y)

def energy (m a b u v : ℝ) : ℝ := m + a * u + b * v

/-- The real normalized coefficient vector at θ gives a circle point at
2θ. Opposite coefficient vectors encode the same energy and circle point. -/
theorem double_angle (m a b θ : ℝ) :
    Real.cos θ ^ 2 + Real.sin θ ^ 2 = 1 ∧
    quadratic m a b (Real.cos θ) (Real.sin θ) =
      energy m a b (Real.cos (2 * θ)) (Real.sin (2 * θ)) := by
  refine ⟨Real.cos_sq_add_sin_sq θ, ?_⟩
  unfold quadratic energy
  rw [Real.cos_two_mul', Real.sin_two_mul]
  linear_combination m * Real.cos_sq_add_sin_sq θ

/-- The target points opposite the traceless Hamiltonian coefficients.
A positive radius excludes the degenerate scalar block. -/
structure Target (a b A tx ty : ℝ) : Prop where
  positive : 0 < A
  unit : tx ^ 2 + ty ^ 2 = 1
  first : a = -A * tx
  second : b = -A * ty

variable {a b A tx ty : ℝ}

theorem normalized_target (a b : ℝ) (gap : 0 < a ^ 2 + b ^ 2) :
    let r := Real.sqrt (a ^ 2 + b ^ 2)
    Target a b r (-a / r) (-b / r) := by
  intro r
  have pos : 0 < r := Real.sqrt_pos.mpr gap
  have sq : r ^ 2 = a ^ 2 + b ^ 2 := Real.sq_sqrt gap.le
  refine ⟨pos, ?_, ?_, ?_⟩
  · field_simp
    linarith
  · field_simp
  · field_simp

def chordSq (u v tx ty : ℝ) : ℝ := (u - tx) ^ 2 + (v - ty) ^ 2

/-- The signal supplied to the living link is the squared overlap of
the two real normalized states. It is independent of their overall signs. -/
theorem ray_fidelity (θ ψ : ℝ) :
    (Real.cos θ * Real.cos ψ + Real.sin θ * Real.sin ψ) ^ 2 =
      1 - chordSq (Real.cos (2 * θ)) (Real.sin (2 * θ))
        (Real.cos (2 * ψ)) (Real.sin (2 * ψ)) / 4 := by
  have dist : chordSq (Real.cos (2 * θ)) (Real.sin (2 * θ))
      (Real.cos (2 * ψ)) (Real.sin (2 * ψ)) = 2 * (1 - Real.cos (2 * (θ - ψ))) := by
    unfold chordSq
    rw [mul_sub (2 : ℝ) θ ψ, Real.cos_sub]
    linear_combination Real.cos_sq_add_sin_sq (2 * θ) + Real.cos_sq_add_sin_sq (2 * ψ)
  rw [← Real.cos_sub, dist, Real.cos_two_mul]
  ring

/-- Exact energy excess equals half the radius times squared chord length. -/
theorem energy_excess (m : ℝ) (target : Target a b A tx ty)
    {u v : ℝ} (unit : u ^ 2 + v ^ 2 = 1) :
    energy m a b u v - (m - A) = A / 2 * chordSq u v tx ty := by
  unfold energy chordSq
  rw [target.first, target.second]
  linear_combination -A / 2 * unit - A / 2 * target.unit

/-- The minimum is unique on the circle, which already identifies the
two overall signs of a real wavefunction. -/
theorem ground_state (m : ℝ) (target : Target a b A tx ty)
    {u v : ℝ} (unit : u ^ 2 + v ^ 2 = 1) :
    m - A ≤ energy m a b u v ∧
    (energy m a b u v = m - A ↔ u = tx ∧ v = ty) := by
  have excess := energy_excess m target unit
  have scale : 0 < A / 2 := half_pos target.positive
  have nonneg : 0 ≤ chordSq u v tx ty := by unfold chordSq; positivity
  refine ⟨sub_nonneg.mp (excess.symm ▸ mul_nonneg scale.le nonneg), ?_⟩
  rw [← sub_eq_zero, excess, mul_eq_zero, or_iff_right scale.ne']
  unfold chordSq
  rw [add_eq_zero_iff_of_nonneg (sq_nonneg _) (sq_nonneg _)]
  simp [sub_eq_zero]

/-- The target is attained by a real coefficient pair. It is an eigenvector
at the lower eigenvalue, hence stationary under normalized variations. -/
theorem stationary_ground (m : ℝ) (target : Target a b A tx ty) :
    ∃ θ : ℝ, Real.cos (2 * θ) = tx ∧ Real.sin (2 * θ) = ty ∧
      quadratic m a b (Real.cos θ) (Real.sin θ) = m - A ∧
      (m + a) * Real.cos θ + b * Real.sin θ = (m - A) * Real.cos θ ∧
      b * Real.cos θ + (m - a) * Real.sin θ = (m - A) * Real.sin θ := by
  let z : ℂ := ⟨tx, ty⟩
  have norm : ‖z‖ = 1 := by
    rw [Complex.norm_def, Complex.normSq_apply]
    change Real.sqrt (tx * tx + ty * ty) = 1
    rw [← sq, ← sq, target.unit, Real.sqrt_one]
  have nz : z ≠ 0 := norm_ne_zero_iff.mp (by rw [norm]; exact one_ne_zero)
  let θ := z.arg / 2
  have twice : 2 * θ = z.arg := by unfold θ; ring
  have ct : Real.cos (2 * θ) = tx := by rw [twice, Complex.cos_arg nz, norm, div_one]
  have st : Real.sin (2 * θ) = ty := by rw [twice, Complex.sin_arg, norm, div_one]
  refine ⟨θ, ct, st, ?_, ?_⟩
  · rw [(double_angle m a b θ).2, ct, st]
    exact (ground_state m target target.unit).2.mpr ⟨rfl, rfl⟩
  · rw [target.first, target.second, ← ct, ← st, Real.cos_two_mul', Real.sin_two_mul]
    constructor
    · linear_combination -A * Real.cos θ * Real.cos_sq_add_sin_sq θ
    · linear_combination -A * Real.sin θ * Real.cos_sq_add_sin_sq θ

/-- The partial force holds the circle point fixed. For a moving trial
state this need not be the negative derivative along its entire path. -/
def force (dm da db u v : ℝ) : ℝ := -dm - da * u - db * v

/-- Differentiate the lower eigenvalue directly. At positive splitting
the partial force at the target gives the exact ground force, even when
the target moves. Any common scalar potential belongs in m. -/
theorem ground_derivative {m a b : ℝ → ℝ} {r dm da db : ℝ}
    (hm : HasDerivAt m dm r) (ha : HasDerivAt a da r) (hb : HasDerivAt b db r)
    (target : Target (a r) (b r) A tx ty) :
    HasDerivAt (fun t => m t - Real.sqrt (a t ^ 2 + b t ^ 2)) (-force dm da db tx ty) r := by
  have gap : a r ^ 2 + b r ^ 2 = A ^ 2 := by
    rw [target.first, target.second]
    linear_combination A ^ 2 * target.unit
  have nz : a r ^ 2 + b r ^ 2 ≠ 0 := by rw [gap]; exact pow_ne_zero _ target.positive.ne'
  have sum : HasDerivAt (fun t => a t ^ 2 + b t ^ 2) (2 * a r * da + 2 * b r * db) r := by
    simpa using! (ha.pow 2).add (hb.pow 2)
  have slope := hm.sub (sum.sqrt nz)
  rw [gap, Real.sqrt_sq target.positive.le, target.first, target.second] at slope
  convert slope using 1
  unfold force
  field_simp [target.positive.ne']
  ring

/-- The squared force error is bounded by the squared coefficient slope
times squared chord distance. The discarded term is a square. -/
theorem force_error (dm da db u v tx ty : ℝ) :
    (force dm da db u v - force dm da db tx ty) ^ 2 ≤
      (da ^ 2 + db ^ 2) * chordSq u v tx ty := by
  unfold force chordSq
  nlinarith only [sq_nonneg (da * (v - ty) - db * (u - tx))]

/-- The trial force can answer a threshold query when its strict margin
dominates the error bound. A threshold of zero certifies the force sign. -/
theorem force_margin {dm da db u v tx ty threshold : ℝ}
    (room : (da ^ 2 + db ^ 2) * chordSq u v tx ty <
      (force dm da db u v - threshold) ^ 2) :
    (threshold < force dm da db u v ↔ threshold < force dm da db tx ty) ∧
    (force dm da db u v < threshold ↔ force dm da db tx ty < threshold) := by
  have small := abs_lt.mp (sq_lt_sq.mp ((force_error dm da db u v tx ty).trans_lt room))
  rcases le_total threshold (force dm da db u v) with h | h
  · rw [abs_of_nonneg (sub_nonneg.mpr h)] at small
    constructor <;> constructor <;> intro <;> linarith
  · rw [abs_of_nonpos (sub_nonpos.mpr h)] at small
    constructor <;> constructor <;> intro <;> linarith

/-- The angular deficit 1 − cos(α − φ) in the signed coordinate
x = tan((α − φ)/2). At fixed geometry the energy excess is A times this. -/
def deficit (x : ℝ) : ℝ := 2 * x ^ 2 / (1 + x ^ 2)

theorem half_angle (α φ : ℝ) (chart : Real.cos (α - φ) ≠ -1) :
    chordSq (Real.cos α) (Real.sin α) (Real.cos φ) (Real.sin φ) / 2 =
      deficit (Real.tan ((α - φ) / 2)) := by
  calc
    _ = 1 - Real.cos (α - φ) := by
      unfold chordSq
      rw [Real.cos_sub]
      linear_combination (Real.cos_sq_add_sin_sq α + Real.cos_sq_add_sin_sq φ) / 2
    _ = _ := by
      rw [Real.cos_eq_two_mul_tan_half_div_one_sub_tan_half_sq _ chart]
      unfold deficit
      field_simp
      ring

/-- At the antipode the angular velocity vanishes but the deficit is two.
No finite half-angle coordinate represents this state. -/
theorem antipode_guard (K x : ℝ) :
    -K * Real.sin Real.pi = 0 ∧ deficit x < 1 - Real.cos Real.pi := by
  rw [Real.sin_pi, Real.cos_pi, mul_zero]
  refine ⟨rfl, ?_⟩
  unfold deficit
  rw [div_lt_iff₀ (by positivity)]
  linarith

/-- Near the antipode the clock uses a cotangent coordinate z to avoid
division by a small 1+C. For old cosine C, old sine S and positive gain
q, it decodes to the same new cosine and sine as the tangent coordinate x. -/
theorem reciprocal_chart {C S q : ℝ} (unit : C ^ 2 + S ^ 2 = 1)
    (left : C < 0) (hs : S ≠ 0) (gain : 0 < q) :
    let x := S * q / (1 + C)
    let z := S / ((1 - C) * q)
    (-(1 - z ^ 2)) / (1 + z ^ 2) = (1 - x ^ 2) / (1 + x ^ 2) ∧
      2 * z / (1 + z ^ 2) = 2 * x / (1 + x ^ 2) := by
  intro x z
  have plus : 0 < 1 + C := by nlinarith [sq_pos_of_ne_zero hs]
  have minus : 0 < 1 - C := by linarith
  have product : z * x = 1 := by
    dsimp [z, x]
    field_simp
    nlinarith
  have hx : x ≠ 0 := by intro h; rw [h, mul_zero] at product; exact zero_ne_one product
  have reciprocal : z = 1 / x := (eq_div_iff hx).mpr product
  rw [reciprocal]
  constructor <;> field_simp <;> ring

/-- Reconstruct the angle on a single piece with fixed target φ and
current gain K. The exact curve solves dα/dτ = −K sin(α − φ). -/
theorem relaxation_flow (φ K x t : ℝ) :
    let angle := fun τ : ℝ => φ + 2 * Real.arctan (Real.exp (-K * τ) * x)
    HasDerivAt angle (-K * Real.sin (angle t - φ)) t := by
  intro angle
  have hx := (((hasDerivAt_id' t).const_mul (-K)).exp).mul_const x
  have curve := (hx.arctan.const_mul 2).const_add φ
  convert curve using 1
  unfold angle
  rw [add_sub_cancel_left, Real.sin_eq_two_mul_tan_half_div_one_add_tan_half_sq,
    mul_div_cancel_left₀ _ (by norm_num : (2 : ℝ) ≠ 0), Real.tan_arctan]
  ring

/-- One positive piece strictly lowers the deficit unless already at
the target. No constant gain across successive pieces is required. -/
theorem relaxation_step {K dt : ℝ} (positive : 0 < K) (duration : 0 < dt) (x : ℝ) :
    deficit (Real.exp (-K * dt) * x) ≤ deficit x ∧
    (deficit (Real.exp (-K * dt) * x) < deficit x ↔ x ≠ 0) := by
  by_cases hx : x = 0
  · simp [hx]
  have gain : Real.exp (-K * dt) < 1 :=
    Real.exp_lt_one_iff.mpr (mul_neg_of_neg_of_pos (neg_neg_of_pos positive) duration)
  have contract : (Real.exp (-K * dt) * x) ^ 2 < x ^ 2 := by
    rw [mul_pow]
    exact mul_lt_of_lt_one_left (sq_pos_of_ne_zero hx)
      (by nlinarith [Real.exp_pos (-K * dt)])
  have strict : deficit (Real.exp (-K * dt) * x) < deficit x := by
    unfold deficit
    rw [div_lt_div_iff₀ (by positivity) (by positivity)]
    linarith only [contract]
  exact ⟨strict.le, iff_of_true strict hx⟩

/-- The gain may adapt between pieces, including in response to the
state. At fixed geometry it enters the exact solution through the sum
of the actual gains times their durations. A new target needs a new chart. -/
theorem living_history (K dt x : ℕ → ℝ) (n : ℕ)
    (step : ∀ j < n, x (j + 1) = Real.exp (-K j * dt j) * x j) :
    x n = Real.exp (-(∑ j ∈ Finset.range n, K j * dt j)) * x 0 := by
  induction n with
  | zero => simp
  | succ n ih =>
    rw [step n (Nat.lt_succ_self _), ih (fun j hj => step j (Nat.lt_succ_of_lt hj)),
      Finset.sum_range_succ, neg_add, Real.exp_add, neg_mul]
    ring

end
end Genesis.Bond

#print axioms Genesis.Bond.orthonormal_products
#print axioms Genesis.Bond.even_span
#print axioms Genesis.Bond.block_invariant
#print axioms Genesis.Bond.double_angle
#print axioms Genesis.Bond.normalized_target
#print axioms Genesis.Bond.ray_fidelity
#print axioms Genesis.Bond.energy_excess
#print axioms Genesis.Bond.ground_state
#print axioms Genesis.Bond.stationary_ground
#print axioms Genesis.Bond.ground_derivative
#print axioms Genesis.Bond.force_error
#print axioms Genesis.Bond.force_margin
#print axioms Genesis.Bond.half_angle
#print axioms Genesis.Bond.antipode_guard
#print axioms Genesis.Bond.reciprocal_chart
#print axioms Genesis.Bond.relaxation_flow
#print axioms Genesis.Bond.relaxation_step
#print axioms Genesis.Bond.living_history

/-
Copyright (c) 2026 Project 89 and contributors. Apache-2.0.
Genesis • forces in a moving, nonorthogonal electronic basis.
Check with the Mathlib revision used by Genesis.lean.

One real parameter varies one nuclear coordinate, or one squared separation.
The local branch is a hypothesis. These results do not select a root, give
a gap criterion, or certify the integral evaluation or numerical eigensolver.
-/
import Mathlib

namespace Genesis.Molecule

open Filter Topology
noncomputable section

variable {n : ℕ}

abbrev Vector (n : ℕ) := Fin n → ℝ
abbrev Mat (n : ℕ) := Fin n → Fin n → ℝ

/-- Finite bilinear form uᵀ M v in the real determinant basis. -/
def form (u : Vector n) (M : Mat n) (v : Vector n) : ℝ :=
  ∑ i, u i * (∑ j, M i j * v j)

def Eigen (H G : Mat n) (E : ℝ) (c : Vector n) : Prop :=
  ∀ i, (∑ j, H i j * c j) = E * (∑ j, G i j * c j)

theorem project_eigen {H G : Mat n} {E : ℝ} {c : Vector n} (eq : Eigen H G E c)
    (u : Vector n) : form u H c = E * form u G c := by
  unfold form
  rw [Finset.mul_sum]
  exact Finset.sum_congr rfl fun i _ => by rw [eq i, mul_left_comm]

/-- Symmetry turns a right eigenvector into the left vector needed to
cancel the coefficient derivative. -/
theorem form_swap (M : Mat n) (symm : ∀ i j, M i j = M j i) (u v : Vector n) :
    form u M v = form v M u := by
  unfold form
  simp_rw [Finset.mul_sum]
  rw [Finset.sum_comm]
  refine Finset.sum_congr rfl fun i _ => Finset.sum_congr rfl fun j _ => ?_
  rw [symm j i]
  ring

/-- Differentiate a matrix element against a fixed left vector.
Both the matrix and the vector on the right can change. -/
theorem form_derivative {x : ℝ} {M : ℝ → Mat n} {v : ℝ → Vector n}
    {dM : Mat n} {dv : Vector n} (u : Vector n)
    (matrix : ∀ i j, HasDerivAt (fun t => M t i j) (dM i j) x)
    (vector : ∀ j, HasDerivAt (fun t => v t j) (dv j) x) :
    HasDerivAt (fun t => form u (M t) (v t)) (form u dM (v x) + form u (M x) dv) x := by
  unfold form
  rw [← Finset.sum_add_distrib]
  refine HasDerivAt.fun_sum fun i _ => ?_
  rw [← mul_add, ← Finset.sum_add_distrib]
  exact HasDerivAt.const_mul (u i)
    (HasDerivAt.fun_sum fun j _ => (matrix i j).mul (vector j))

variable {x : ℝ} {H G : ℝ → Mat n} {E : ℝ → ℝ} {c : ℝ → Vector n}
  {dH dG : Mat n} {dc : Vector n}

/-- The eigenpair equation holds in a neighbourhood. Normalization and
symmetry are needed only at x. No energy derivative is assumed. -/
structure Branch (x : ℝ) (H G : ℝ → Mat n) (E : ℝ → ℝ) (c : ℝ → Vector n)
    (dH dG : Mat n) (dc : Vector n) : Prop where
  nearby : ∀ᶠ t in 𝓝 x, Eigen (H t) (G t) (E t) (c t)
  normalized : form (c x) (G x) (c x) = 1
  symH : ∀ i j, H x i j = H x j i
  symG : ∀ i j, G x i j = G x j i
  ham : ∀ i j, HasDerivAt (fun t => H t i j) (dH i j) x
  metric : ∀ i j, HasDerivAt (fun t => G t i j) (dG i j) x
  coeff : ∀ j, HasDerivAt (fun t => c t j) (dc j) x

/-- Keep the left vector fixed at c(x). Near x the quotient of the two
projected matrix elements equals E. Its denominator is one at x, and
symmetry cancels both terms containing the derivative of c. -/
theorem eigenvalue_derivative (branch : Branch x H G E c dH dG dc) :
    HasDerivAt E (form (c x) dH (c x) - E x * form (c x) dG (c x)) x := by
  have numerator := form_derivative (c x) branch.ham branch.coeff
  have denominator := form_derivative (c x) branch.metric branch.coeff
  have unit : form (c x) (G x) (c x) ≠ 0 := by rw [branch.normalized]; exact one_ne_zero
  have quotient := numerator.div denominator unit
  have same : E =ᶠ[𝓝 x]
      (fun t => form (c x) (H t) (c t)) / (fun t => form (c x) (G t) (c t)) := by
    filter_upwards [branch.nearby, denominator.continuousAt.eventually_ne unit] with t eq ne
    rw [Pi.div_apply, project_eigen eq, mul_div_cancel_right₀ _ ne]
  have derivE := quotient.congr_of_eventuallyEq same
  have eq := branch.nearby.self_of_nhds
  have cancel : form (c x) (H x) dc = E x * form (c x) (G x) dc := by
    rw [form_swap _ branch.symH, form_swap _ branch.symG, project_eigen eq]
  rw [cancel, project_eigen eq, branch.normalized] at derivE
  convert derivE using 1
  ring

/-- The force along the chosen coordinate is minus the derivative of the
total potential. The overlap derivative belongs inside the quadratic form. -/
theorem nuclear_force (branch : Branch x H G E c dH dG dc)
    {V : ℝ → ℝ} {dV : ℝ} (repulsion : HasDerivAt V dV x) :
    -deriv (fun t => E t + V t) x =
      -form (c x) (fun i j => dH i j - E x * dG i j) (c x) - dV := by
  have slope := ((eigenvalue_derivative branch).add repulsion).deriv
  change -deriv (E + V) x = _
  rw [slope]
  have linear : form (c x) (fun i j => dH i j - E x * dG i j) (c x) =
      form (c x) dH (c x) - E x * form (c x) dG (c x) := by
    unfold form
    simp_rw [sub_mul, Finset.sum_sub_distrib, mul_sub, Finset.mul_sum, Finset.sum_sub_distrib]
    congr 1
    refine Finset.sum_congr rfl fun i _ => Finset.sum_congr rfl fun j _ => ?_
    ring
  rw [linear]
  ring

/-- In one dimension take H = 1, G = t² and c = 1/t for t > 0.
The eigenvector is normalized throughout. At t = 1 the energy derivative
is −2. Keeping only the Hamiltonian derivative would give zero. -/
theorem overlap_example :
    let h := fun _ : ℝ => (1 : ℝ)
    let g := fun t : ℝ => t ^ 2
    let v := fun t : ℝ => t⁻¹
    let e := fun t : ℝ => (t ^ 2)⁻¹
    (∀ t > 0, h t * v t = e t * (g t * v t) ∧ v t * g t * v t = 1) ∧
    HasDerivAt e (-2) 1 ∧ v 1 * deriv h 1 * v 1 = 0 ∧
    v 1 * deriv h 1 * v 1 ≠ deriv e 1 := by
  intro h g v e
  have exampleEq (t : ℝ) (ht : t > 0) :
      h t * v t = e t * (g t * v t) ∧ v t * g t * v t = 1 := by
    dsimp [h, g, v, e]
    constructor <;> field_simp
  have branch : Branch 1 (fun t (_ _ : Fin 1) => h t) (fun t _ _ => g t) e
      (fun t _ => v t) (fun _ _ => 0) (fun _ _ => 2) (fun _ => -1) := by
    refine ⟨?_, ?_, fun _ _ => rfl, fun _ _ => rfl, ?_, ?_, ?_⟩
    · filter_upwards [lt_mem_nhds (show (0 : ℝ) < 1 by norm_num)] with t ht
      intro i
      simpa using (exampleEq t ht).1
    · norm_num [form, v, g]
    · exact fun _ _ => hasDerivAt_const _ _
    · intro i j
      simpa [g] using! (hasDerivAt_id' (1 : ℝ)).pow 2
    · intro i
      simpa [v] using! (hasDerivAt_id' (1 : ℝ)).inv (by norm_num)
  have slope : HasDerivAt e (-2) 1 := by
    simpa [form, v, e] using eigenvalue_derivative branch
  exact ⟨exampleEq, slope, by simp [h], by rw [slope.deriv]; norm_num [h]⟩

/-- A symmetric matrix can be accumulated over its lower triangle.
The two off-diagonal entries have equal weight, even for signed changes. -/
theorem packed_weights (u : Vector n) (M : Mat n) (symm : ∀ i j, M i j = M j i) :
    form u M u = ∑ i, ∑ j, if j ≤ i then
      u i * u j * (if i = j then 1 else 2) * M i j else 0 := by
  let term := fun i j : Fin n =>
    if j ≤ i then u i * u j * (if i = j then 1 else 2) * M i j else 0
  have split (i j : Fin n) : 2 * (u i * (M i j * u j)) = term i j + term j i := by
    rcases lt_trichotomy i j with h | h | h
    · simp only [term, if_neg (not_le.mpr h), if_pos h.le, if_neg h.ne', symm j i]
      ring
    · subst j
      simp [term]
      ring
    · simp only [term, if_neg (not_le.mpr h), if_pos h.le, if_neg h.ne']
      ring
  have twice : 2 * form u M u = (∑ i, ∑ j, term i j) + ∑ i, ∑ j, term i j := by
    simp_rw [form, Finset.mul_sum, split, Finset.sum_add_distrib]
    congr 1
    exact Finset.sum_comm
  change form u M u = ∑ i, ∑ j, term i j
  linarith only [twice]

/-- Nuclear repulsion of a unit-charge pair as a function of its squared
separation q. The derivative is defined here only away from collision. -/
theorem repulsion_derivative {q : ℝ} (hq : 0 < q) :
    HasDerivAt (fun t => 1 / Real.sqrt t) (-(1 / 2) / (Real.sqrt q * q)) q := by
  have root := Real.sqrt_pos.mpr hq
  have inv := (Real.hasDerivAt_sqrt hq.ne').inv root.ne'
  simp only [one_div]
  convert inv using 1
  rw [Real.sq_sqrt hq.le]
  field_simp

/-- One squared separation q = (x − y)² + fixed contributes this force
component. The other separations are held fixed in the partial slope dW. -/
theorem pair_component {W : ℝ → ℝ} {dW x y fixed : ℝ}
    (slope : HasDerivAt W dW ((x - y) ^ 2 + fixed)) :
    -deriv (fun t => W ((t - y) ^ 2 + fixed)) x = -2 * dW * (x - y) := by
  have dq : HasDerivAt (fun t => (t - y) ^ 2 + fixed) (2 * (x - y)) x := by
    simpa using (((hasDerivAt_id' x).sub_const y).pow 2).add_const fixed
  have chain : HasDerivAt (fun t => W ((t - y) ^ 2 + fixed)) (dW * (2 * (x - y))) x :=
    slope.comp x dq
  rw [chain.deriv]
  ring

/-- Each central pair contributes zero total force and zero total planar
torque. The scalar slope may depend on all three separations. -/
theorem pair_balance (x y X Y dW : ℝ) :
    let fx := -2 * dW * (x - X)
    let fy := -2 * dW * (y - Y)
    let gx := -2 * dW * (X - x)
    let gy := -2 * dW * (Y - y)
    fx + gx = 0 ∧ fy + gy = 0 ∧ x * fy - y * fx + (X * gy - Y * gx) = 0 := by
  dsimp
  constructor
  · ring
  · constructor <;> ring

end
end Genesis.Molecule

#print axioms Genesis.Molecule.project_eigen
#print axioms Genesis.Molecule.form_swap
#print axioms Genesis.Molecule.form_derivative
#print axioms Genesis.Molecule.eigenvalue_derivative
#print axioms Genesis.Molecule.nuclear_force
#print axioms Genesis.Molecule.overlap_example
#print axioms Genesis.Molecule.packed_weights
#print axioms Genesis.Molecule.repulsion_derivative
#print axioms Genesis.Molecule.pair_component
#print axioms Genesis.Molecule.pair_balance

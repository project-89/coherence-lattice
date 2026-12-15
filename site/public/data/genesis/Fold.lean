/-
Copyright (c) 2026 Project 89 and contributors. Apache-2.0.
Exact folding of synchronized fibres, including the evolution of each bond.
With Mathlib at the Foundation revision given in Genesis.lean.
-/
import Mathlib

namespace Genesis.Fold

noncomputable section

variable {A B : Type} [Fintype A] [Fintype B] [DecidableEq B]

/-- The mass of a coarse cell is the sum of its children's masses. -/
def aggregate (parent : A → B) (m : A → ℝ) (b : B) :=
  ∑ i : A, if parent i = b then m i else 0

theorem gather (parent : A → B) (m : A → ℝ) (v : B → ℝ) :
    (∑ i : A, m i * v (parent i)) = ∑ b : B, aggregate parent m b * v b := by
  unfold aggregate
  simp_rw [Finset.sum_mul]
  rw [Finset.sum_comm]
  simp

@[ext] structure World (I : Type) where
  θ : I → ℝ
  ω : I → ℝ
  K : I → I → ℝ

/-- This is a hypothesis of complete within-fibre symmetry. Distinct children
can only be compressed to a common parent when all these entries agree. -/
def expand (parent : A → B) (s : World B) : World A :=
  ⟨s.θ ∘ parent, s.ω ∘ parent, fun i j => s.K (parent i) (parent j)⟩

/-- The supplied function updates one link from its previous strength and
the local alignment. It can in particular implement a living CLR step.
Only the force sum is weighted by neighbour mass. -/
def advance (m : A → ℝ) (h : ℝ) (adapt : ℝ → ℝ → ℝ) (s : World A) : World A :=
  ⟨fun i => s.θ i + h * (s.ω i +
    ∑ j : A, m j * (s.K i j * Real.sin (s.θ j - s.θ i))),
   s.ω,
   fun i j => adapt (s.K i j) (Real.cos (s.θ j - s.θ i))⟩

theorem step_commutes (parent : A → B) (m : A → ℝ) (h : ℝ)
    (adapt : ℝ → ℝ → ℝ) (s : World B) :
    advance m h adapt (expand parent s) =
      expand parent (advance (aggregate parent m) h adapt s) := by
  apply World.ext
  · funext i
    have eq := gather parent m
      (fun b => s.K (parent i) b * Real.sin (s.θ b - s.θ (parent i)))
    simp only [advance, expand, Function.comp_apply, eq]
  · rfl
  · rfl

/-- No error accumulation in exact real arithmetic for this special class.
An asymmetric intervention must first split the affected fibre. -/
theorem exact_replay (parent : A → B) (m : A → ℝ) (h : ℝ)
    (adapt : ℝ → ℝ → ℝ) (s : World B) (n : ℕ) :
    (advance m h adapt)^[n] (expand parent s) =
      expand parent ((advance (aggregate parent m) h adapt)^[n] s) := by
  induction n with
  | zero => rfl
  | succ n ih =>
    rw [Function.iterate_succ_apply', Function.iterate_succ_apply', ih, step_commutes]

omit [Fintype A] [Fintype B] [DecidableEq B] in
/-- A different phase on even one sibling prevents reconstruction by the
same fibre map, independent of what future solver one might choose. -/
theorem split_required (parent : A → B) (f : World A) (i j : A)
    (same : parent i = parent j) (changed : f.θ i ≠ f.θ j) :
    ¬ ∃ c : World B, expand parent c = f := by
  rintro ⟨c, rfl⟩
  apply changed
  simp [expand, same]

end
end Genesis.Fold

#print axioms Genesis.Fold.gather
#print axioms Genesis.Fold.step_commutes
#print axioms Genesis.Fold.exact_replay
#print axioms Genesis.Fold.split_required

/-
Copyright (c) 2026 Project 89 and contributors. Apache-2.0.
Discharge the response premise for the U(1) law and exact chords of its graph.
The browser also tests its finite series, interpolation and floating-point updates.
Use Foundation 8991bf39354599224e3a1d93f606bccffdbddafa and Cone.lean.
-/
import Cone
import Foundation.Rung0_Substrate.ProjectedAscent
import Foundation.Rung0_Substrate.SettledLattice

namespace Genesis.Cone

open Foundation.Bessel
open Foundation.Rung0 (R0_zero R0_lt_one)
open Foundation.Rung0.SettledLattice (R0_lt_half)

noncomputable section

/-- This is the response condition in square_evolution, including a link
   of exactly zero strength. -/
theorem bessel_envelope (x : ℝ) (hx : 0 ≤ x) :
    R0 x ∈ Set.Icc 0 (min 1 (x / 2)) := by
  rcases hx.eq_or_lt with h | h
  · rw [← h, R0_zero]
    norm_num
  · exact ⟨(div_pos (I1_pos x h) (I0_pos x)).le,
      le_min (R0_lt_one x).le (R0_lt_half h).le⟩

/-- Linear interpolation inside any pair of nonnegative sample points
    retains the two bounds. Nothing here limits the spacing of samples. -/
theorem chord_envelope {a b t : ℝ} (ha : 0 ≤ a) (hb : 0 ≤ b)
    (ht : t ∈ Set.Icc (0 : ℝ) 1) :
    (1 - t) * R0 a + t * R0 b ∈ Set.Icc 0 (min 1 (((1-t)*a+t*b)/2)) := by
  obtain ⟨la, ua⟩ := bessel_envelope _ ha
  obtain ⟨lb, ub⟩ := bessel_envelope _ hb
  obtain ⟨a₁,a₂⟩ := le_min_iff.mp ua
  obtain ⟨b₁,b₂⟩ := le_min_iff.mp ub
  have h₁ : 0 ≤ 1 - t := sub_nonneg.mpr ht.2
  exact ⟨add_nonneg (mul_nonneg h₁ la) (mul_nonneg ht.1 lb), le_min
    (by linarith [mul_le_mul_of_nonneg_left a₁ h₁, mul_le_mul_of_nonneg_left b₁ ht.1])
    (by linarith [mul_le_mul_of_nonneg_left a₂ h₁, mul_le_mul_of_nonneg_left b₂ ht.1])⟩

/-- Taking a=b=k includes the unapproximated Bessel law in this class. -/
def Sampled (r : ℝ → ℝ) : Prop :=
  ∀ k ∈ Set.Icc (0:ℝ) 4, ∃ a b t : ℝ, 0 ≤ a ∧ 0 ≤ b ∧ t ∈ Set.Icc (0:ℝ) 1 ∧
    k = (1-t)*a + t*b ∧ r k = (1-t)*R0 a + t*R0 b

theorem exact_sampled : Sampled R0 := by
  intro k hk
  refine ⟨k, k, 0, hk.1, hk.1, ?_, ?_, ?_⟩ <;> norm_num

/-- A living sheet with any such response satisfies the local step
    hypotheses. Only the portion that can reach the target is constrained. -/
theorem living_evolution {ι : Type} {N : ι → Finset ι} {S : ℕ → Finset ι} {H : ℕ}
    {θ : ℕ → ι → ℝ} {ω : ι → ℝ} {K : ℕ → ι → ι → ℝ}
    (nested : ∀ t < H, S (t+1) ⊆ S t)
    (covers : ∀ t < H, ∀ i ∈ S (t+1), N i ⊆ S t)
    (degree : ∀ i ∈ S 0, (N i).card ≤ 4)
    (initial : ∀ i ∈ S 0, ∀ j ∈ N i, j ∈ S 0 → K 0 i j ∈ Set.Icc (0 : ℝ) 4)
    (r : ℝ → ℝ) (sampled : Sampled r)
    (adapt : ∀ t < H, ∀ i ∈ S (t+1), ∀ j ∈ N i,
      K (t+1) i j = K t i j + 0.04 * 0.65 *
        (Real.cos (θ t j - θ t i) * r (K t i j) - K t i j / 4))
    (step : ∀ t < H, ∀ i ∈ S (t+1), θ (t+1) i = euler (N i) (θ t) (K t i) i (ω i) 0.04) :
    Evolution N S H 0.04 θ ω K := by
  refine square_evolution nested covers degree initial r ?_ adapt step
  intro k hk
  obtain ⟨a,b,t,ha,hb,ht,hm,hr⟩ := sampled k hk
  rw [hr, hm]
  exact chord_envelope ha hb ht

end
end Genesis.Cone

#print axioms Genesis.Cone.bessel_envelope
#print axioms Genesis.Cone.chord_envelope
#print axioms Genesis.Cone.exact_sampled
#print axioms Genesis.Cone.living_evolution

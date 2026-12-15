import Mathlib

/-!
# Turning an observation into a later preference

The estuary supplies a task to a ring. At the gate the only arguments are
the observed projections and two banks of links. Only later does the
environment reveal a signed demand. This file describes the real-valued
score and one step of teaching. It proves neither that the software hides a
future demand nor that future weather will be predicted successfully.
-/
namespace Genesis.Valve

noncomputable section

variable {n : ℕ}

/-- The sign selects a bank only if the dead band is cleared. -/
def vote (x L R : Fin n → ℝ) : ℝ :=
  (∑ i, x i * (R i - L i)) / n

/-- The two banks receive opposite signed alignments from the same trace.
    h includes both the timestep and the learning rate. -/
def teach (r : ℝ → ℝ) (h d : ℝ) (x K : Fin n → ℝ) (i : Fin n) : ℝ :=
  K i + h * (d * x i * r (K i) - K i / 4)

theorem neutral (x K : Fin n → ℝ) : vote x K K = 0 := by
  simp [vote]

theorem swap (x L R : Fin n → ℝ) : vote x R L = -vote x L R := by
  unfold vote
  rw [← neg_div, ← Finset.sum_neg_distrib]
  congr 1
  exact Finset.sum_congr rfl fun i _ => by ring

theorem signed_step (r : ℝ → ℝ) (h d : ℝ) (x L R : Fin n → ℝ) :
    vote x (teach r h (-d) x L) (teach r h d x R) =
      (1 - h / 4) * vote x L R +
      h * d * ((∑ i, x i ^ 2 * (r (R i) + r (L i))) / n) := by
  unfold vote
  rw [← mul_div_assoc, ← mul_div_assoc, ← add_div,
    Finset.mul_sum, Finset.mul_sum, ← Finset.sum_add_distrib]
  congr 1
  refine Finset.sum_congr rfl ?_
  intro i _
  unfold teach
  ring

theorem signed_gain (r : ℝ → ℝ) (h d : ℝ) (x L R : Fin n → ℝ)
    (hh : 0 ≤ h) (hr : ∀ i, 0 ≤ r (R i) + r (L i)) :
    (1 - h / 4) * (d * vote x L R) ≤
      d * vote x (teach r h (-d) x L) (teach r h d x R) := by
  rw [signed_step]
  have a : 0 ≤ (∑ i, x i ^ 2 * (r (R i) + r (L i))) / (n : ℝ) :=
    div_nonneg (Finset.sum_nonneg fun i _ => mul_nonneg (sq_nonneg _) (hr i))
      (Nat.cast_nonneg _)
  have b := mul_nonneg (mul_nonneg hh (sq_nonneg d)) a
  linarith

/-- With an environment-independent update until choice time, changing
    subsequent inputs (including a future label) cannot affect this vote.
    Both histories can start with nonzero link differences. -/
theorem same_gate {S U : Type} (step : S → U → S)
    (proj left right : S → Fin n → ℝ) (t : ℕ) (a b : ℕ → S) (u v : ℕ → U)
    (start : a 0 = b 0)
    (ha : ∀ i < t, a (i + 1) = step (a i) (u i))
    (hb : ∀ i < t, b (i + 1) = step (b i) (v i))
    (past : ∀ i < t, u i = v i) :
    vote (proj (a t)) (left (a t)) (right (a t)) =
      vote (proj (b t)) (left (b t)) (right (b t)) := by
  have h : ∀ k ≤ t, a k = b k := by
    intro k
    induction k with
    | zero => exact fun _ => start
    | succ i ih =>
      intro hi
      rw [ha i hi, hb i hi, ih (by omega), past i hi]
  rw [h t le_rfl]

/-- Stable side of the gate under a componentwise bound on the changed
    projections, with both banks held fixed. -/
theorem vote_error (x y L R : Fin n → ℝ) (ε : ℝ)
    (hxy : ∀ i, |x i - y i| ≤ ε) :
    |vote x L R - vote y L R| ≤
      ε * ((∑ i, |R i - L i|) / n) := by
  unfold vote
  rw [← sub_div, abs_div, abs_of_nonneg (Nat.cast_nonneg n : (0:ℝ) ≤ (n:ℝ)),
    ← Finset.sum_sub_distrib, ← mul_div_assoc, Finset.mul_sum]
  apply div_le_div_of_nonneg_right _ (Nat.cast_nonneg _)
  refine (Finset.abs_sum_le_sum_abs _ _).trans ?_
  refine Finset.sum_le_sum fun i _ => ?_
  rw [← sub_mul, abs_mul]
  exact mul_le_mul_of_nonneg_right (hxy i) (abs_nonneg _)

theorem right_survives (x y L R : Fin n → ℝ) (ε b : ℝ)
    (hxy : ∀ i, |x i - y i| ≤ ε)
    (margin : b + ε * ((∑ i, |R i - L i|) / n) < vote x L R) :
    b < vote y L R := by
  have h := le_trans (le_abs_self _) (vote_error x y L R ε hxy)
  linarith

/-- Turn the estuary's sine observation into the receiving garden's
    cosine observation. Each clock can be wrapped independently. -/
theorem handoff_frame (θ φ : ℝ) (z : ℤ) :
    Real.cos (θ - φ - Real.pi / 2 + z * (2 * Real.pi)) = Real.sin (θ - φ) := by
  rw [Real.cos_add_int_mul_two_pi, Real.cos_sub_pi_div_two]

def mass (L R : Fin n → ℝ) := ∑ i, (L i + R i)

def pressure (θ L R : Fin n → ℝ) : ℝ :=
  (∑ i, (R i - L i) * Real.cos (θ i)) / mass L R

def castFrame (θ : Fin n → ℝ) (φ : ℝ) (z : Fin n → ℤ) (i : Fin n) :=
  θ i - φ - Real.pi / 2 + z i * (2 * Real.pi)

/-- The source divides by clock count. The receiver instead divides
    by the total valve strength. This is a snapshot, before either body
    evolves further. It does not assert equal future decisions. -/
theorem handoff_pressure (θ L R : Fin n → ℝ) (φ : ℝ) (z : Fin n → ℤ)
    (hn : 0 < (n : ℝ)) :
    pressure (castFrame θ φ z) L R =
      ((n : ℝ) / mass L R) * vote (fun i => Real.sin (θ i - φ)) L R := by
  unfold pressure castFrame vote
  simp_rw [handoff_frame]
  have h : (∑ i, (R i - L i) * Real.sin (θ i - φ)) =
      ∑ i, Real.sin (θ i - φ) * (R i - L i) :=
    Finset.sum_congr rfl fun i _ => mul_comm _ _
  rw [h]
  conv_rhs => rw [div_mul_div_comm, mul_comm (mass L R), mul_div_mul_left _ _ hn.ne']

/-- To preserve the right-gate threshold, carry the units of the
    threshold through the same conversion as the preference. -/
theorem handoff_margin (θ L R : Fin n → ℝ) (φ b : ℝ) (z : Fin n → ℤ)
    (hn : 0 < (n : ℝ)) (hm : 0 < mass L R) :
    (n : ℝ) / mass L R * b < pressure (castFrame θ φ z) L R ↔
      b < vote (fun i => Real.sin (θ i - φ)) L R := by
  rw [handoff_pressure _ _ _ _ _ hn, mul_lt_mul_iff_right₀ (div_pos hn hm)]

end
end Genesis.Valve

#print axioms Genesis.Valve.neutral
#print axioms Genesis.Valve.swap
#print axioms Genesis.Valve.signed_step
#print axioms Genesis.Valve.signed_gain
#print axioms Genesis.Valve.same_gate
#print axioms Genesis.Valve.vote_error
#print axioms Genesis.Valve.right_survives
#print axioms Genesis.Valve.handoff_frame
#print axioms Genesis.Valve.handoff_pressure
#print axioms Genesis.Valve.handoff_margin

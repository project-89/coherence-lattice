/-
Copyright (c) 2026 Project 89 and contributors. Apache-2.0.
Genesis • exact evolution of a periodic sheet with local exceptions.
Check with the Mathlib revision used by Genesis.lean.

Both the motif and the exceptions advance. The proof compares synchronous
discrete systems and makes no assertion about numerical roundoff or cost.
-/
import Mathlib

namespace Genesis.Frontier

noncomputable section
open scoped Classical

/-- Directional ports are kept separate, including when two ports of a
small periodic motif refer to the same site. -/
structure Grid (A : Type*) where
  north : A → A
  east : A → A
  south : A → A
  west : A → A

variable {A B X : Type*} {g : Grid A} {q : Grid B} {p : A → B}

/-- Walking one edge and then projecting is the same as projecting
first and walking the corresponding edge of the motif. -/
structure Commutes (g : Grid A) (q : Grid B) (p : A → B) : Prop where
  north : ∀ i, p (g.north i) = q.north (p i)
  east : ∀ i, p (g.east i) = q.east (p i)
  south : ∀ i, p (g.south i) = q.south (p i)
  west : ∀ i, p (g.west i) = q.west (p i)

/-- The arguments are the old centre, north, east, south and west cells. -/
abbrev Rule (X : Type*) := X → X → X → X → X → X

def tick (g : Grid A) (f : Rule X) (x : A → X) (i : A) : X :=
  f (x i) (x (g.north i)) (x (g.east i)) (x (g.south i)) (x (g.west i))

/-- Advancing the motif alone advances its entire periodic extension. -/
theorem projected_step (ports : Commutes g q p) (f : Rule X) (b : B → X) :
    tick g f (b ∘ p) = tick q f b ∘ p := by
  funext i
  simp only [tick, Function.comp_apply, ports.north, ports.east, ports.south, ports.west]

/-- There is one background value per motif site and one override per
active site. The override array has no entries outside D. -/
structure Patch (B X : Type*) (D : Set A) where
  background : B → X
  cells : D → X

variable {D T : Set A}

def decode (p : A → B) (w : Patch B X D) (i : A) : X :=
  if hi : i ∈ D then w.cells ⟨i, hi⟩ else w.background (p i)

def encode (D : Set A) (b : B → X) (x : A → X) : Patch B X D :=
  ⟨b, fun i => x i⟩

/-- Exact setup requires agreement with the motif only outside the initial
domain. Inside it, any state can be stored. -/
theorem encode_exact (p : A → B) (D : Set A) (b : B → X) (x : A → X) :
    decode p (encode D b x) = x ↔ ∀ i ∉ D, x i = b (p i) := by
  constructor
  · intro same i hi
    simpa only [decode, dif_neg hi, encode] using (congrFun same i).symm
  · intro exterior
    funext i
    by_cases hi : i ∈ D
    · simp only [decode, dif_pos hi, encode]
    · simp only [decode, dif_neg hi, encode, exterior i hi]

/-- The exact geometric requirement for the generic step. Every input
to an exterior output came from the previous exterior. -/
def Covers (g : Grid A) (D T : Set A) : Prop :=
  ∀ i ∉ T, i ∉ D ∧ g.north i ∉ D ∧ g.east i ∉ D ∧ g.south i ∉ D ∧ g.west i ∉ D

/-- A kick is a local change after the synchronous update. -/
def Supported (T : Set A) (kick : A → X → X) : Prop :=
  ∀ i ∉ T, ∀ x, kick i x = x

def update (g : Grid A) (f : Rule X) (kick : A → X → X) (x : A → X) (i : A) : X :=
  kick i (tick g f x i)

/-- Read the old decoded field even at newly active sites. The independent
background advances without kicks. -/
def advance (g : Grid A) (q : Grid B) (p : A → B) (f : Rule X)
    (kick : A → X → X) (T : Set A) (w : Patch B X D) : Patch B X T :=
  ⟨tick q f w.background, fun i => update g f kick (decode p w) i⟩

/-- Inside the new patch the two calculations coincide by construction.
Outside, the old stencil reads background on all five ports. -/
theorem exact_step (ports : Commutes g q p) (f : Rule X) (kick : A → X → X)
    (w : Patch B X D) (cover : Covers g D T) (quiet : Supported T kick) :
    decode p (advance g q p f kick T w) = update g f kick (decode p w) := by
  funext i
  by_cases hi : i ∈ T
  · simp only [decode, dif_pos hi, advance]
  · obtain ⟨hc, hn, he, hs, hw⟩ := cover i hi
    have exterior : tick g f (decode p w) i = tick g f (w.background ∘ p) i := by
      simp only [tick, decode, dif_neg hc, dif_neg hn, dif_neg he, dif_neg hs, dif_neg hw,
        Function.comp_apply]
    rw [update, quiet i hi, exterior, projected_step ports]
    simp only [decode, dif_neg hi, advance, Function.comp_apply]

/-- Uncompressed reference evolution, including the intervention at tick t. -/
def full (g : Grid A) (f : Rule X) (kick : ℕ → A → X → X) (initial : A → X) : ℕ → A → X
  | 0 => initial
  | t + 1 => update g f (kick t) (full g f kick initial t)

/-- The patch type itself tracks the domain at each tick. -/
def replay (g : Grid A) (q : Grid B) (p : A → B) (f : Rule X)
    (kick : ℕ → A → X → X) (region : ℕ → Set A) (initial : Patch B X (region 0)) :
    (t : ℕ) → Patch B X (region t)
  | 0 => initial
  | t + 1 => advance g q p f (kick t) (region (t + 1)) (replay g q p f kick region initial t)

/-- Arbitrary finite time, arbitrary local rule, and kicks that may change
at every tick. Only steps through the requested horizon are constrained. -/
theorem exact_replay (ports : Commutes g q p) (f : Rule X) (kick : ℕ → A → X → X)
    (region : ℕ → Set A) (initial : Patch B X (region 0)) (n : ℕ)
    (cover : ∀ t < n, Covers g (region t) (region (t + 1)))
    (quiet : ∀ t < n, Supported (region (t + 1)) (kick t)) :
    decode p (replay g q p f kick region initial n) = full g f kick (decode p initial) n := by
  induction n with
  | zero => rfl
  | succ n ih =>
    have prev := ih (fun t ht => cover t (Nat.lt_succ_of_lt ht))
      (fun t ht => quiet t (Nat.lt_succ_of_lt ht))
    rw [replay, full, exact_step ports f (kick n) _ (cover n (Nat.lt_succ_self n))
      (quiet n (Nat.lt_succ_self n)), prev]

/-- Only the storage domain changes. The background stays fixed. -/
def trim (small : T ⊆ D) (w : Patch B X D) : Patch B X T :=
  ⟨w.background, fun i => w.cells ⟨i, small i.property⟩⟩

/-- Dropping sites is lossless exactly when every discarded cell matches
the background in its entire state, including any link memories. -/
theorem coarsen_iff (p : A → B) (small : T ⊆ D) (w : Patch B X D) :
    decode p (trim small w) = decode p w ↔
      ∀ i : D, i.val ∉ T → w.cells i = w.background (p i) := by
  constructor
  · intro same i hi
    simpa only [decode, dif_neg hi, dif_pos i.property, trim] using (congrFun same i).symm
  · intro agree
    funext i
    by_cases ht : i ∈ T
    · simp only [decode, dif_pos ht, dif_pos (small ht), trim]
    · by_cases hd : i ∈ D
      · simpa only [decode, dif_neg ht, dif_pos hd, trim] using (agree ⟨i, hd⟩ ht).symm
      · simp only [decode, dif_neg ht, dif_neg hd, trim]

/-- First advance the full required stencil, then test the cells to be
discarded against the newly advanced motif. A blind smaller step would
omit this test. -/
theorem guarded_step {U : Set A} (ports : Commutes g q p) (f : Rule X)
    (kick : A → X → X) (w : Patch B X D) (cover : Covers g D T)
    (quiet : Supported T kick) (small : U ⊆ T)
    (agree : ∀ i : T, i.val ∉ U →
      update g f kick (decode p w) i = tick q f w.background (p i)) :
    decode p (trim small (advance g q p f kick T w)) = update g f kick (decode p w) := by
  exact ((coarsen_iff p small _).mpr agree).trans (exact_step ports f kick w cover quiet)

/-- A sequence may expand to a temporary work region and then contract
after every step. The discard check compares the two freshly computed
values at each dropped site, without consulting the full reference run. -/
theorem guarded_replay (ports : Commutes g q p) (f : Rule X) (kick : ℕ → A → X → X)
    (kept work : ℕ → Set A) (w : ∀ t, Patch B X (kept t)) (n : ℕ)
    (cover : ∀ t < n, Covers g (kept t) (work t))
    (quiet : ∀ t < n, Supported (work t) (kick t))
    (small : ∀ t < n, kept (t + 1) ⊆ work t)
    (step : ∀ t (ht : t < n), w (t + 1) =
      trim (small t ht) (advance g q p f (kick t) (work t) (w t)))
    (agree : ∀ t < n, ∀ i : work t, i.val ∉ kept (t + 1) →
      update g f (kick t) (decode p (w t)) i = tick q f (w t).background (p i)) :
    decode p (w n) = full g f kick (decode p (w 0)) n := by
  have correct (t : ℕ) (ht : t ≤ n) : decode p (w t) = full g f kick (decode p (w 0)) t := by
    induction t with
    | zero => rfl
    | succ t ih =>
      rw [step t ht, full]
      exact (guarded_step ports f (kick t) (w t) (cover t ht) (quiet t ht)
        (small t ht) (agree t ht)).trans (congrArg (update g f (kick t)) (ih (Nat.le_of_succ_le ht)))
  exact correct n le_rfl

abbrev Plane := ℤ × ℤ
abbrev Tile (m : ℕ) := ZMod m × ZMod m

/-- East increases the column and south increases the row. -/
def lattice (R : Type*) [Add R] [Sub R] [One R] : Grid (R × R) :=
  ⟨fun i => (i.1, i.2 - 1), fun i => (i.1 + 1, i.2),
   fun i => (i.1, i.2 + 1), fun i => (i.1 - 1, i.2)⟩

def project (m : ℕ) (i : Plane) : Tile m := (i.1, i.2)

/-- Reduction modulo m respects all four ports, including at negative
coordinates and across the seams of a repeated tile. -/
theorem periodic_stencil (m : ℕ) :
    Commutes (lattice ℤ) (lattice (ZMod m)) (project m) := by
  constructor <;> intro i <;> simp [lattice, project]

/-- The closed Chebyshev ball of integer radius r around c. -/
def square (c : Plane) (r : ℕ) : Set Plane :=
  Set.Icc (c.1 - r) (c.1 + r) ×ˢ Set.Icc (c.2 - r) (c.2 + r)

/-- A one-site expansion keeps every new exterior stencil disjoint from
the old patch. This holds for a single initial cell as well. -/
theorem square_growth (c : Plane) (r : ℕ) :
    Covers (lattice ℤ) (square c r) (square c (r + 1)) := by
  intro i hi
  simp only [square, lattice, Set.mem_prod, Set.mem_Icc] at hi ⊢
  omega

theorem square_finite (c : Plane) (r : ℕ) : (square c r).Finite := by
  exact (Set.finite_Icc _ _).prod (Set.finite_Icc _ _)

/-- Number of stored cell values in the motif and override arrays. This
counts the representation, independently of the size of any viewport. -/
theorem storage_count (m : ℕ) [NeZero m] (c : Plane) (r : ℕ) :
    Fintype.card (Tile m) + (square c r).ncard = m ^ 2 + (2 * r + 1) ^ 2 := by
  have side (x : ℤ) : (Set.Icc (x - r) (x + r)).ncard = 2 * r + 1 := by
    rw [← Finset.coe_Icc, Set.ncard_coe_finset, Int.card_Icc]
    omega
  simp only [Tile, Fintype.card_prod, ZMod.card, square, Set.ncard_prod, side, pow_two]

/-- Complete plane equality after any number of ticks with an expanding
square of exceptions. The initial motif and overrides are arbitrary. -/
theorem plane_replay (m : ℕ) (c : Plane) (r : ℕ) (f : Rule X)
    (kick : ℕ → Plane → X → X) (initial : Patch (Tile m) X (square c r)) (n : ℕ)
    (quiet : ∀ t < n, Supported (square c (r + (t + 1))) (kick t)) :
    decode (project m) (replay (lattice ℤ) (lattice (ZMod m)) (project m) f kick
      (fun t => square c (r + t)) initial n) =
    full (lattice ℤ) f kick (decode (project m) initial) n := by
  exact exact_replay (periodic_stencil m) f kick (fun t => square c (r + t)) initial n
    (fun t _ => square_growth c (r + t)) quiet

/-- One oscillator owns its natural speed and its outgoing east/south
links. The incoming links live at the west and north sites. -/
structure Cell where
  phase : ℝ
  speed : ℝ
  east : ℝ
  south : ℝ

def pull (x y k : ℝ) : ℝ :=
  k * (Real.cos x * Real.sin y - Real.sin x * Real.cos y)

def adapt (response : ℝ → ℝ) (x y k : ℝ) : ℝ :=
  k + 0.04 * 0.65 *
    ((Real.cos x * Real.cos y + Real.sin x * Real.sin y) * response k - k / 4)

/-- The projected pair update is the sine pull and cosine alignment of
the same phase difference. -/
theorem projected_pair (response : ℝ → ℝ) (x y k : ℝ) :
    pull x y k = k * Real.sin (y - x) ∧
    adapt response x y k =
      k + 0.04 * 0.65 * (Real.cos (y - x) * response k - k / 4) := by
  unfold pull adapt
  rw [Real.sin_sub, Real.cos_sub]
  constructor <;> ring

/-- Skipping a zero link agrees with the formula when the response vanishes at zero. -/
theorem zero_link (response : ℝ → ℝ) (hr : response 0 = 0) (x y : ℝ) :
    pull x y 0 = 0 ∧ adapt response x y 0 = 0 := by
  simp [pull, adapt, hr]

/-- Synchronous Euler step with h = 0.04, η = 0.65 and R = 8. All
right-hand sides read old cells, including the old incoming strengths. -/
def oscillator (response : ℝ → ℝ) : Rule Cell := fun x n e s w =>
  let velocity := x.speed
    + pull x.phase e.phase x.east - pull w.phase x.phase w.east
    + pull x.phase s.phase x.south - pull n.phase x.phase n.south
  ⟨x.phase + 0.04 * velocity, x.speed, adapt response x.phase e.phase x.east,
    adapt response x.phase s.phase x.south⟩

def phaseKick (angle : ℕ → Plane → ℝ) (t : ℕ) (i : Plane) (x : Cell) : Cell :=
  { x with phase := x.phase + angle t i }

/-- The evolving periodic motif plus an expanding square exactly reproduce
every phase, natural speed and stored link of the infinite Euler sheet.
The same response function is used at both resolutions. At tick t any
nonzero intervention must land in the new square after that tick. -/
theorem oscillator_replay (m : ℕ) (c : Plane) (r : ℕ) (response : ℝ → ℝ)
    (angle : ℕ → Plane → ℝ) (initial : Patch (Tile m) Cell (square c r)) (n : ℕ)
    (quiet : ∀ t < n, ∀ i ∉ square c (r + (t + 1)), angle t i = 0) :
    decode (project m) (replay (lattice ℤ) (lattice (ZMod m)) (project m)
      (oscillator response) (phaseKick angle) (fun t => square c (r + t)) initial n) =
    full (lattice ℤ) (oscillator response) (phaseKick angle) (decode (project m) initial) n := by
  apply plane_replay
  intro t ht i hi x
  simp [phaseKick, quiet t ht i hi]

/-- A concrete failure of a blind, stationary frontier. Start with unit
links, zero speeds and zero phases except for a quarter-turn at the origin.
Its eastern neighbour acquires phase 0.04 on tick one. Keeping only the
origin instead reads phase zero there, independently of the link response. -/
theorem blind_loss (m : ℕ) (response : ℝ → ℝ) :
    let start : Patch (Tile m) Cell (square (0, 0) 0) :=
      ⟨fun _ => ⟨0, 0, 1, 1⟩, fun _ => ⟨Real.pi / 2, 0, 1, 1⟩⟩
    let blind := advance (lattice ℤ) (lattice (ZMod m)) (project m)
      (oscillator response) (fun _ => id) (square (0, 0) 0) start
    let fine := update (lattice ℤ) (oscillator response) (fun _ => id) (decode (project m) start)
    (decode (project m) blind (1, 0)).phase = 0 ∧ (fine (1, 0)).phase = 0.04 := by
  norm_num [advance, update, decode, tick, lattice, square, oscillator, pull]

end
end Genesis.Frontier

#print axioms Genesis.Frontier.projected_step
#print axioms Genesis.Frontier.encode_exact
#print axioms Genesis.Frontier.exact_step
#print axioms Genesis.Frontier.exact_replay
#print axioms Genesis.Frontier.coarsen_iff
#print axioms Genesis.Frontier.guarded_step
#print axioms Genesis.Frontier.guarded_replay
#print axioms Genesis.Frontier.periodic_stencil
#print axioms Genesis.Frontier.square_growth
#print axioms Genesis.Frontier.square_finite
#print axioms Genesis.Frontier.storage_count
#print axioms Genesis.Frontier.plane_replay
#print axioms Genesis.Frontier.projected_pair
#print axioms Genesis.Frontier.zero_link
#print axioms Genesis.Frontier.oscillator_replay
#print axioms Genesis.Frontier.blind_loss

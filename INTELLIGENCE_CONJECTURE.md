# The Intelligence Conjecture

**HYPOTHESIS · The central conjecture of Coherence Lattice**

> Intelligence is a scale-independent physical process through which organized oscillatory systems continually discover, preserve, differentiate and improve their organization in reciprocal interaction with their environment.

We propose **Coherence Ascent** as the physical principle behind that process, grounded in the physical premise that all phenomena across scales are oscillatory phenomena governed by coupled phases, spins and adaptive bonds. We are asking whether the same mathematics that describes how matter organizes can help explain how experience becomes memory, how memory guides action, and how a mind can learn to question its own judgment.

Consider a bird returning to a river after a flood. The landmarks it remembers still tell it where it is. The current now makes its old crossing dangerous. What must change in the bird, and what must survive, for the same experience to teach it both things?

That question reaches across the program. A system can change **its present state**. It can also change **the relationships that shape its future states**. In one family of physical models we can prove that both changes contribute to a single ascent law. Our wager is that this capacity for reorganization can itself become organized, until a system can observe and revise how it learns.

[Why this matters](docs/MANIFESTO.md) · [A possible future](docs/VISION.md) · [How we test the conjecture](#how-we-could-be-wrong) · [Lean companion](docs/CoherenceAscent.lean)

## What would count as intelligence?

**HYPOTHESIS.** An encounter should leave a physical trace that helps the system handle a future situation it has yet to see. When conditions change, that trace should remain available where it still helps and lose influence where it misleads. A system that can predict and correct its own mistakes gives us a stricter test of the same idea.

A score can rise while a system becomes confidently wrong. A capable system at rest can have zero instantaneous ascent. We therefore measure **physical change** and **functional benefit** separately. We reserve *Intelligence Theorem* for a future result that connects them under stated, independently testable assumptions.

Scale independence is the boldest part of the conjecture. It means we seek a common law after we identify the relevant variables, clocks and units at each scale. It leaves open which systems learn, which simply relax, and where the correspondence breaks.

## One physical question, several mathematical quantities

**PROVEN (Lean 4) · A reference case.** Take a finite graph of unit-amplitude oscillators in a common rotating frame. Each bond has strength $k_e$ and phase difference $\Delta\phi_e$. The [Coherence Learning Rule](foundation/Foundation/Rung0_Substrate/CLR.lean) (CLR) lets the bond adapt to agreement while paying a cost for maintaining its strength. Write $A$ for weighted alignment, $M$ for maintenance and $F$ for **free coherence capital**.

$$
A=\sum_e k_e\cos\Delta\phi_e,\qquad
M=\sum_e U_r(k_e),\qquad F=A-M.
$$

Assume identical natural frequencies, positive couplings, $r>0$ and $\eta\geq0$. Let $H=-A$ be the interaction energy and $R_0=I_1/I_0$ the modified Bessel ratio. Foundation fixes the reference $U_r(1)=0$ and $U'_r(k)=2k/(r R_0(k))$. In the rotating frame the deterministic, undriven dynamics are

$$
\dot\phi_i=-\partial_{\phi_i}H,\qquad
\dot k_e=\eta\left[R_0(k_e)\cos\Delta\phi_e-\frac{2k_e}{r}\right].
$$

Along a trajectory satisfying those equations, the two changes contribute to a single balance.

$$
\dot F =
\underbrace{\sum_i(\partial_{\phi_i} H)^2}_{\text{state change}}
+
\underbrace{\sum_e \eta R_0(k_e)\left(U'_r(k_e)-\cos\Delta\phi_e\right)^2}_{\text{structural change}}
\geq 0.
$$

[Foundation proves this identity](foundation/Foundation/Rung0_Substrate/JointCoherenceAscent.lean) and [relates it to the oscillator equations](foundation/Foundation/Rung0_Substrate/SpineCoherenceAscent.lean). Setting the learning rate to zero removes the second contribution. That instantaneous comparison leaves the long-run comparison of two different trajectories open. A live bond can also be at equilibrium.

### How the definitions fit together

**PROVEN (Lean 4) · [Check the identities](docs/CoherenceAscent.lean).** Count each edge once. Embed each phase as $z_i=(\cos\phi_i,\sin\phi_i)$ and use the same bond weights in the matrix $K$. Its alignment with the Gram matrix $G_{ij}=z_i\cdot z_j$ is exactly $A$. This common term lets us translate between several definitions.

| Quantity | Exact relationship | Scope |
|---|---|---|
| Weighted mean alignment $\bar c$ and total bond mass $S$ | $F=S\bar c-M$ | $S>0$ and $\bar c=A/S$ with the same weights |
| [Spectral capital](foundation/Foundation/Rung0_Substrate/CoherenceCapitalPlatonicLohe.lean) $C_p$ | $C_p=(F+M)D$, hence $F=C_p/D-M$ | $D=\mathrm{PR}(G)^p$, $\mathrm{PR}(G)=(\mathrm{tr}\,G)^2/\lVert G\rVert_F^2$. At least one site gives $D>0$ |
| [Structural capital](foundation/Foundation/Rung0_Substrate/JointCoherenceAscentExtensions.lean) | $F_\beta=F+\beta\Lambda(k)$ | The ascent theorem adds the gradient of the differentiable structural term to the coupling law with the same mobility |
| [Amplitude free capital](foundation/Foundation/Rung0_Substrate/AmplitudeJointCoherenceAscent.lean) | $F_{\rm amp}=F-nV(1)$ | At unit amplitude on $n$ sites. Equality here says nothing about staying on the circle |
| Driven amplitude capital | $F_u=F_{\rm amp}+\sum_i x_i\cdot u_i$ | Planar state $x_i$ and drive $u_i$. The rate balance includes signed external power $\sum_i x_i\cdot\dot u_i$ |
| [Thermal capital](foundation/Foundation/Rung0_Substrate/ThermalJointCoherenceAscent.lean) | $F_T=\mathbb E_q[F]+T H(q)$ | Normalized finite phase distribution, common bonds, Shannon entropy $H(q)$. Thermal ascent has its own dynamics and premises |
| [Faithful gauge capital](foundation/Foundation/Rung0_Substrate/FaithfulGaugeCoherenceCapital.lean) $F_{\rm faithful}$ | $F_{\rm faithful}=F-\frac{\gamma_2}{4}\frac{n^2}{\mathrm{PR}(G)}-V_{\rm InfoNCE}$ | Unit-circle phases with $R\equiv I$ and $\gamma_1=0$ (and $F_{\rm faithful}=F$ at $\gamma_1=\gamma_2=\gamma_d=0$). In $D$ dimensions with living $SO(D)$ transport $R_a$, bulk $\mathrm{PR}(G)$ is invariant under regular $q$-to-$1$ quotient collapse while full log-sum-exp InfoNCE charges $\ge n\frac{\gamma_d}{\beta}(\log q - \log(1+(n-1)e^{\beta(c_{\max}-1)}))$ |

For nonempty unit rows of $Z$, the [second-moment convention](foundation/Foundation/Rung0_Substrate/SpectralLoheNystromDuality.lean) gives the same participation ratio, $\mathrm{PR}(G)=1/\lVert M_2\rVert_F^2$ with $M_2=Z^\top Z/n$. This quantity equals one at full alignment. The circular diversity in the introductory clock demonstration equals zero there. They answer different questions.

**Why the distinction matters.** Two oscillators can agree perfectly while spending too much to maintain their bond. At unit strength with $r=\eta=1$, CLR weakens that bond. At that instant $F$ rises strictly while $C_p$ falls strictly for every real $p$. The companion proves this with a positive curve satisfying the equations at the observation time. A change in the cost or effective dimension can reverse the sign.

**PROVEN (Lean 4) · When does ascent transfer?** From state 0 to state 1, write $\Delta F=F_1-F_0$ and likewise for $M$ and $D$. The companion’s `transfer_iff` gives an exact test even when the alignment is zero or negative.

$$
C_{p,1}\ge C_{p,0}\quad\Longleftrightarrow\quad
D_1(\Delta F+\Delta M)\geq -A_0\Delta D.
$$

At fixed maintenance and diversity, free and spectral capital move together. For an adaptive system we have to measure both corrections.

**FALSIFIED / RETIRED · Historical measure.** Foundation [retired the original phase-alignment score times composite richness](foundation/docs/COHERENCE_FIRST_FOUNDATION.md) as its capital of record. The [product rule](foundation/Foundation/Rung0_Substrate/Capital.lean) still holds. Its derivative can have either sign. Use free capital for the reference dynamics, name other observables explicitly, and supply a derivation before transferring an ascent claim.

## How we could be wrong

**HYPOTHESIS · Tests for each scale.** A claim must say in advance where it could fail. These are proposals, with the outcome still open.

| Question | Decisive test | What would narrow or defeat the claim? |
|---|---|---|
| Does the law survive a change of scale? | Derive a coarse description, predict its response to a perturbation and bound the error before observing it. | Two fine states with the same proposed coarse variables have incompatible responses beyond the bound. The proposed variables are insufficient. |
| Does experience matter? | Compare identical histories with living bonds, frozen bonds and fixed bonds matched for final readiness. Restore or scramble the learned relationships while preserving overall strength. | Equal performance after scrambling, or a simple counter matching the full effect, defeats a claim that this task requires learned geometry. |
| Can the organism recognize when to change? | Mix sensor noise with genuine reversals. Commit predictions on withheld observations before feedback. Test recovery, false switches and retention on return. | Ascent fails to predict better decisions than matched direct filters, or apparent recovery destroys earlier skills. |
| Can reflection improve the observer? | Let the organism predict its own response during silence. Keep internal predictions separate from new external evidence. Cut and restore the proposed correction. | The gain survives removing the correction, depends on leaked feedback, or disappears against an equally informed simpler strategy. |

**A first quantitative target.** Before a change, choose a forecast loss and a time horizon. On paired unseen histories let $L_{\rm live}$ and $L_{\rm control}$ be the cumulative losses after the disturbance. Predict where $\mathbb E[L_{\rm control}-L_{\rm live}]>0$ using the physical dynamics alone. Check the sign on withheld external outcomes, with a separate limit on damage to previously learned tasks. A rise in $F$ earns no credit by itself.

A single failure can rule out a particular mechanism. Repeated failure of independently specified bridges across scales would challenge the conjecture itself. Choosing a new score after seeing the answer would make the claim empty.

## Starting a study

Begin with the [research methodology](RESEARCH_METHODOLOGY.md). State which physical quantities evolve, which capital you measure, what enters from outside, and what **independent** future observation would tell you the system learned. Keep the theorem, the implementation check and the experiment separately inspectable.

To check the mathematical companion, use the [Foundation revision pinned by this repository](foundation/) with its Lean toolchain and dependencies installed. From the mother repository run

```sh
cd foundation
lake build Foundation.Rung0_Substrate.CoherenceCapitalPlatonicLohe Foundation.Rung0_Substrate.SpineCoherenceAscent Foundation.Rung0_Substrate.JointCoherenceAscentExtensions Foundation.Rung0_Substrate.AmplitudeJointCoherenceAscent Foundation.Rung0_Substrate.ThermalJointCoherenceAscent Foundation.Rung0_Substrate.FaithfulGaugeCoherenceCapital
lake env lean ../docs/CoherenceAscent.lean
```

Each theorem prints its axiom dependencies. The companion imports Foundation directly and adds no assumptions to its registry. The cross-scale conjecture remains open.

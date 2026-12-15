# The hydrogen pair on a circle

## Story Emerging from the Data · PRELIMINARY / EXPLORATORY

Stretching the pair brings the lowest singlet and the triplet very close. At 10 bohr their separation is about 1.606 × 10⁻⁸ hartree, while the two even singlets remain 0.675 hartree apart. The even-state gap alone therefore misses the nearby spin sector. Spin-independent motion preserves the symmetry, so an approaching level in another sector does not by itself imply a transition.

## Projection · ALGEBRAIC IDENTITY in the normalized two-orbital basis

[The orbital module](../src/js/genesis/bond/orbitals.js) evaluates Gaussian integrals from the [LP-096 STO-3G contractions](../public/data/genesis/molecule.json). Call `orbitalModel(terms)` once and evaluate the resulting function at a positive separation r in bohr. For overlap s, g and u are the sum and difference of the two 1s functions divided by √(2(1 ± s)). The spin singlets g² and u² form the even block. No diagonalization runs in this module.

* In the ordered g², u² basis the diagonal entries are m + a and m − a. The real off-diagonal entry b is the positive exchange integral (gu|gu) in chemists’ notation. The odd singlet and triplet have one electron in each orbital, with direct term (gg|uu) and exchange +b and −b respectively.
* Energies include 1/r nuclear repulsion in hartree. The `atomic` field is the isolated one-centre H energy. The slopes `dm, da, db` in hartree/bohr include changing overlap normalization, the conversion from squared separation and the derivative of nuclear repulsion in `dm`.
* For real coefficients cos θ and sin θ let α = 2θ. Energy is m + a cos α + b sin α. At fixed α the radial force is −dm − da cos α − db sin α. Following a prescribed moving angle adds (−a sin α + b cos α) dα/dr to the **energy slope**. This term vanishes at a stationary angle. The minimizing direction is (−a, −b) divided by √(a² + b²).
* `density(terms,orb,x,y,z,cosAlpha)` uses centres at x = ±r/2 and returns (1 + cos α)g² + (1 − cos α)u² in electrons per cubic bohr. A one-body density cannot distinguish opposite signs of sin α. The two determinants differ in both occupied spin orbitals, so their one-body cross term vanishes.

## Checks · PRELIMINARY / EXPLORATORY

Run `node --test site/scripts/test_genesis_bond_orbitals.mjs` from the repository root. On 375 points from 0.65 to 10 bohr, all four energies agree with the full nonorthogonal solver within 1.1 × 10⁻¹³ hartree. Both paths share the Gaussian integral code. The separate LP-096 archive checks 18 singlet and 18 triplet energies, overlaps and orbital populations, including one anchor at 0.6 bohr. Tests also check the mixing sign by direct atomic products, five-point slopes for fixed and moving angles, equilibrium force, the separated-atom limit and integrated three-dimensional density. These checks address the orbital projection only. They leave the adaptive dynamics, time integration and physical accuracy of the small basis open.

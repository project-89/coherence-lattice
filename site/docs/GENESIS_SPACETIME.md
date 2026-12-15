# Genesis Spacetime laboratory

## Story Emerging from the Data

**PRELIMINARY / EXPLORATORY.** A shape score can reward the wrong geometry. A frozen Phase B run puts 94.5% of its aligned volume in one time slice and scores almost perfectly on a smooth profile fit. Across the eight adaptive runs, only the two with the seeded 5 / 7 start exceed 0.94. One run in the separate fixed-pair comparison also clears that line. The small sample leaves the role of the initial seed unresolved.

The instruments separate three questions. Can a clock network change what a travelling pulse measures? What happened in the archived four-dimensional simulations? What would a telescope or a detector see under specified physical assumptions? The browser keeps the answers separate. No inferred lattice quantity supplies the mass of the black hole, the expansion law or the detector data.

## Six ways to inspect a claim

1. **Signal distance** · Run the quiet field without an imported signal. Send a pulse and listen for coincident arrivals. Restore the default detuning and listen again. The fixed control sounds on the left and the adaptive field on the right. Open **Delay map** after both pulses reach the far side. Move the receiver to inspect earlier crossings.
2. **Slices of spacetime** · Try **A misleading fit**, find the peak, then inspect the crossed marks under **Controls**. In **Couplings** the active trajectory follows real archived parameter samples. The lower trace in **Slices** shows vertex share at the current epoch. Its rings always show the same late mean, even before the playhead enters the shaded interval.
3. **First light** · Keep the starting temperature fixed and move the exponent from 1 to 1.0001. Compare **FIRAS** with **Residuals**. A small temperature shift can move many channels by much more than their quoted errors.
4. **Cosmic ruler** · Set the Hubble rate and sound horizon to 70 and 150, then 75 and 140, with scale fitting off. Both products give identical distance predictions. In **Light travel**, select the seventh redshift bin and find the farthest point. The proper separation initially increases even while the light travels inward locally.
5. **Black hole** · Choose **Two sides of the disk** and mirror the ray. The first disk intersection stays at the same radius while the frequency changes. In **Free fall**, tap either end of a flash pair to select the same emission. Only the sent row has a horizon flash.
6. **Echo search** · Keep the 16-event cohort and the 11.8% comparison fixed. Switch from flat to thermal reflection. The archived 90% limit changes from 5.90% to 18.32%. The search has no target detection. The example pulses are synthetic.

## Model boundaries

**PRELIMINARY / EXPLORATORY · Signal distance.** The 85 × 53 open oscillator system shares `world/field.js` with the earlier instruments. The two arms start at the same positive aligned response root, about 3.326. They share rates, phases, detector threshold and compact input. One evolves its couplings by the scalar CliffordCLR law. The other holds those couplings fixed as a control. An incoming pulse transfers 32 signed phases in half turns to the centre row before preparation. All other fields start locally.

A passive scalar displacement advances on the instantaneous weighted graph Laplacian. A centred update uses a step of 0.23, followed by one simultaneous oscillator and coupling update of 0.04. The detector interpolates the first absolute crossing. Missing values remain empty. The outer nine rows and columns damp outgoing waves. With seed 89, default settings and no imported contact, the first fixed and adaptive arrivals are about 31.90 and 44.01 wave units. Quiet, aligned copies tie. These dimensionless times depend on the detector. Very weak links can leave a displacement coasting during long, single-shot runs. Optional sound uses a 196 Hz launch marker and two 392 Hz detection markers.

**PRELIMINARY / EXPLORATORY · Four-dimensional archive.** [EXP-LP-077 and the 07B controls](../public/data/genesis/spacetime-cdt.json) provide the run summaries. The two primary arms are `L_Align_57` and `Quenched` at four starts and two replicas. The third arm comes from supplemental Part A, held at curvature parameter 2.990 and anisotropy 0.515. Pairing uses start and replica labels only. The volume regulator remains active in the controls. No P-value or equivalence claim follows from these comparisons.

There are 85 Monte Carlo epochs per primary trajectory and 40 periodic spatial slices per profile. The surface uses radii proportional to the cube root of the archived, aligned mean slice counts over epochs 56 through 84 inclusive. The connecting lines illustrate the volume profile. Individual simplex vertices and per-epoch slice profiles are unavailable here. The moving fit uses up to five epochs. The late fit uses the full 29-epoch mean. CSV exports give the actual epoch samples in the selected arm.

**PRELIMINARY / EXPLORATORY · Radiation and expansion.** [COBE FIRAS v1](../public/data/physics/cosmic-dawn.json) supplies 43 measured channels. A logarithmic playhead spans a supplied stretch of 1,100. The initial temperature is calibrated to 2.725 K times this factor. The model shifts the published residual by the change in Planck radiance from that reference. The RMS ignores inter-channel correlations. The illustrated sphere carries procedural texture only.

[DESI DR2 BAO](../public/data/genesis/spacetime-desi.json) supplies 13 ratios at seven redshifts, in native order with the radial component first in the last bin. The flat late-time Friedmann model uses a linearly varying pressure ratio in scale factor, 64-panel Simpson integration and no radiation. Cholesky whitening incorporates the full supplied covariance. The optional single-scale fit minimizes the discrepancy analytically using the same 13 ratios. The manual default gives χ² about 30.74 and fitting the scale gives 14.15. Neither value supplies a detection significance. Galaxy tracers are illustrative. Set the logarithmic display gain to one to remove magnification.

**Light travel** uses the same expansion history, scaled by the Hubble time and Hubble length today. It computes proper separation along the past light cone from transverse comoving distance divided by one plus redshift. The cosmic time integral includes the same additional divisor. Each passage takes 300 ticks of equal cosmic time. In the default model, light from redshift 2.33 reaches maximum separation near redshift 1.588. This is a model calculation. The survey supplied the emission redshift.

**PRELIMINARY / EXPLORATORY · Numerical general relativity reference.** A distant camera uses a Schwarzschild vacuum and a thin emitting disk between 3 and 15 horizon radii. A fourth-order Runge–Kutta table samples 2,048 impact parameters and resolves up to three disk crossings per ray. WebGL2 and the lower-detail Canvas path share this geometry. The star field, gas and bloom are synthetic. The gas has circular velocities with a bolometric fourth-power frequency weight. The camera omits emission-time delays. The selected ray follows an independent integration to escape or capture, with an analytic critical solution. The animated path marker reports progress along stored points.

The camera overlay includes the view's additional tilt. Saved gas measurements use the slider elevation so orbiting the camera leaves the replay unchanged. The beacon falls from rest at infinity, with the recording beginning at four horizon radii. Its distant clock subtracts the common travel time. Optional sound compares a 440 Hz onboard reference with the received tone, fading the latter out below 60 Hz. Sound is a mapping of the calculated frequency ratio.

**PRELIMINARY / EXPLORATORY · Echo search.** The [EXP-LP-032 extract](../public/data/genesis/spacetime-echoes.json) preserves the unified 10, 14 and 16-event cohorts for four filters. Every injection has 500 off-source trials. The limit interpolates the first 90% crossing of the running maximum. Trial counts use the nearest actual injection. In the 16-event thermal case, 355 of 500 at 12% exceeded the observed target statistic. A separate fluctuation at normalized delay 0.675 gave global p of 0.030 with optimal weights and 0.694 with equal weights. It lacked a repeating train.

The [11.8% comparison](../public/data/physics/black-holes.json) belongs to a separate EXP-LP-027A result. Interpreting it as an injected horizon amplitude is conditional. The four display strips evaluate a 512-bin Gaussian packet around a reference mode with successive spectral filtering, halves and sign reversals. Each strip centres its own local time window on the assumed return. The browser never joins the synthetic calculation to the detector search.

**ALGEBRAIC IDENTITY** covers the spatial and temporal coupling map in the stated action convention. **PROVEN (Lean 4)** applies only to the related declarations under their hypotheses. The guide gives exact declarations and source files at Foundation `b107e4a45491b6edac783beb133bed789a19843d`. Browser tests compare the metadata with the public registry. They establish neither a formal implementation proof nor an observational gravity result.

## Reproduction

From the repository root run the numerical checks and isolated browser checks.

```sh
node --test site/scripts/test_genesis_spacetime.mjs
node site/scripts/genesis_spacetime_qa.mjs
```

The Chrome fixture serves the source modules and local data in memory. It exercises four canvas sizes, point selection, forced Canvas fallback and WebGL context loss when available. The optional `--gallery` flag prints a contact sheet as a data URL.

The shipped summaries work without the Foundation checkout. Re-extraction requires the original inputs identified by path and SHA-256 in each extract. EXP-LP-023e supplies the reference hash for the DESI covariance. If the local cosmology cache is absent, pass the original `desi_dr2_bao_cov.txt` as a positional argument to the DESI extractor. The numerical suite skips only the corresponding source comparison when a required raw file is absent.

```sh
node site/scripts/genesis_spacetime_cdt.mjs
node site/scripts/genesis_spacetime_desi.mjs
node site/scripts/genesis_spacetime_echoes.mjs
```

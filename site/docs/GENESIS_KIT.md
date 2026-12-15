# Genesis · A world you can question

An open laboratory from Coherence Lattice. Unzip the whole folder. Open **Genesis.html** in a recent browser. The experiments, numerical tables, controls, equation reader, charts and Lean statements work locally. No account or installation is needed.

Try **Watch it grow**, or open **Vision.html** and choose a picture. In the laboratory, **Explore** opens all seven rooms. **Learn** offers a first question. **Compare** creates two copies with the same past. To run a prepared experiment, choose the fork at the top of **Controls**. Record your prediction before you press Play.

**Notebook** can save a JSON file containing the seed, starting conditions, interventions, notes and playback position. Download the file before leaving, especially on a shared machine. Local storage and speech synthesis depend on the browser. Keep private notes out of files you send to others. Web replay links, external repositories and further courses need a connection and the corresponding published revision.

Open **Film.html** to watch the short with captions. Pause and choose **Open this moment** to enter the simulation. The lab supplies the camera. The time in the movie and the time in the simulation are independent.

**Send a moving picture** in Notebook exports an animated WebP when the browser has a WebP encoder. The original includes both trials of a comparison, their recorded interventions and the exact tick of each frame. It omits notebook names and notes. **Open JSON or WebP** resumes the original at the first frame. A messaging service can remove the embedded recipe by converting the picture. Keep the original file.

## For a research partner or an agent

Read `public/data/genesis.json`. It contains each question, the available control settings, measurement definitions, status, limits, source links and a runnable starting point. Within this folder, a path beginning with `/data/` is under `public` and a path beginning with `/js/` is under `src`.

From the unzipped directory, use Node 22 or newer. There are no additional packages to install.

```sh
node scripts/genesis_check.mjs
node scripts/genesis_run.mjs list
node scripts/genesis_run.mjs frame 34.25
node scripts/genesis_run.mjs url '/genesis/?scene=bond-clock&pair=1&tick=516'
node scripts/genesis_run.mjs describe witness
node scripts/genesis_run.mjs pair witness --tick 73
node scripts/genesis_run.mjs pair collision --tick 600 --every 5 --csv
node scripts/genesis_run.mjs walk twist 4
node scripts/genesis_run.mjs pair soup --tick 175
node scripts/genesis_soup_exact.mjs
node scripts/genesis_run.mjs url '/genesis/?scene=exclusion&run=Li24live&view=settling&tick=132'
node scripts/genesis_run.mjs walk matter 7
node scripts/genesis_run.mjs pair bond-clock --tick 516
node scripts/genesis_run.mjs pair compass --tick 430
node scripts/genesis_run.mjs pair frontier --tick 64
```

The `frame` command accepts seconds into the film. Try 34.25 to measure the estuary at tick 790. With `url` you can give a research partner the exact link from **Copy replay link**, including its fragment. Quote it so the shell leaves the link intact. The runner reads the recipe without making any network requests. At a field trip stop, `url` measures the opening tick and `walk` measures the closing tick.

To replay a saved experiment or sweep, replace the example filenames with your downloads.

```sh
node scripts/genesis_run.mjs replay trial.json
node scripts/genesis_run.mjs replay original.webp
node scripts/genesis_run.mjs replay trial.json --every 1 --csv
node scripts/genesis_run.mjs sweep sweep.json
```

Replaying an original WebP in Node reports the last pictured tick. A paired JSON has reference A and trial B. At the reset at tick 72 in `witness`, the hands match. Predict what a new impulse will do at tick 73. Check the two readings, then describe which feature each control removes. In `collision`, compare the late channels with equal starting energy and a half-cycle change of phase. A blank result means the detector has yet to see an exit.

For a new question, start with a single intervention. Give the two arms a common seed and identical incoming signals. Record the build fingerprint, runtime, initial settings, event order and unit of each outcome. Preserve the original trials and failed comparisons. Choose the tolerance and controls before testing. Beware of double counting a recorded experiment merely by replaying it with different seeds.

## What is in this kit

- The browser app contains a local copy of its assets. WebGL 2 improves several views. The numerical models run independently of the graphics and have software drawing alternatives.
- `src/js/genesis` holds the simulation and presentation code. Read the instrument notes in `docs`. The runner uses the same model code. Source edits do not automatically change the standalone HTML.
- The extra scripts in `scripts` beside the checker and runner are source references for the methods. Rebuilding the research data, tests, website, film or print edition requires the full checkout and the tools listed in the instrument notes.
- `public/data/genesis` holds extracts, pinned provenance, local Lean sources and a record of formal checks. Proofs apply under their stated assumptions. A complete recheck needs the matching external Lean repositories and toolchain.
- `Film.html` uses the MP4, transcript and captions in `public/media/genesis`. Its shot list preserves skipped and repeated ticks.
- `Vision.html` opens the experiments locally. `public/output/pdf/Genesis.pdf` is the print edition. Its links go to the public site.
- `SHA256SUMS` and the checker verify the included files and exercise the models. The checker is a small sanity check, separate from the research teams’ validation.

All simulated and replayed examples here are **PRELIMINARY / EXPLORATORY** unless an individual formal statement is explicitly marked **PROVEN (Lean 4)**. The proposed continuity from fundamental physics to intelligence remains a **HYPOTHESIS**. The lessons show where one model actually passes state into another, where a comparison uses data from a different calculation, and where the connection remains open.

In `soup`, two directions trace threads through the same field. Check whether a fold leaves every vortex in place today, then let the copies run. The second calculation in `walk twist 4` folds just once. The separate `genesis_soup_exact.mjs` check uses exact integer predicates on two selected snapshots. Its result concerns those snapshots only. See the numerical comparisons in `docs/GENESIS_SOUP.md`.

## Sources and credit

Coherence Lattice · Michael Sharpe, Project 89 and contributors. The source repository is [project-89/coherence-lattice](https://github.com/project-89/coherence-lattice). See LICENSE, the bundled third-party notices, source credits in the data and the individual experiment notes. Retain the attribution and the limitations when sharing a result.

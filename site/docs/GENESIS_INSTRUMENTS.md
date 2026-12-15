# Adding a Genesis instrument

Start with a question the visitor can answer by changing one thing. In [the second wave](../src/js/genesis/world/witness.js), a hand can be back in the same place after two different histories. The visitor changes what survives the reset. A one-step comparison makes the question testable.

## From question to model

1. Identify the observation, its unit, a relevant null control, a counterexample and a point where the calculation should refuse a conclusion. Describe what you supplied. If a result is still exploratory, say so. Label frozen couplings as controls. A live substrate updates its links.
2. Locate the governing Lean statements. Give every reference a fully qualified theorem name, source path, repository and immutable revision. Put any new exhibit proofs in `public/data/genesis/`. Record every assumption you use when connecting a theorem to a numerical calculation. If there is no theorem for this task, leave the proof list empty.
3. Write a plain JavaScript module in `src/js/genesis/`. Its imports must work in Node, a browser and the research worker. Keep top-level initialization free of network or DOM access. Use the shared [data reader](../src/js/genesis/matter/physics.js) inside an asynchronous `prepare()` for static JSON. Only use redistributable extracts. Supply source hashes and a repeatable extraction command.
4. Export a default array of instruments. Register them in [atlas.js](../src/js/genesis/atlas.js) and include an entry in its source map if the lab name differs from the directory. Give each a comparison in [pairs.js](../src/js/genesis/pairs.js) and a stop in [walks.js](../src/js/genesis/walks.js). A stop must run independently and show readings from the resulting trial. Keep story, score and starting tape together.
5. Verify a single trial, its control, intermediate reads and the boundary of the claim. Test a counterexample as carefully as the successful case. Add numerical tests under `scripts/test_genesis_*.mjs`. Compare against a second calculation where possible.

## What the interpreter expects

Use a stable lower-case `id` and a short title, question and lead. The source is the authoritative schema. [The bond](../src/js/genesis/bond/index.js) illustrates the complete contract. Labels distinguish a live `model`, a `replay` of data, a `hybrid` or a `reference` calculation.

- `rate` is a playback target. `end` is the last available integer tick, inclusive. Omit it for a model that can continue. `views` lists pairs of identifier and label. Display choices should not enter the integrator.
- `controls` holds entries with id, label, value and help. A numeric control also has min, max and step. A string has a list of value and label pairs in options. A Boolean is a switch. Mark settings requiring a new initial state with `restart:true`. Mark specialist settings with `advanced:true`.
- `actions` defines named interventions. A function `available(state, params)` can narrow when a button is shown. An instrument must still handle a recorded intervention at the specified tick. A `point` explanation enables clicks and keyboard input.
- `presets` describes starting conditions and optional scheduled stimuli. Include instructions and what to notice. `steps` leads with what the user should try. `science` records the principle, clickable equations, method, limits, open question, proofs, sources and course links.
- `init(params, seed, carry)` returns a fresh structured-cloneable state. `step(state, params)` advances one tick synchronously. `event(state, params, event)` applies one intervention. Use seeded randomness exclusively. The clock starts at zero and the engine applies events in file order after each step. At tick zero they follow initialization. For a live control, the engine has already changed the value before calling the event hook.
- `measure(state, params)` returns numbers, with null for unavailable measurements. Use the same keys and ordering in `metrics`. Each entry holds the display name, unit, number of decimal places and operational definition. Optional `probe` describes a reading. `rows` can return columns and rows for an additional table. Test all reads for purity.
- `contact` exports an optional input for other experiments. Restrict `accepts` to signals the instrument actually uses. Explain the frame, lost information and supplied initial conditions in [transfers.js](../src/js/genesis/transfers.js). An illustrative calibration is a hypothesis.
- `renderer(canvas)` returns a `draw(state, params, frame)` method. Optional `renderers` maps individual views to alternative factories. Respect width, height and device pixel ratio. Never advance the model during painting. Do not cache by tick alone. A branch can have different values at the same instant. Supply a Canvas fallback for WebGL and clean up buffers and contexts in `destroy()`.
- A renderer’s optional `pick(x,y,frame)` maps display coordinates to a recorded input in the unit square, or returns null. Inputs are measured from the upper left. A camera change after recording must preserve the meaning of the input. `sound` can return signed pan, frequency and amplitude as `{pan,hz,level}` for up to six sine voices. Label any conversion to audible frequencies.

## A clickable symbol

```js
const equation = {
  tex: String.raw`[[rate|\dot\theta]]=[[speed|\omega]]`,
  terms: {
    rate: ['Phase velocity', 'theta dot', 'The rate at which the hand turns.', 'state'],
    speed: ['Free speed', 'omega', 'How quickly it turns without neighbours.', 'param']
  },
  note: 'Watch a single hand before a second one joins it.'
};
```

Each term carries its spoken form as well as its mathematical role. Use `state`, `param`, `struct` or `op`. The browser supplies accessible buttons for the same terms. Use [the worksheet](../src/js/genesis/workbook.js) as a pattern for detached algebra, where a change of variables should leave the running experiment alone.

## Before publishing

Run the build, tests and browser checks in [the laboratory guide](GENESIS.md). Confirm the field can be read in portrait and landscape, with WebGL disabled and with motion reduced. Verify a saved file in the offline kit. The kit is generated from source. Changes to a JS file inside an unzipped copy affect the runner but will not rebuild the embedded HTML.

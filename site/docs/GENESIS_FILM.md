# Genesis film camera

Render the laboratory's own instruments to MP4, one frame at a time. A 39-second short follows the first clock into a field, returns to its ring and flowers, and cuts to other experiments along the way. Each clip has a reproducible trial recipe and a list of the exact ticks shown.

## A link seen from two sides

```sh
node scripts/genesis_film.mjs url '/genesis/?scene=soup&view=threads' --orbit 180 --to 175 --seconds 12 --out qa/artifacts/genesis-film/Two-threads.mp4
```

The camera starts half a turn away and ends at the chosen angle. For any view with orbit controls, `--orbit` takes degrees and changes the camera only. The pitch of each voice follows how many loops the selected direction has. Direct 2 names the actual input field. See [what changes with the step size](GENESIS_SOUP.md).

## Make the short

Run these commands from a checkout with the site's existing Node dependencies, a Chrome installation supported by `qa/lib/browser.mjs`, and local `ffmpeg` and `ffprobe` executables on PATH. FFmpeg needs the PNG decoder, libx264 and, for sound, the AAC encoder. Set `CHROME_PATH` to choose a browser.

```sh
cd site
node scripts/genesis_film.mjs trailer
```

The default output is **`qa/artifacts/genesis-film/Genesis.mp4`**, 1920 × 1080 at 30 frames per second with stereo sound. The directory is ignored by Git and separate from the published `dist/` tree. This optional command reads source files directly and has no role in the site build. It uses local Newsreader, Inter and IBM Plex Mono files. Chrome requests are intercepted locally. A URL argument is parsed for its recipe and never visited.

For a quick rehearsal, choose a smaller image and fewer frames. The command refuses to overwrite an existing film, cue sheet or checksum file.

```sh
node scripts/genesis_film.mjs trailer --size 960x540 --fps 6 --out qa/artifacts/genesis-film/rehearsal.mp4
```

## Film one experiment

Download a JSON file from Notebook. The camera accepts a notebook record, including a split comparison, or a bare trial tape. Replace `notebook.json` with your file. All commands below run from `site/`.

```sh
node scripts/genesis_film.mjs trial notebook.json --out qa/artifacts/genesis-film/replay.mp4
node scripts/genesis_film.mjs url '/genesis/?scene=compass&pair=1&view=flight' --to 430 --seconds 14.5 --out qa/artifacts/genesis-film/Energy-and-force.mp4
node scripts/genesis_film.mjs scene origin --preset 8 --to 96 --seconds 5
node scripts/genesis_film.mjs scene collision --pair --view volume --to 414 --seconds 9
node scripts/genesis_film.mjs scene frontier --set boundary=safe --set span=68 --to 40 --seed 89
node scripts/genesis_film.mjs url '/genesis/?scene=horizon&preset=1&tick=42' --clean --silent
node scripts/genesis_film.mjs url '/genesis/?path=first&stop=9' --out qa/artifacts/genesis-film/day-two.mp4
node scripts/genesis_film.mjs --help
```

- **Source.** Scene and URL presets are zero-based. Guided stops are one-based. Shared `#trial=` links use the notebook playback rule. Offline `#scene=` links work too. Quote the full URL in a shell.
- **Timing.** A saved trial plays from tick zero to its saved cursor, using the recorded horizon when the cursor is zero. A guided stop supplies its own bounds. A scene starts at zero and a scene URL starts at its linked tick. With no later endpoint the camera takes six seconds of model time, capped at the instrument's end.
- **Editing.** Set inclusive bounds with `--from N --to N`. Use `--seconds S` to fit that span into a chosen duration, or to set the length when there is no later endpoint. The default pace comes from the instrument or guided stop. Frame counts round to whole frames. The first and last ticks are included. Intermediate frames use the nearest integer tick. Fast passages skip displayed ticks and slow passages repeat them. The engine integrates every intervening step.
- **Image.** Use `--size WIDTHxHEIGHT` with even dimensions and `--fps N` for integer output rates. The camera uses the saved view and camera pose unless a new `--view` is supplied. A split places reference A on the left and trial B on the right. Both advance together, sharing the instrument's scale where supported. Only a verified prepared pair receives its named control labels. An edited split receives generic A and B labels.
- **Clean field.** `--clean` removes the film's captions, labels and title cards. The instrument keeps its own scientific markings, such as the electron cloud scale bar. In the trailer, camera moves and cuts remain.
- **Sound.** A single experiment uses its instrument's sine tones when available. Split voices lean toward their side of the image. The trailer adds an original score. `--tones` isolates the sonification and `--silent` removes the audio track. Voices use the same frequency, gain and stereo targets and smoothing times as the stage, sampled at the displayed ticks. The music is illustrative.
- **Output.** `--out FILE.mp4` resolves from the current directory. By default a single clip uses its instrument ID as the file stem. The camera streams lossless PNG frames to FFmpeg and checks the resulting H.264, YUV 4:2:0 video with FFprobe. Audio, when present, is stereo AAC at 48 kHz.

## Prepare the web edition

The small copy in `public/media/genesis/` is the one served by the site. Only the film, its English captions and a public chapter list ship. The two optional scripts and large masters stay out of the build.

To reproduce this edition from a fresh checkout, run the following from `site/`. The second command writes a private preview next to the master.

```sh
node scripts/genesis_film.mjs trailer --out qa/artifacts/genesis-film/Genesis-final.mp4
node scripts/genesis_film_release.mjs qa/artifacts/genesis-film/Genesis-final.mp4 --out qa/artifacts/genesis-film/web
```

The release script checks the master against its cue sheet, reconstructs the scene links and encodes the original frames at 1280 × 720. Two x264 passes share the available bits across the film. A keyframe at each chapter lets a viewer jump to any demonstration. The camera keeps 30 fps and stereo AAC. Only a verified release no bigger than 6 MiB reaches the output directory.

- `film.mp4` contains the 39-second film with the original score and instrument voices.
- `film.vtt` describes the onscreen text, sounds and movement. Two captions in the garden start at the valve decision and the later feedback tick.
- `film.json` contains the title, description, audio credit, generation notes and SHA-256 digests of the master, public video and captions. Each cue gives a time span in seconds, inclusive model ticks, accessible description and a link to open the experiment at its first displayed tick. The ending time belongs to the next cue. For a paused frame, look up `ticks[frame - firstFrame]` and substitute that tick in the link. Interactive links open the normal laboratory camera.

To intentionally replace the three site assets, run the release command without `--out` and add `--replace`. Check the staged preview and its links first. The command leaves the master intact.

## Reading the trailer

The opening, ocean, listening ring and Estuary continue **one** `origin` trial. Its programmed growth adds the second clock at tick 53, opens the large field at 361, connects the ring at 475 and plants the flowers at 608. The film jumps forward within that trial. It also makes direct cuts to separate instruments. Each new experiment brings its own rules.

| Time in the 30 fps film | View | What the image shows |
| --- | --- | --- |
| 0–9.5 s | Origins | One clock, coupled clocks and a field drawn from phases. The surrounding clocks and waves are supplied. |
| 9.5–12.5 s | Frontier | A tile repeats beyond the frame. Gold follows a disturbance. The expanding outline marks the region calculated separately. |
| 12.5–16.5 s | Black hole | Light paths in the Schwarzschild reference model. The disk and star field are illustrative. |
| 16.5–20.5 s | Collision | A collinear hydrogen exchange simulation with an interpolated electron density from calculated data. |
| 20.5–24 s | Tide pool | Model swimmers sense the water and leave wakes. |
| 24–27.5 s | Two histories | A common probe tests two gardens. At tick 52 the learned links trade places. |
| 27.5–30.5 s | Origins | The added ring feels the original sheet. |
| 30.5–35.5 s | Estuary | Sun and rain drive the ring. A valve sends water before gold reveals the day's demand. Feedback and the watering task are supplied. |
| 35.5–39 s | Phase bells | A separate receiving ring responds to decaying signals. |

**PRELIMINARY / EXPLORATORY.** These visualizations combine interactive models, reference calculations and calculated data. The swimmer and memory models do not establish biological life, general intelligence or subjective experience. The black hole is independent of the lattice. One simulated collision gives no experimental yield.

## Verify and reuse a clip

Each MP4 has a sibling `.cues.json` and `.sha256`. To verify both files on macOS, run the following inside the output directory. Linux users can use `sha256sum -c Genesis.sha256`.

```sh
shasum -a 256 -c Genesis.sha256
```

The `genesis.film/1` sheet records video settings, stream checks, the MP4 digest, tool versions and SHA-256 hashes of the local sources, data and fonts used. Each shot includes its zero-based first frame, tick list, title, scientific limits, camera motion, surface and validated notebook `row`. Extract a row to replay its underlying experiment. To film just the garden interval shown here, run these commands from `site/`.

```sh
node -e "const q=require('./qa/artifacts/genesis-film/Genesis.cues.json'); process.stdout.write(JSON.stringify(q.shots.find(s=>s.row.view==='estuary').row))" > qa/artifacts/genesis-film/garden.json
node scripts/genesis_film.mjs trial qa/artifacts/genesis-film/garden.json --from 728 --to 811 --seconds 5 --clean --out qa/artifacts/genesis-film/garden.mp4
```

Only model inputs and public instrument descriptions enter the replay record. Notebook titles, notes, keys, workstation paths and original URL strings are excluded. Review the controls, seed, transferred state and event coordinates before sharing a sheet. The hashes identify the exported bytes. Graphics drivers, browser versions and encoders can change those bytes on another computer. Use the experiment's numerical measurements for scientific comparison.

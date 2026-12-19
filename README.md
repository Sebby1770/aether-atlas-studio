# Aether Atlas Studio

Turn a phrase into a star chart, then play the chart as music. The same seed and settings reproduce the same sky and opening melody. Play it as written, mix two constellations or draw a new melody star by star.

**[Download Sky Concert](https://github.com/Sebby1770/aether-atlas-studio/raw/refs/heads/main/docs/sky-concert.html)** · Open the downloaded HTML in a browser, press **Play concert** or tap a star. The whole performance runs offline.

![Sky Concert opens on Violet Current, one of five playable worlds with rings, a twelve-star melody and a synchronized audio transport](docs/concert.jpg)

## Sky Concert

Five fictional worlds form a 75-second stereo concert. Each movement draws its twelve brightest stars from the same Python engine as the full editor. The first pass plays their melody. On the second pass, a lower voice answers from the opposite side of the stereo field. The browser shades each planet, builds its rings and synthesizes both voices from scratch.

- **Explore.** Select a movement or drag the timeline. Tap a star to start from its note. Tab to the stars, move between them with the left and right arrows and press Enter to play. Away from the stars and sliders, the arrow keys change movements. The motion control respects your system preference.
- **Remix.** Change the order and set a tempo from 60 to 144 BPM. Choose Glass, Harp or Halo for each world. Orbit follows the stars clockwise, Weave alternates between opposite sides, and Mass starts with the heaviest stars. Apply the remix to return to the beginning.
- **Keep or share.** Save the complete interactive HTML or a 16-bit, 32 kHz stereo WAV. Share links preserve the arrangement in the URL fragment. Links to a file or local server need the same local path or server, so send the HTML itself to a friend.
- **Edit a movement.** When running Studio locally, open **Concert** and choose **Save concert → Open this movement in Studio**. The original twelve-star route, tempo, key, scale and instrument reopen in the score editor. The answering voice belongs to the concert arrangement.

### Build the standalone player

```bash
python3 -m aether_atlas.concert --output dist/index.html
```

Open `dist/index.html` directly or host that one file under any static URL. It contains the five curated fields and the complete player, with no network requests or third-party runtime. The Python editor below supports arbitrary seeds, gallery management and the full API.

After changing the concert or shared music code, refresh the download with `python3 -m aether_atlas.concert --output docs/sky-concert.html`. The [build workflow](.github/workflows/pages.yml) runs both test suites on pushes to main and pull requests, then compares that download with a fresh build. To publish the player, configure GitHub Pages to use GitHub Actions and manually run **Test and build Sky Concert** from main with **Publish Sky Concert to GitHub Pages** checked. The deployment artifact contains only the generated player.

## Studio

![Violet Current, a gold and indigo star chart generated from Midnight Relay, with the Compose controls open](docs/studio.jpg)

The project uses only the Python standard library on the backend and plain HTML/CSS/JavaScript on the frontend.

### Run

```bash
python3 app.py
```

Open the URL printed in the terminal. The default is:

```text
http://127.0.0.1:8765
```

### Play the stars

Choose **Play sky** or press **P**. A point of light follows a twelve-note orbit, time-locked to the audio loop. The piano roll and outer compass show the same beat. Open **Score** to edit quietly before starting playback.

![The Score tab traces an editable star sequence across the chart with a synchronized piano roll](docs/score.jpg)

- **Compose a loop.** Choose **Clear** and tap stars in the order you want to hear them. The star list and **+ Add** offer a keyboard alternative. A loop holds up to 24 beats. Repeating a star repeats its pitch.
- **Explore the mapping.** Vertical position sets pitch over two octaves. Horizontal position places the sound in stereo. Radius controls attack strength and mass controls decay. Try **Weave** to alternate between opposite sides of the chart.
- **Edit the phrasing.** Select a beat to move or remove it. Use the arrow keys on the piano roll, then Backspace to delete. Undo and redo retain up to 50 score edits. Choose a key, one of six scales, a tempo from 48 to 180 BPM, and a Glass, Harp or Halo sound.
- **Share the performance.** Copy the score URL while the editor is open. Recipients choose when to start playback. Save keeps the latest score for each map. Export separate JSON files or URLs to keep several arrangements of the same sky.
- **Take it into a music app.** WAV exports a single seamless stereo loop at 32 kHz, 16-bit PCM. MIDI exports note timing, tempo, velocity, stereo pan and an instrument program. The receiving synthesizer supplies the sound. With a score playing, supported WebM recordings also include its audio.

Try [Violet Current at 90 BPM](http://127.0.0.1:8765/?seed=Midnight+Relay&mood=umbra&density=118&score=90.52.major.glass.93.117.70.52.31.73.34.8.58.24.82.69) on the default server. Press **Play loop** for an eight-second circuit in E major.

### Make a chart

1. **Map** opens on *Violet Current*. Enter a phrase and choose **Generate map**, or shuffle for a different seed. Use the arrow keys to browse palettes. Adjust the sliders or open **Remix & blend** for a second palette and seed.
2. **Stars** lists the twelve brightest stars. Select one to inspect its position, spectral class and cluster. In sphere mode the atlas rotates to center that star. The compass and star positions describe a fictional sky.
3. Use **Map layers** at the bottom right to hide the constellation, star names, compass, minor links, orbits or nebula. Scrub the phase to pause at a frame. A reduced-motion preference starts the map paused.
4. **Save** keeps the generation settings on the server. Look up a title, phrase, checksum or six-character code in **Library**. Undo and redo keep up to 30 field changes in memory until the page reloads.

### Keep or share your work

- **Share** copies the map URL with the seed, field settings, layer visibility, sphere orientation and color vision setting. A localhost link only works on a computer running the studio at that address. URLs include your seed text.
- **Export** offers the canvas PNG, 2× and 4× PNG posters, simplified vector SVG, field JSON and WebM videos in supported browsers. SVG includes the projected stars and visible connections, with optional labels. Choose PNG for the nebula and compass.
- **Library → Import JSON** opens an individual field export up to 2 MiB, including exports from the earlier studio. Use JSON to exchange custom geometry or independent two-payload remixes. Gallery exports contain metadata for the 24 most recent maps.
- Gallery data lives in `data/gallery.json` and is shared by everyone using that server. Older saves lack some parameters, so the studio infers their settings when possible. Local seed history stays in browser storage.

### Docker

```bash
docker build -t aether-atlas-studio .
docker run --rm -p 8765:8765 aether-atlas-studio
```

## Generate Field JSON

```bash
python3 -m aether_atlas.field "copper bloom relay" --mood ember --density 150 --layers 3 --symmetry 1
python3 -m aether_atlas.field "alpha" --remix-with "beta" --mix 0.5 --mood aurora --mood-b ember --blend 0.4
python3 -m aether_atlas.field "ion lattice" --mood ion --physics lattice --json-clusters
```

## API

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/field` | GET | Generate field from query params |
| `/api/field` | POST | Generate field from JSON body |
| `/api/batch` | POST | Generate multiple fields from a seed list |
| `/api/evolve` | GET | Evolve a seed over N generations |
| `/api/remix` | POST | Combine two seed payloads with a mix ratio |
| `/api/lore` | GET | Quick lore lookup for a seed |
| `/api/search` | GET | Search gallery and presets by seed/checksum/code |
| `/api/mood-suggest` | GET | Suggest mood from local hour |
| `/api/presets` | GET | List built-in seed presets |
| `/api/gallery` | GET | Return last 24 saved constellations |
| `/api/gallery/{code}` | GET | Lookup gallery entry by 6-char share code |
| `/api/gallery/{code}` | DELETE | Remove one gallery save |
| `/api/gallery/save` | POST | Save current field metadata |
| `/api/gallery/export` | GET | Download the gallery JSON file |
| `/api/validate` | POST | Validate atlas structure, geometry, indices and colors |
| `/api/identicon` | GET | Compact 5×5 identicon SVG for seed + mood |
| `/api/audio-map` | GET | Deterministic soundtrack map (bpm, root_hz, intervals) |
| `/api/palettes` | GET | Palettes, optionally CVD-transformed (`cvd` = none, deuteranopia, protanopia, tritanopia) |
| `/api/sky-catalog` | GET | Eight IAU-inspired asterism polylines in 0–1 space |
| `/api/health` | GET | `{ok, version: "5.0", uptime_s}` |

### Field responses

The generator builds a minimum spanning tree over the named stars. Longer edges can pass through additional, unnamed stars. Each entry of `paths` is an ordered list of node IDs. The finer `links` network is separate and determines cluster membership.

`/api/field` returns an unrounded `recipe` object. Submit it directly to the same endpoint to regenerate a map, including the original density before mirroring. `/api/remix` instead returns the two input payloads and ratio under `remix`. The `generated_at` timestamp changes with every request.

The `score` object stores the ordered node IDs in `route`, the MIDI root note in `key` (48–59), `bpm`, `scale` and `voice`. The browser encodes a shared sequence as `bpm.key.scale.voice.id.id…` in the URL. Only the browser interprets that URL parameter. The generator returns the default orbit for each field. Imported JSON and gallery entries can carry an edited score.

### Field query parameters

| Param | Description |
|-------|-------------|
| `seed` | Primary seed phrase |
| `mood` | Primary mood palette |
| `mood_b` | Secondary mood for blending |
| `blend` | Mood blend ratio 0–1 |
| `remix_with` | Second seed to remix with |
| `mix` | Seed remix ratio 0–1 |
| `density` | Glyph count (48–220) |
| `turbulence` | Motion turbulence 0.05–1 |
| `gravity` | Center pull 0–1 |
| `layers` | Extra ring layers 0–6 |
| `symmetry` | Mirror mode 0–3 |
| `physics` | Motion layout: `drift` (default), `wells`, `flock`, `lattice` |

### Example POST body

```json
{
  "seed": "copper bloom relay",
  "mood": "nebula",
  "mood_b": "ember",
  "blend": 0.35,
  "remix_with": "velvet weather engine",
  "mix": 0.5,
  "density": 140,
  "turbulence": 0.65,
  "gravity": 0.5,
  "layers": 3,
  "symmetry": 1
}
```

### Example batch POST body

```json
{
  "seeds": ["alpha signal", "beta signal", "gamma signal"],
  "mood": "aurora",
  "density": 120,
  "turbulence": 0.65,
  "gravity": 0.5,
  "layers": 2,
  "symmetry": 0
}
```

### Example remix POST body

```json
{
  "a": { "seed": "alpha signal", "mood": "aurora", "density": 120 },
  "b": { "seed": "beta signal", "mood": "ember", "density": 120 },
  "mix": 0.5
}
```

### Example evolve lookup

```bash
curl "http://127.0.0.1:8765/api/evolve?seed=copper%20bloom%20relay&generations=5&mood=ember"
```

### Example search

```bash
curl "http://127.0.0.1:8765/api/search?q=copper"
curl "http://127.0.0.1:8765/api/gallery/ABC123"
```

### Example mood suggestion

```bash
curl "http://127.0.0.1:8765/api/mood-suggest?hour=19"
curl "http://127.0.0.1:8765/api/health"
curl "http://127.0.0.1:8765/api/palettes?cvd=deuteranopia"
curl "http://127.0.0.1:8765/api/sky-catalog"
curl "http://127.0.0.1:8765/api/identicon?seed=copper%20bloom%20relay&mood=magma"
curl "http://127.0.0.1:8765/api/audio-map?seed=copper%20bloom%20relay&mood=ion"
curl -X POST "http://127.0.0.1:8765/api/validate" -H "Content-Type: application/json" -d @field.json
curl "http://127.0.0.1:8765/api/gallery/export" -o gallery.json
curl -X DELETE "http://127.0.0.1:8765/api/gallery/ABC123"
```

## Test

```bash
python3 -m unittest discover -s tests -v
```

To check the concert build, sequencer, audio synthesis and file encoders, run the JavaScript tests with Node.js 20 or newer and Python available as `python3`.

```bash
node --test tests/*.cjs
```

## What Makes It Fun

- Deterministic procedural maps from any seed phrase
- **Celestial sphere** — orthographic 3D projection with drag-to-rotate yaw/pitch
- **Graph clusters** — greedy modularity communities with named legend colors
- **Spectral class & magnitude** — each glyph gets an OBAFGKM class and mass/r magnitude
- **Procedural score** — Web Audio oscillators from a seed-hashed audio map (coexists with Mic)
- **Video export** — MediaRecorder WebM capture at 3s or 8s
- **Command palette** — filterable studio commands via `K` or `⌘/Ctrl+K`
- **PWA** — installable, with a service worker caching static assets
- **Colorblind palettes** — deuteranopia, protanopia, and tritanopia transforms
- **Physics layouts** — drift (default geometry), gravity wells, flocking, or lattice
- **Identicon** — 5×5 seed mark in the HUD
- **Sky overlay** — faint IAU asterism polylines
- **JSON import/export** — download a field or validate-and-render a file
- **Seed evolution** — mutate seeds over generations ranked by fitness; pick from a 5-node family tree
- **Star catalog** — top 12 nodes get procedural star names; click to highlight on canvas
- **Poster export** — 2× and 4× PNG for print-ready posters
- **Seed remix** — blend two seeds with a mix slider
- **Mood blending** — crossfade between two palette moods
- **Time-of-day mood** — choose a palette for the local hour in Motion & effects
- **Constellation lore** — auto-generated stories in the HUD
- **Constellation search** — find gallery saves and presets by seed, checksum, or share code
- Twelve moods with palette previews: aurora, ember, tide, orchid, nebula, dusk, frost, signal, magma, ion, umbra, solar
- Mirror symmetry modes and layered orbital rings
- Animated canvas rendering with reactive pointer gravity
- **Gyroscope tilt** — mobile device orientation tilts the field perspective
- **Audio reactivity** — microphone modulates turbulence live
- **Compare mode** — split-screen two constellations side by side
- **Phase scrubber** — pause and scrub animation 0–360°
- **Particle trails** — faint glyph trail rendering
- Gallery of 24 saved constellations with 6-char share codes
- Glyph inspector, seed history, presets, and shareable URLs
- SVG + PNG + JSON + video export, fullscreen mode, and keyboard shortcuts
- No package install required

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Space` | Play or pause the map animation, or the loop in Score |
| `P` | Open the sequencer and play or pause the score |
| `⌘/Ctrl+Z` | Undo a map change or a score edit in Score |
| `⌘/Ctrl+Shift+Z` | Redo a map or score edit |
| Arrow keys | Move between tabs or palettes while focused |
| `Escape` | Dismiss a dialog, inspector or layer menu |
| `R` | Regenerate field |
| `S` | Save to gallery |
| `F` | Toggle fullscreen |
| `K` or `⌘/Ctrl+K` | Command palette |
| `3` | Toggle celestial sphere |
| `M` | Toggle procedural score |
| `V` | Record 3s video (`Shift+V` for 8s) |

## Project Structure

```text
aether-atlas-studio/
  app.py
  Dockerfile
  CHANGELOG.md
  aether_atlas/
    field.py
    concert.py
    concert.html
  docs/
    sky-concert.html (generated download)
  data/
    gallery.json (runtime, gitignored)
  static/
    index.html
    styles.css
    app.js
    chart.js
    concert.css
    concert.js
    concert-model.js
    planet.js
    music.js
    audio-worker.js
    sequencer.js
    manifest.json
    sw.js
    icon.svg
  tests/
    test_field.py
    test_server.py
    test_studio.py
    test_score.cjs
    test_concert.py
    test_concert.cjs
```

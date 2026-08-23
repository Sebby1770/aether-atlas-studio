# Aether Atlas Studio

Aether Atlas Studio is a Python-powered generative art lab. Type a seed phrase, tune the field, and it renders a living constellation map with deterministic geometry, animated orbital rings, signal arcs, and exportable snapshots.

The project uses only the Python standard library on the backend and plain HTML/CSS/JavaScript on the frontend.

## Run

```bash
python3 app.py
```

Open the URL printed in the terminal. The default is:

```text
http://127.0.0.1:8765
```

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
| `/api/validate` | POST | Check a field payload has nodes, links, and checksum |
| `/api/identicon` | GET | Compact 5×5 identicon SVG for seed + mood |
| `/api/audio-map` | GET | Deterministic soundtrack map (bpm, root_hz, intervals) |
| `/api/palettes` | GET | Palettes, optionally CVD-transformed (`cvd` = none, deuteranopia, protanopia, tritanopia) |
| `/api/sky-catalog` | GET | Eight IAU-inspired asterism polylines in 0–1 space |
| `/api/health` | GET | `{ok, version: "5.0", uptime_s}` |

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
- **Time-of-day mood** — dawn/day/dusk/night auto-suggests ember/aurora/dusk/nebula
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
| `Space` | Play / pause animation |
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
  data/
    gallery.json (runtime, gitignored)
  static/
    index.html
    styles.css
    app.js
    manifest.json
    sw.js
    icon.svg
  tests/
    test_field.py
    test_server.py
```
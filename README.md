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
```

## API

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/field` | GET | Generate field from query params |
| `/api/field` | POST | Generate field from JSON body |
| `/api/presets` | GET | List built-in seed presets |
| `/api/gallery` | GET | Return last 12 saved constellations |
| `/api/gallery/save` | POST | Save current field metadata |

### Example POST body

```json
{
  "seed": "copper bloom relay",
  "mood": "nebula",
  "density": 140,
  "turbulence": 0.65,
  "gravity": 0.5,
  "layers": 3,
  "symmetry": 1
}
```

## Test

```bash
python3 -m unittest discover -s tests -v
```

## What Makes It Fun

- Deterministic procedural maps from any seed phrase
- Eight moods with palette previews: aurora, ember, tide, orchid, nebula, dusk, frost, signal
- Mirror symmetry modes and layered orbital rings
- Animated canvas rendering with reactive pointer gravity
- Gallery of saved constellations with thumbnails
- Glyph inspector, seed history, presets, and shareable URLs
- SVG + PNG export, fullscreen mode, and keyboard shortcuts
- No package install required

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Space` | Play / pause animation |
| `R` | Regenerate field |
| `S` | Save to gallery |
| `F` | Toggle fullscreen |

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
  tests/
    test_field.py
    test_server.py
```
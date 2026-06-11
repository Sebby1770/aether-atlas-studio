# Aether Atlas Studio

Aether Atlas Studio is a tiny Python-powered generative art lab. Type a seed phrase, tune the field, and it renders a living constellation map with deterministic geometry, animated orbital rings, signal arcs, and exportable PNG snapshots.

The project uses only the Python standard library on the backend and plain HTML/CSS/JavaScript on the frontend.

## Run

```bash
python3 app.py
```

Open the URL printed in the terminal. The default is:

```text
http://127.0.0.1:8765
```

## Generate Field JSON

```bash
python3 -m aether_atlas.field "copper bloom relay" --mood ember --density 150
```

## Test

```bash
python3 -m unittest discover -s tests
```

## What Makes It Fun

- Deterministic procedural maps from any seed phrase
- Animated canvas rendering with reactive pointer gravity
- Python API endpoint at `/api/field`
- Defensive parsing for malformed API controls plus basic browser hardening headers
- No package install required
- Built-in PNG export

## Project Structure

```text
aether-atlas-studio/
  app.py
  aether_atlas/
    field.py
  static/
    index.html
    styles.css
    app.js
  tests/
    test_field.py
    test_server.py
```

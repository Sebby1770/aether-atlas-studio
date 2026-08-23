# Changelog

## 5.0.0 — 2026-08-23

### Added
- Four new moods: `magma`, `ion`, `umbra`, `solar`
- Deterministic graph clustering (greedy modularity) with per-node `cluster` ids and named `clusters`
- Stellar `magnitude` (from mass/r) and `spectral` class (`O,B,A,F,G,K,M`) on every node
- Identicon SVG helper and `GET /api/identicon`
- Deterministic audio map (`bpm`, `root_hz`, `intervals`, `lfo_hz`, `scale`) and `GET /api/audio-map`
- Opt-in physics layouts: `drift` (default, preserves geometry), `wells`, `flock`, `lattice`
- Colorblind palette transforms via `GET /api/palettes?cvd=`
- `POST /api/validate` for field JSON import
- Gallery capacity raised to 24; `GET /api/gallery/export` and `DELETE /api/gallery/{code}`
- Seed-independent IAU asterism overlay via `GET /api/sky-catalog`
- `GET /api/health` reporting `{ok, version: "5.0", uptime_s}`
- `Cross-Origin-Opener-Policy: same-origin` on all responses
- CLI `--physics` and `--json-clusters`
- 3D celestial sphere canvas mode with drag rotation
- Cluster coloring and star-panel legend
- Procedural Web Audio soundtrack (Score) that coexists with microphone reactivity
- MediaRecorder video export (3s / 8s WebM)
- Command palette (`K` / `⌘K`)
- PWA manifest + service worker
- Color vision and physics selects in the dock
- HUD identicon, sky overlay, JSON import/export, spectral inspector fields
- Keyboard shortcuts: `K`, `3`, `M`, `V`

### Changed
- Server version bumped to `AetherAtlas/5.0`
- Gallery limit increased from 12 to 24
- README updated for v5 APIs, shortcuts, and studio features

## 4.0.0 — 2026-07-05

### Added
- **Seed Evolution** — mutate seeds over N generations with fitness from stability/glyph count; family tree UI shows 5 evolved seeds
- **Poster Export** — high-DPI 2× and 4× PNG export for print-ready posters
- **Star Catalog** — procedural names for top 12 nodes; clickable sidebar list with canvas highlight
- **Batch Generate API** — `POST /api/batch` with `{ seeds: [...], mood }` returns an array of fields
- **Gallery Share Codes** — deterministic 6-character codes on save; `GET /api/gallery/{code}` lookup
- **Gyroscope Tilt** — device orientation tilts field perspective on mobile (Gyro toggle)
- **Time-of-Day Mood** — auto-suggest mood by local hour (dawn=ember, day=aurora, dusk=dusk, night=nebula)
- **Constellation Search** — search gallery and presets by seed substring, checksum, or share code
- `GET /api/evolve`, `GET /api/search`, and `GET /api/mood-suggest` endpoints
- Expanded field and server tests for v4 features

### Changed
- Server version bumped to `AetherAtlas/4.0`
- Permissions-Policy updated to allow accelerometer/gyroscope for mobile tilt
- README updated for v4 APIs and UI features

## 3.0.0 — 2026-07-05

### Added
- **Seed Remix** — blend two seeds with `remix_with` + `mix` (0–100%) parameters
- **Mood Blending** — blend two mood palettes with `mood_b` + `blend` parameters
- **Constellation Lore** — deterministic 2–3 sentence story per field (`lore` field), shown in HUD
- **Audio Reactivity** — microphone input via Web Audio API modulates turbulence in real time (Mic toggle)
- **Compare Mode** — split-screen two constellations with independent B-side controls
- **Animation Timeline Scrubber** — scrub animation phase 0–360°, pause at any frame
- **Particle Trails** — optional faint glyph trails rendering toggle
- `POST /api/remix` endpoint combining two seed payloads
- `GET /api/lore?seed=` quick lore lookup endpoint
- Expanded field and server tests for v3 features

### Changed
- Server version bumped to `AetherAtlas/3.0`
- Permissions-Policy updated to allow microphone for audio reactivity
- README updated for v3 APIs and UI features

## 2.0.0 — 2026-07-05

### Added
- Four new moods/palettes: `nebula`, `dusk`, `frost`, `signal`
- `layers` parameter for extra decorative ring layers
- `symmetry` parameter for mirror-mode field generation
- `POST /api/field` for JSON body generation
- `GET /api/presets` for built-in seed presets
- `GET /api/gallery` and `POST /api/gallery/save` for constellation gallery
- Security headers on all HTTP responses
- In-memory per-IP rate limiting (30 requests/minute)
- Glassmorphism control dock and constellation HUD UI redesign
- Seed history carousel (last 8 seeds via localStorage)
- Mood picker with palette preview swatches
- Animation controls: play/pause, speed slider, live turbulence tweak
- Constellation inspector panel for glyph details
- Gallery sidebar with mini-canvas thumbnails
- SVG and PNG export buttons
- Share seed URL button with query-string encoding
- Fullscreen mode with hover-reveal UI
- Keyboard shortcuts: Space, R, S, F
- Reduced motion support
- Expanded backend and server tests
- Dockerfile for container deployment

### Changed
- Server version bumped to `AetherAtlas/2.0`
- README updated for new APIs and UI features
# Changelog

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
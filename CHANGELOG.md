# Changelog

## Unreleased

- Added **Skyferry**, a six-island mail route game with an orbiting 3D camera, close-up town visits, custom airship colours, moving windmills and waterfalls, time-of-day lighting and chimes.
- Added capacity-aware cargo transfers, daily winds and deadlines, a route planner, priority controls, undo and a replay clock for parcel deliveries. Skyborne carries your glider and survey into the game and your service record into the film.
- Linked Skyferry from Studio and Deepfield. Added offline HTML saves, JPEG and CSV exports, reproducible builds and tests for the generator, ledger, replay and local server.

- Added **The Singing Sea**, a coral nursery with four procedural species, twelve planting sites, rotating currents and six habitat combinations. Animals from your dive visit compatible colonies. A guided planner, undo and reduced motion are available.
- Added a musical score based on the survey call, coral placement and visitors. Export a stereo WAV, a reef photograph or a portable interactive garden. The player runs offline and in the Deepfield mission hub.
- Linked the garden from Studio and the standalone landing survey. Added reproducible Python builds and tests for the ecology, planner, save format, audio and local server.

- Added **Moonfall**, a lunar settlement game with seven original 3D structures, 36 connected building sites, a four-shift forecast, eclipses, crop and mining bonuses, and a dawn transmission challenge.
- Linked outposts to the landing site, rover, Studio library and offline `#outpost` shortcut. Added orbit and overhead cameras, photo covers, JPEG export, crew and resource drafts, station reports and automated tests for 50 different starts.

- Added a six-wheel rover and a 440-metre basin at the Deepfield landing site. Steer manually, orbit the camera, follow a guided route or drive to a point on the radar.
- Added six procedural specimen studies, a musical transmitter challenge and a photo journal with standalone HTML export. Connected the atmospheric target and beacon melody to the expedition and added sample locations and field photos to landing reports.
- Added Studio and offline shortcuts via `#rover`, compact expedition drafts, a reduced-motion travel mode and route tests across 30 worlds.

- Added Deepfield, a procedural surface survey with movable receivers, three-range positioning, a landing challenge, terrain photography and report export.
- Connected the survey to the Studio library and the four-stage mission. Added offline packaging, automated build comparisons and tests for survey geometry, draft restoration and server delivery.

- Added **Planet Expeditions** on all five Sky Concert worlds, with a live terrain map, flyovers, keyboard and touch controls, and reduced motion.
- Added musical beacons, per-planet route editing, shareable routes, MIDI and WAV export, and PNG postcards. The standalone HTML keeps the concert and all five paths.
- Added the `--surface` option for generating a single-file player that opens at a chosen landing site.

- Added **Sky Concert**, a five-movement interactive performance with procedural planets, playable stars, synchronized stereo synthesis and a second voice on each return.
- Added arrangement editing, share links, standalone HTML and WAV downloads, and a path from the local player back to the Studio score editor.
- Added a reproducible single-file build, a checked-in offline edition and a manually gated Pages deployment workflow.

- Added **Play sky**, an editable 24-beat star sequencer with a synchronized chart, piano roll and audio clock. Each field starts with a deterministic 12-star orbit.
- Added local stereo synthesis in a web worker, MIDI and WAV downloads, score URLs, score-aware gallery and JSON round trips, and WebM recording with the playing score.

- Added a responsive chart studio with a seeded nebula, graduated compass, named-star paths, adjustable layers, star selection and field undo/redo.
- Added exact field recipes and path previews to gallery metadata. New URLs restore the selected map layers and sphere rotation.
- Made time-based palette suggestions opt-in. The initial map uses the Midnight Relay seed, Umbra palette and density 118.
- Accelerated link discovery and community detection using spatial cells and a priority queue. Remix generation skips redundant clustering.
- Fixed gallery restores for mirrored fields, remixes, blends and zero gravity. Ring and palette variations now receive distinct codes.
- Made gallery writes atomic, validated imported drawing data, bounded JSON bodies at 2 MiB and coalesced animation updates into one loop.
- Improved keyboard navigation, reduced-motion startup, paused redraws and high-resolution poster scaling.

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

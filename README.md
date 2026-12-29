# Aether Atlas Studio

Turn a phrase into a star chart, then play the chart as music. The same seed and settings reproduce the same sky and opening melody. Play it as written, mix two constellations or draw a new melody star by star.

## Skyferry · Run an island air service

**[Fly the Skyborne expedition](https://sebby1770.github.io/murmurarium/deepfield.html?view=sky)** · [Open the local game](http://127.0.0.1:8765/sky) · [Download the offline game](https://github.com/Sebby1770/aether-atlas-studio/raw/refs/heads/main/docs/sky.html)

![Five striped cargo airships on the first morning of the Vesper air service. The manifest predicts five deliveries and one late shipment.](docs/sky.jpg)

In **Connect**, take over the post after your glider flight. Route grain from Windmill Cay, watch rain tumble off Glass Falls and bring the last letters home to Port Sol. Your aircraft sets the fleet’s colour and affects its speed. Gold diamonds mark towns you surveyed. Departures there save 13 seconds. Turn on chimes to hear the five notes from your expedition.

1. **Plan the day.** Tap two islands or drag between them. Each link puts one ferry in service. Repeat the pair to get the ferry back. The dark labels show every town reachable from Port Sol. **Auto plan** replaces your routes with a workable network. Undo also reverses dispatches and day changes.
2. **Read the manifest.** Each ferry has room for two crates a day, shared across both directions. Orders book the fastest available path, including transfers, in list order. A crate takes no space if it would arrive late. Open an order to check its deadline, see each leg or put it first. The wind arrow points downwind. Times use flying seconds.
3. **Dispatch.** Link all six islands and deliver at least four orders. Follow each numbered crate from its home port with the replay slider. Choose **Make film** to send the routes, a photograph and your cumulative on-time percentage to the final chapter. The standalone game offers **Save game** instead.
4. **Try for a perfect streak.** Choose **Next day** to earn a sixth ferry. New winds and extra orders change the puzzle. Every day has a solution that delivers everything. Try using one town as a transfer hub and linking its busiest neighbours directly.

Use 1–6 to select ports, A to plan, D to dispatch or advance and Z to undo. Drag the sky or press the arrow keys to orbit. V takes you into the selected town, Home returns to the map and L cycles through day, dusk and night. Press F to overlay your recorded flight and follow the glider over surveyed towns. The standalone demo includes a practice circuit. M toggles chimes. P photographs the current view at 2400 × 1350.

Open **?** for reduced motion, a CSV of today’s manifest and a playable HTML save. Save before leaving a standalone game. The connected expedition keeps a draft automatically. Both save routes, cargo priorities and results. The camera, audio and undo history last for the current visit.

The model uses a fictional timetable and six procedural 3D miniatures. Build the standalone player with `python3 -m aether_atlas.sky --output docs/sky.html`. It runs without a server, network or third-party assets.

## The Singing Sea · Grow a musical reef

**[Play the expedition](https://sebby1770.github.io/murmurarium/deepfield.html?view=ocean)** · [Open the local nursery](http://127.0.0.1:8765/ocean) · [Download the standalone reef](https://github.com/Sebby1770/aether-atlas-studio/raw/refs/heads/main/docs/ocean.html)

![Six animals from the dive swimming over eight mature colonies at Nacre Reef](docs/reef.jpg)

Choose **Grow** after a dive to cultivate a reef beneath the ice. The nursery inherits your moon, survey depth, melody and photographed animals. A successful underwater song gives you two extra spores. The standalone demo includes all six animals.

1. Select a coral and tap a **+** on one of the twelve rocks. Hover over a rock or focus it with the arrow keys to see its neighbours. Solid lines show which colonies can form a pair. Dotted lines show other neighbours.
2. Choose **Next tide** twice. A bud matures in two tides, or just one if it matches the current. Each tide restores a spore and visitors provide up to two more. Tap a planted rock to inspect or prune it. Undo reverses both planting and tides.
3. Open **Visitors** to see which coral pairs attract your animals. Grow three mature colours and attract a visitor to unlock **Create book**. Each mature colour adds ten percentage points of diversity. Each distinct pair adds another ten. Discover all six pairs for 100%.
4. Try **Auto tend** to take one guided turn. On a full reef it can replace a colony. **Listen** plays the original five notes, followed by a stereo melody made from the twelve rocks. The number and position of the visitors change the ending.

Open **?** for **Save WAV**, **Save garden** and reduced motion. The interactive HTML keeps the colonies, survey melody and visiting species. It opens directly in a browser. **Photo** captures a wide view of the live garden. The book receives a separate composition that places each visitor in view. Keep a copy before leaving the standalone page. In the connected expedition, the mission log stores the colony layout and growth, spores and elapsed tides. Undo history only lasts for this visit.

All species and habitat rules are fictional. To reproduce the offline build, run `python3 -m aether_atlas.ocean --output docs/ocean.html`. The player uses inline scripts, procedural artwork and audio. It needs no network or third-party packages.

## Moonfall · Build a lunar outpost

**[Play with Studio running locally](http://127.0.0.1:8765/deepfield#outpost)** · [Download the complete offline expedition](https://github.com/Sebby1770/aether-atlas-studio/raw/refs/heads/main/docs/deepfield.html) · [Start a connected mission](https://sebby1770.github.io/murmurarium/deepfield.html)

![A seven-module settlement sending its first signal at dawn on Iona](docs/moonfall.jpg)

Get six settlers through the night and send a message home. Start in **Library → Build a lunar outpost**, append `#outpost` to the downloaded HTML file’s address, or choose **Build outpost** after landing. The rover’s **Outpost** button takes you to the same settlement.

### First night

1. Place a battery and a greenhouse. Each module needs an open hex next to the station. You can use the suggested site, or select another hex to move the hologram. Blue ice boosts crops, gold ridges boost solar power and orange seams boost mining.
2. Advance to noon, then dusk. The drill supplies alloy and four new crew fill the habitat. Build the relay before starting the dusk shift.
3. Open **Details** to check stored energy and meals. Advance through night to dawn. A successful relay lights up the sky. Keep the signal alive for three nights, then try a larger settlement on the 36-site grid.

Each game day has four one-hour shifts. The forecast accounts for daylight, eclipses, food, new arrivals and storage limits. A shortage evacuates two people. The hub always collects two alloy per shift. Select a module to recover its cost if the remaining structures stay connected and the crew still have beds. Undo works across builds, recycling and time advances.

The connected mission uses the moon’s orbital data to seed the landscape and eclipse schedule. Flight fuel and recovered beacons affect starting supplies. Mission drafts retain the layout and economy. **Photo** sets the report cover and offers a JPEG download. Reports include the occupied sites, net power, crew and station status. Photo selections and undo history last for this session. This is a fictional management game with compressed time.

| Action | Controls |
| --- | --- |
| Plan and build | Tap an open site or use arrow keys. Keys 1–6 select a module. Enter confirms when the grid has focus. |
| Manage shifts | Space advances time when the grid has focus. U undoes a move. |
| Inspect | Swipe sideways or press Q / E to rotate. Z zooms to a site. M toggles the overhead view. P takes a photo. |
| Adjust sound and motion | Open **?** for settings, building advice and local mission details. |

## Deepfield rover expedition

**[Drive the rover locally](http://127.0.0.1:8765/deepfield#rover)** · [Download the complete offline expedition](https://github.com/Sebby1770/aether-atlas-studio/raw/refs/heads/main/docs/deepfield.html)

![A six-wheel rover approaching a crystal on Amethyst Reach, with a ringed moon above the mountains](docs/rover.jpg)

Start at the transmitter with **Rover** in the Studio header or **Library → Drive the rover**. To earn your landing, start the survey instead and select **Explore by rover** after triangulating the signal. Both routes work offline in the downloaded file. Append `#rover` to its address to skip the survey.

1. **Scan the crystal.** The first site is within reach. Inspect its magnified structure, then choose **Drive to next**. Guidance brakes within scanning distance. Take the wheel at any time.
2. **Explore the basin.** Hold WASD, the arrow keys or the on-screen controls. Drag to orbit the camera. Tap the terrain to set a destination or a radar dot to select a site. Use [ and ] to switch sites and Space to drive, stop or scan. The guide under **?** includes sound and reduced-motion settings. Reduced motion skips guided travel.
3. **Wake the transmitter.** Scan six specimens within 32 metres. Return to the centre of the basin and repeat the five-note call on the numbered keys. A visible sequence lets you solve it with the sound off.
4. **Keep a fieldbook.** Press P to photograph the scene, then J to review finds, save individual JPEGs or download an illustrated offline HTML journal. It holds eight photos. Save it before leaving the page. The latest shot becomes the report cover. Without a rover photo the report uses the original landing image.

In [the connected mission](https://sebby1770.github.io/murmurarium/deepfield.html), the selected atmospheric molecule changes the mineral and terrain colours. The radio reply changes the resonator and the call you play. The report includes coordinates and observations for all recovered specimens. Compact mission drafts store the rover position and finds separately from the photos, which stay in this session. All readings and organisms are fictional.

## Deepfield surface survey

**[Play the connected expedition](https://sebby1770.github.io/murmurarium/deepfield.html)** · [Download the offline survey](https://github.com/Sebby1770/aether-atlas-studio/raw/refs/heads/main/docs/deepfield.html) · [Open a local survey](http://127.0.0.1:8765/deepfield)

![Aether Atlas ranging three receivers to locate a beacon on a fictional planet](docs/deepfield.jpg)

Track a radio beacon across a procedural mountain range. Drag the view, use the arrow controls to travel or tap a point to place your next receiver. Scan A, B and C to measure three ranges. Open the map to find the zone where the rings intersect, select its number and land. Moving the receivers changes your observations. Undo a scan to try another geometry.

The local Studio opens the survey from **Library**. The standalone HTML runs directly in a browser. Choose a system and candidate to generate repeatable terrain, then download a JSON report and a JPEG of the landing site. This is a simulated world with synthetic readings.

In the full mission, [StatLab](https://github.com/Sebby1770/statlab) selects the transit candidate, [Murmurarium](https://github.com/Sebby1770/murmurarium) decodes the beacon and this instrument locates the source. **Create story** sends the photograph, elevation and mapped locations to [Asteria Studio](https://github.com/Sebby1770/python-fantastic-website). Your survey is saved in the mission’s flight log.

Run `python3 -m aether_atlas.deepfield --output docs/deepfield.html` to regenerate the standalone survey. The build uses the standard library and local assets. The workflow compares the checked-in survey and concert with fresh builds.

## Sky Concert

**[Download Sky Concert and Planet Expeditions](https://github.com/Sebby1770/aether-atlas-studio/raw/refs/heads/main/docs/sky-concert.html)** · Open the HTML in a browser and select **Explore planet**. You can fly, compose, play and export entirely offline.

![Violet Current’s Amethyst Reach, with a ringed moon over the mountains and five connected musical beacons](docs/expedition.jpg)

## Planet Expeditions

Fly below the clouds of any of the five concert worlds. The first descent opens on a five-beacon route. Choose **Play route** to hear it as you fly over the valley, then select **Clear** and tap a river, a ridge and a summit to compose your own.

Each planet has a seeded 1,024 × 1,024 terrain. The renderer keeps the ground coordinate behind each visible pixel so you can place a beacon on the surface from any viewing angle. The map wraps at the edges. The fields, elevations and celestial views are fictional.

| Planet | Landing site | Direct link with Studio running locally |
| --- | --- | --- |
| Violet Current | Amethyst Reach | [Silver river and crystal shelves](http://127.0.0.1:8765/concert#surface=0) |
| Salt Lantern | Twin Sun Mesa | [Terraced mesas and salt lakes](http://127.0.0.1:8765/concert#surface=1) |
| Echo Atrium | Prism Fjord | [Glacial ridges and melt channels](http://127.0.0.1:8765/concert#surface=2) |
| Bloom Circuit | Coral Sound | [Rose lagoons and coral shoals](http://127.0.0.1:8765/concert#surface=3) |
| Glass Engine | Cobalt Rift | [Obsidian summits and luminous rifts](http://127.0.0.1:8765/concert#surface=4) |

- **Explore.** Drag to turn, hold the direction controls to fly, or tap the map to jump to a new position. Use + and − to change altitude. The crosshair button restores the landing view. The arrows beside the planet number switch worlds.
- **Compose.** Hover to inspect a location, tap to drop a beacon, or choose **Add beacon** at the crosshair. A route holds eight beacons. Choose any note to revisit it, then **Remove** to delete it. **Undo** reverses edits on the current planet. **Sample** restores its original route.
- **Listen.** Each beacon plays four beats in the current concert instrument and scale. Elevation and north–south position set pitch, east–west position controls stereo placement, and water gives a long sustain. Two stars from the concert answer on beats two and four. The camera follows the audio clock. Reduce motion for a fixed viewpoint.
- **Take it with you.** **Save route** offers an offline HTML edition with all five routes and the concert arrangement, a PNG postcard of the current view, a stereo WAV, MIDI and a share link. Links preserve the route coordinates, including intentional repeats and cleared paths. Send the HTML file when sharing outside a local server.
- **Return.** **Concert** restores the orbital view. If music was playing before descent, it resumes. Switch planets on the surface to return to a different movement.

With the terrain focused, W and S fly forward and back, A and D move sideways, and the arrow keys turn or tilt. Enter adds a beacon. Backspace removes the selected beacon. Space plays or pauses the flight. Home resets the view. Escape returns to the concert.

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

To start on the surface instead of in orbit, supply a zero-based planet number from 0 to 4.

```bash
python3 -m aether_atlas.concert --surface 0 --output dist/expedition.html
```

Open the generated HTML directly or host that one file under any static URL. It contains the five curated fields and the complete player, with no network requests or third-party runtime. The Python editor below supports arbitrary seeds, gallery management and the full API.

After changing the concert or shared music code, refresh the download with `python3 -m aether_atlas.concert --output docs/sky-concert.html`. The [build workflow](.github/workflows/pages.yml) runs both test suites on pushes to main and pull requests, then compares that download with a fresh build. To publish the player, configure GitHub Pages to use GitHub Actions and manually run **Test and build Sky Concert** from main with **Publish Sky Concert to GitHub Pages** checked. The deployment artifact contains Sky Concert, Deepfield, The Singing Sea and Skyferry as standalone HTML files.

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

To check the concert build, expeditions, Skyferry schedules, sequencer, audio synthesis and file encoders, run the JavaScript tests with Node.js 20 or newer and Python available as `python3`.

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
    sky.py
    sky.html
  docs/
    sky-concert.html (generated download)
    expedition.jpg
    sky.html (generated download)
    sky.jpg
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
    expedition.css
    expedition.js
    terrain-model.js
    landscape.js
    ports.css
    ports-model.js
    ports-islands.js
    ports-scene.js
    ports.js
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
    test_expedition.cjs
    test_ports.cjs
```

# Migration plan: Live Tracking → example 09

Move `windy-plugin-live-tracking` into `examples/09-live-tracking/`. Run it like the other examples (`npm run example09`, then load `https://localhost:9999/example09/plugin.js`), and switch it to real data by editing one config file. This file is a working document. The example's `README.md` replaces it at the end.

## Starting point

|                   | Live Tracking                                                       | Template                                              |
| ----------------- | ------------------------------------------------------------------- | ----------------------------------------------------- |
| Svelte            | 5.57 (runes, `componentApi: 4`)                                     | 4.2.20 (from `@windycom/plugin-devtools`)             |
| Build             | own `rollup.config.js`: swc for `.svelte.ts`, virtual KML/GPX modules | shared `rollup.config.js`, one entry per example (`CONFIG=exampleNN`) |
| Dev server        | serves `dist/` **and** `demo/` (demo data at `/demo-data/…`)        | serves `dist/` only                                   |
| Checks            | Vitest (14 test files), svelte-check, ESLint, Prettier              | none (no test, lint or typecheck scripts)             |
| Leaflet GL types  | `declarations/`                                                     | identical `declarations/`                             |

The source is about 3,000 lines without tests: 18 components, a runes store (`state.svelte.ts`), the map code (`map/index.svelte.ts`) and pure modules for parsers, search, formatting and geometry.

The Windy client mounts every plugin the Svelte 4 way (`new Plugin({ target })`, `onopen()`, `$destroy()`; `client/src/pluginSystem/SveltePlugin.ts`). Svelte 4 is therefore the native target, and the `componentApi: 4` compatibility layer goes away. The bundle should also get smaller, since about 80% of the current 103 KB is the Svelte 5 runtime plus that layer.

## Decision 1: Where the demo data lives

**Decided:** host it on Windy at `https://www.windy.com/img/windy-plugins/live-tracking-example/`, which is `public/img/windy-plugins/live-tracking-example/` in the client's images repo. Examples 01, 02, 03 and 05 already load their data from `windy-plugins/`.

- It is same-origin for a plugin running on windy.com, so CORS doesn't matter.
- It works both in dev and when the plugin is published.
- It needs no build changes, and the code fetches exactly as it would from a real API.
- The demo is a static snapshot, about 130 KB: competitors JSON, leaderboard JSON, 12 GPX tracks, an RSS feed, the course GPX, the map features KML, and SVG logos and photos.
- `examples/09-live-tracking/demo-data/` keeps a copy. It's the format reference for organizers and the source for the upload. Its layout mirrors the hosted folder, so uploading is a plain copy.
- The data files contain absolute URLs. Rewrite them to the hosted prefix: 10 photo URLs in `competitors.json` and 2 image URLs in `news.xml` now point at `https://127.0.0.1:9999/demo-data/…`.
- **Until the files are uploaded**, serve `demo-data/` locally for development:
    - Temporarily add it to `contentBase` in `rollup.config.js`. This change is not committed.
    - Point the config at `https://localhost:9999/…`.
    - Switch the config to the hosted URLs in the last step.

Rejected alternatives:

- Serving the data from the dev server permanently, which needs a shared config change and works only while `npm run example09` runs.
- Bundling it into the plugin, which bloats the bundle and runs a different code path than real data.

## Decision 2: Course GPX and map features KML

**Decided:** both become optional URLs in the config (`sources.course`, `sources.mapFeatures`). Today a Rollup plugin builds them into the plugin as virtual modules.

- They load once on open, through the same fetch and `DOMParser` path as the other data, and are hosted next to it.
- If a URL is missing, nothing is fetched. If a fetch fails, a console warning is logged and the layer isn't shown.
- This drops the virtual modules and `types.d.ts`.
- Organizers can fix the course without a new plugin release.
- One change in behaviour: fitting the initial view to the KML waits for that request. The order of precedence stays the same: config view, then the KML bounds, then all tracks, and a competitor URL still overrides it.
- The KML layer and the course must still be added below the tracks, even when they arrive after them. Leaflet GL draws layers in the order they're added, so a late layer has to be inserted below the tracks or have the tracks re-added above it. Verify this in Windy.

## Decision 3: Svelte 5 → 4

The components are simple to convert: no snippets, `$bindable` or `{@render}`. The store and the map code need the real work.

- **Store (`state.svelte.ts`):** keep the `TrackingState` class.
    - Its `$state` / `$state.raw` fields become `writable` stores, and its `$derived` fields become `derived` stores (`tracking.selectedId: Writable<string | undefined>`).
    - Components destructure the stores they need (`const { selectedId } = tracking`) and use `$selectedId`. Inside methods, `get()` replaces `untrack`.
    - `Refresher`, `leaderboard.ts`, `search.ts` and the parsers are plain TypeScript and move over unchanged.
- **Map (`map/index.svelte.ts` → `map/index.ts`):** each `$effect` in `$effect.root` becomes a subscription to a `derived` store of exactly what it reads. They are unsubscribed in `destroy()`. `layersVersion` becomes a `writable`.
    - Watch out: Svelte 4 stores call subscribers synchronously on subscribe, and effects ran after mount. The order of the first runs (features, view, tracks) needs checking.
- **Components:**
    - `$props()` becomes `export let`, `$derived` becomes `$:`, and `$effect` becomes `$:` with `tick()`, or `afterUpdate`.
    - `onclick` / `onerror` / `onkeydown`… become `on:click` and so on. Callback props (`onopen`, `onclose`) can stay as function props.
- **`session.ts`:** `mount(MapBox, …)` / `unmount()` become `new MapBox({ target, props })` / `$destroy()`.
- **`plugin.svelte`:** keep `export const onopen`. The URL-sync `$effect` becomes a `$:` block on `$selectedId`.

## Decision 4: Tests and checks

The template has no test setup, and the other examples have no tests.

- **Decided:** drop Vitest, jsdom and the `*.test.ts` files, but keep the logic in pure modules, so tests can come back.
- Check the migration with the following, without adding them to `package.json`:
    - `CONFIG=example09 SERVE=false npx rollup -c` (build)
    - `npx svelte-check@3` (Svelte 4 typecheck)
    - a manual run in Windy developer mode, desktop and mobile, against the demo data.

## Simplifications

Using Windy APIs, checked against the client source:

- **Units (`units.ts` and the conversion tables in `format.ts`):** use `@windy/metrics`.
    - `metrics.distance.convertValue(m)` takes metres and gives km, mi or NM. It's user-selectable.
    - `metrics.elevation.convertValue(m)` takes metres and gives m or ft. Prefer it to `altitude`, which rounds to hundreds.
    - **Decided:** speed uses `metrics.speed.convertValue(m/s)`. It isn't selectable in Settings, so it shows kt unless something else sets the metric.
    - Trade-offs: Windy's precision and `thousands()` separators replace `Intl`. The `metricChanged` re-read stays.
- **Times:** `tsToFormattedTime` from `@windy/format` follows the user's 12h/24h setting. Heading, race time and the countdown stay our own: Windy's `countdown()` has a different format.
- **Config:** merge `event-config/config.ts` and `config.ts` into one `config.ts`, with defaults written inline. Drop `withDefaults()`'s runtime validation and warnings; TypeScript covers a config you write yourself.
- **Kept, because Windy has no equivalent:**
    - plain `fetch`. `@windy/http` caches GETs for 5 minutes by default, double-encodes URLs, changes how aborts surface and doesn't parse XML. Example 03 uses `fetch` too.
    - flags, `portal`, bearing and destination maths, and GPX track parsing. `L.GPX` doesn't expose the points.
- **No scope cuts (decided).** Keep the map box and session, so tracks stay on the map after the panel closes. Keep the custom mobile `Sheet` and `NewsSheet` with `mobileUI: 'small'`.

## Left behind

- `docs/`: the specification, architecture, roadmap and analyses.
- The tests and `vitest.config.ts`.
- `AGENTS.md` / `CLAUDE.md`, `CODEOWNERS`, `.claude/` and `.github/` (the template has its own publish workflow).
- The ESLint and Prettier configs, the duplicate `declarations/`, and the custom `rollup.config.js`.

The example's `README.md` (like `08-plugin-storage/README.md`) will contain:

- How to run it.
- How to switch to real data: change the URLs in `config.ts`, plus the hosting requirements (HTTPS, CORS, caching).
- The data formats, condensed from `Organizer guide.md`, with `demo-data/` as the example.
- What to customise: `pluginConfig.ts` (a unique `name` and `routerPath`), the parsers in `sources/index.ts`, `marker.ts`, `strings.ts` and the theme variables.
- A screenshot.

## Steps (one commit each)

1. **Scaffold.**
    - Copy `src/` to `examples/09-live-tracking/`. Add `example09` to `rollup.config.js` and `package.json`.
    - Rename the plugin to `windy-plugin-live-tracking-example` (`routerPath: '/live-tracking-example/:competitor?'`).
2. **Data.**
    - Move `demo/demo-data/`, `course.gpx` and `map-features.kml` into `demo-data/`.
    - Rewrite the absolute URLs in the data to the hosted prefix.
    - Make the course and KML fetched optional sources.
    - Point the config at the temporary local server (Decision 1).
3. **Svelte 4.**
    - Convert the store and the map code, then the components bottom-up: shared, then desktop and mobile, then `plugin.svelte` and `session.ts`.
    - Build and check in Windy after each group.
4. **Simplify.** Apply the simplifications above.
5. **Upload.**
    - Copy `demo-data/` to `public/img/windy-plugins/live-tracking-example/` in the client's images repo. This is done outside this repo, by someone with access.
    - Switch the config to `https://www.windy.com/img/windy-plugins/live-tracking-example/…`, and check the example against the hosted data.
6. **Docs.**
    - Write the example's `README.md` and add a `screenshot.jpg`, then delete this plan.
    - In the template's `README.md`: list example 09, add a CHANGELOG entry for 5.2.0, and optionally fix `build:all-examples`, which stops at 06.

## Decisions

1. **Hosting:** `https://www.windy.com/img/windy-plugins/live-tracking-example/`.
2. **Course and KML:** fetched from optional URLs.
3. **Speed:** `metrics.speed`.
4. **Scope:** keep the map box and the custom mobile sheet.
5. **Plugin name:** `windy-plugin-live-tracking-example`, route `/live-tracking-example/:competitor?`.
6. **Tests:** dropped. The checks are a build, a one-off `npx svelte-check` and a manual run in Windy.

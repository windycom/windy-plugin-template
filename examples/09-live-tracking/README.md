# Example 09: Live tracking

Live tracking of a race on the Windy map: the competitors' tracks and positions, a leaderboard, news, a live stream and the event's partners. It's built with sailing races in mind, but works for any kind of journey, such as rallies, expeditions or long-distance flights.

The example runs with demo data: a fictional sailing race around the islands near Split. To use it for a real event, point it at your own data in [`config.ts`](config.ts).

![Live tracking on desktop](screenshot.jpg)

## Run the example

1. Build and serve the example:

    ```bash
    npm install
    npm run example09
    ```

    The plugin is served at <https://localhost:9999/example09/plugin.js>. If the browser blocks it, open that URL once and accept the self-signed certificate.

2. Open <https://www.windy.com/developer-mode> and load `https://localhost:9999/example09/plugin.js`.

The demo data is hosted on Windy, at `https://www.windy.com/img/windy-plugins/live-tracking-example/`. Its source is in [`demo-data/`](demo-data/), which also shows every data format below.

What to try:

- Click a boat on the map or in the leaderboard. Its track is highlighted, its detail opens, and a dashed line shows where it'll be in 5 minutes. The URL changes to `/plugin/live-tracking-example/<id>`, so the selection can be shared.
- Search for a skipper, boat or sail number, or filter the leaderboard by class.
- Close the panel: the tracks stay on the map, with a small box to open the panel again or remove them.
- Try it on a phone, where the leaderboard is in a sheet at the bottom of the map.

## Use your own data

1. **Plugin config** in [`pluginConfig.ts`](pluginConfig.ts): change `name` (`windy-plugin-…`, unique on Windy), `title`, `description`, `icon`, `author` and `routerPath` (keep the `/:competitor?` parameter). Windy keeps the config from when the plugin was installed, so after changing it, uninstall the plugin in developer mode and load it again.
2. **Event config** in [`config.ts`](config.ts):
    - The data sources: the URLs described in [Data](#data).
    - The event logo and the partners.
    - The YouTube video or channel.
    - The start and end times.
    - Optionally, the initial map view, the refresh intervals and the speed vector.
3. **Parsers**: if your data has a different shape than the demo data, change the loaders in [`sources/index.ts`](sources/index.ts):
    - `loadCompetitors`: the list of competitors.
    - `loadLive`: the leaderboard and the tracks, which refresh together.
    - `loadNews`, `loadCourse` and `loadMapFeatures`.

    The rest of the plugin only sees the types in [`model.ts`](model.ts).

Things you might also want to change:

- [`map/marker.ts`](map/marker.ts): the competitor marker, e.g. a dot or an arrow instead of a boat.
- [`strings.ts`](strings.ts): all texts, e.g. to translate them.
- The `.lt-theme` colours in [`plugin.svelte`](plugin.svelte).
- [`palette.ts`](palette.ts): the colours for competitors that have none.
- The components in [`components/`](components/): the desktop panel, the mobile sheet and their shared parts.

**Rights:** publish a plugin only with the event organizer's permission. You need the right to show the race data and every logo, photo and video in the plugin. Consider crediting the organizer and the data source, e.g. in the plugin's `description`.

## Data

| What         | Format                       | Loaded                                        | Required |
| ------------ | ---------------------------- | --------------------------------------------- | -------- |
| Competitors  | JSON                         | On open, and when the leaderboard has new IDs | Yes      |
| Leaderboard  | JSON                         | Every 60 s                                    | Yes      |
| Tracks       | GPX, one file per competitor | Every 60 s, together with the leaderboard     | Yes      |
| News         | RSS 2.0 or Atom              | Every 5 min                                   | No       |
| Course       | GPX route                    | On open                                       | No       |
| Map features | KML                          | On open                                       | No       |

### Hosting

The data files can be plain static files on any web server or storage. Update them as often as you have new data; the plugin picks up changes on its next refresh. A server that generates them on the fly works as well.

- **HTTPS:** Windy runs on HTTPS, so browsers block data loaded over plain HTTP.
- **CORS:** every data URL must send the header `Access-Control-Allow-Origin: *` (or `https://www.windy.com`). Without it, the browser doesn't let the plugin read the files, even though they open fine in a browser tab. This is the most common reason for "Couldn't load the race data". Images (photos, logos) don't need it.
- **Caching:** the plugin always asks the server whether a file changed, so `ETag` or `Last-Modified` headers save bandwidth. Avoid long `max-age` values on a CDN in front of the files, or it serves stale data.
- **Tracks:** one URL template with `{id}` for the competitor's ID, e.g. `https://example.com/tracks/{id}.gpx`.

### Competitors

[`competitors.json`](demo-data/competitors.json) is an array of competitors.

- Only `id` and `name` are required. The `id` is used in the leaderboard, the track URL and the plugin's URL.
- `name` is the person (skipper, athlete), shown first. `boat` is the boat's or team's name, shown after it.
- `code` (sail number, bib) is shown on the map. `shortName` is used on the map when there's no `code`.
- `category` (a class or division, e.g. "IRC 1") lets viewers filter the leaderboard, once there are two or more.
- `country` is an ISO 3166-1 alpha-2 code, shown as a flag.
- `color` is `#rgb` or `#rrggbb`.
    - Competitors without one get a colour from [`palette.ts`](palette.ts), in list order, so add new competitors at the end or set `color` for everyone.
    - Pick colours readable on both dark and light weather layers.
- `photo` and `link` must be absolute http(s) URLs. A photo that fails to load is replaced with the initials.
- `extra` is a list of `{ label, value }` pairs shown in the competitor's detail.
- Add new competitors to this file before, or together with, their first leaderboard entry.

### Leaderboard

[`leaderboard.json`](demo-data/leaderboard.json) has `updated` (an ISO 8601 time) and `entries`.

- The plugin doesn't compute the ranking; it sorts by your `rank`.
- `status` is `not-started`, `racing`, `finished` or `retired`.
- `time` is the race time in seconds (optional).
- `telemetry` is a list of values.
    - A value with a `type` has a numeric `value` in base units, which the plugin converts to the user's units: `speed` (m/s), `distance` (m), `altitude` (m), `heading` (degrees) and `duration` (s). An optional `label` replaces the default one.
    - A value without a `type` is a `{ label, value }` pair, shown as sent.
    - The first 3 values are shown in the leaderboard row, and all of them in the detail.
- Send `speed`, and ideally `heading`, for racing competitors. The plugin uses them to draw where the selected competitor will be in 5 minutes. Without `heading`, it uses the direction of the last track segment.

### Tracks

One GPX file per competitor, e.g. [`tracks/cro12.gpx`](demo-data/tracks/cro12.gpx).

- The plugin reads the `<trkpt>` points in order.
- The last point is the competitor's current position.
- A file without points means the competitor hasn't started yet.
- All files are downloaded on every refresh, so thin out the points if a file grows beyond a few thousand.

### News

An RSS 2.0 or Atom feed, e.g. [`news.xml`](demo-data/news.xml). HTML in the texts is stripped, long texts are shortened, and the latest 20 items are shown. Images can be an `<enclosure>` or `<media:content>`.

### Course and map features

- **Course:** a GPX file with one route (`<rte>` with `<rtept>` points) along the planned course, e.g. [`course.gpx`](demo-data/course.gpx). It's drawn as a dashed line, ahead of the boats too. A track works as well.
- **Map features:** a KML file with marks, start and finish lines and zones, e.g. [`map-features.kml`](demo-data/map-features.kml).
    - Windy's KML support is limited. It shows line colour, opacity and width, polygon fill and point icons, and may ignore other styling. KML has no dashed lines, hence the separate course.
    - For more, draw the features with Leaflet GL in [`map/index.ts`](map/index.ts).

You can check both files in Windy itself: Menu → "Display KML, GPX, …".

Without an initial view in `config.ts`, the map fits the map features and the course, or else all tracks.

### Logos

- **Event logo:** shown at the top of the panel, in the map box and in the mobile sheet, on a dark background. Use a version for dark backgrounds (light text, transparent background). A wide logo works best; it's at most 64 px high.
- **Partners:** shown at the bottom of the panel, each on a white tile of about 100 × 48 px, so the usual version for light backgrounds is fine.

### Checking your data

Invalid items, such as a competitor without a name, an unknown status or an invalid track point, are skipped, and the rest is still shown. The plugin explains every skipped item in the browser console, so keep it open while testing.

## How it works

The files you're most likely to edit are at the top level: `pluginConfig.ts`, `config.ts`, `strings.ts`, `palette.ts`, `model.ts` and `plugin.svelte`. The rest is in folders:

| Folder                       | What's in it                                                      |
| ---------------------------- | ----------------------------------------------------------------- |
| [`sources/`](sources/)       | Loading and parsing the data                                      |
| [`state/`](state/)           | The plugin's state, its refreshing and the session                |
| [`map/`](map/)               | The map layers: tracks, markers, the course and the map features  |
| [`components/`](components/) | The desktop panel, the mobile sheet and their shared parts        |
| [`utils/`](utils/)           | Helpers: formatting, the leaderboard view, search and event phase |
| [`demo-data/`](demo-data/)   | The demo data, hosted on windy.com                                |

- [`state/state.ts`](state/state.ts): all the plugin's state, as Svelte stores.
    - It loads the data through [`sources/`](sources/index.ts) and refreshes it with [`state/refresher.ts`](state/refresher.ts).
    - The next refresh starts only after the previous one finishes, and nothing refreshes while the browser tab is hidden or after the event's end.
- [`map/index.ts`](map/index.ts): all map layers, kept in sync with the stores. It draws one Leaflet GL polyline and one marker per competitor, plus the course and the map features.
- [`state/session.ts`](state/session.ts): the state and the map layers outlive the panel. On desktop, the tracks stay on the map after the panel closes, with a box to reopen it.
- [`plugin.svelte`](plugin.svelte): shows the desktop [`Panel`](components/desktop/Panel.svelte) or, on phones, the mobile [`Sheet`](components/mobile/Sheet.svelte).
- Values are converted to the user's units with `@windy/metrics`, and times follow their 12 or 24-hour setting.

import type { EventConfig } from './model';

/**
 * Where the demo data is hosted. Your own data can be anywhere that serves it over HTTPS with the
 * CORS header `Access-Control-Allow-Origin: *`, see the README.
 */
const DEMO = 'https://www.windy.com/img/windy-plugins/live-tracking-example';

/**
 * The event config: the data sources and settings of your event. See `EventConfig` in `model.ts`
 * for what each option does.
 */
export const config: EventConfig = {
    sources: {
        competitors: `${DEMO}/competitors.json`,
        leaderboard: `${DEMO}/leaderboard.json`,
        // `{id}` is replaced with the competitor's ID
        tracks: `${DEMO}/tracks/{id}.gpx`,
        // Optional: remove the ones your event doesn't have
        news: `${DEMO}/news.xml`,
        course: `${DEMO}/course.gpx`,
        mapFeatures: `${DEMO}/map-features.kml`,
    },
    // The event logo (optional), shown with the title on a dark background
    logo: `${DEMO}/logos/race.svg`,
    // Partners (optional), shown with their logos on a light background
    partners: [
        {
            name: 'Velaris Rigging',
            logo: `${DEMO}/logos/velaris.svg`,
            link: 'https://example.com/velaris',
        },
        {
            name: 'Korvo Marine',
            logo: `${DEMO}/logos/korvo.svg`,
            link: 'https://example.com/korvo',
        },
        { name: 'Isola Tide', logo: `${DEMO}/logos/isola.svg` },
    ],
    // A placeholder live stream (optional); or { channelId: 'UC...' } for a channel's current stream
    youtube: { videoId: 'wifkZ6ZVk08' },
    // The event's start and end (optional): a countdown before the start, no refreshing after the end
    // start: new Date('2026-06-20T14:00:00Z'),
    // end: new Date('2026-06-21T20:00:00Z'),
    // The initial map view (optional); without it, the map fits the map features, or the tracks
    // view: { lat: 43.25, lon: 16.4, zoom: 9 },
    // Refresh intervals in seconds
    refresh: { live: 60, news: 300 },
    // The selected competitor's speed vector: where they'll be in this many minutes (0 hides it)
    speedVectorMinutes: 5,
};

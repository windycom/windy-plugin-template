import type { EventConfig } from '../model';

/**
 * The event config. Fill in your event's data sources and settings; see `EventConfig` in
 * `src/model.ts` for all options. The defaults point to the demo data served by `npm start`.
 */
export const eventConfig: EventConfig = {
    sources: {
        competitors: 'https://127.0.0.1:9999/demo-data/competitors.json',
        leaderboard: 'https://127.0.0.1:9999/demo-data/leaderboard.json',
        tracks: 'https://127.0.0.1:9999/demo-data/tracks/{id}.gpx',
        news: 'https://127.0.0.1:9999/demo-data/news.xml',
    },
    // The event logo (optional), shown with the title on a dark background
    logo: 'https://127.0.0.1:9999/demo-data/logos/race.svg',
    // Partners (optional), shown with their logos on a light background
    partners: [
        {
            name: 'Velaris Rigging',
            logo: 'https://127.0.0.1:9999/demo-data/logos/velaris.svg',
            link: 'https://example.com/velaris',
        },
        {
            name: 'Korvo Marine',
            logo: 'https://127.0.0.1:9999/demo-data/logos/korvo.svg',
            link: 'https://example.com/korvo',
        },
        { name: 'Isola Tide', logo: 'https://127.0.0.1:9999/demo-data/logos/isola.svg' },
    ],
    // A placeholder live stream for the demo (optional);
    // or { channelId: 'UC...' } for a channel's current stream
    youtube: { videoId: 'wifkZ6ZVk08' },
    // start: '2026-06-20T14:00:00Z',
    // end: '2026-06-21T20:00:00Z',
    // view: { lat: 43.25, lon: 16.4, zoom: 9 },
    // refresh: { live: 60, news: 300 },
    // The selected boat's speed vector: where it'll be in this many minutes (0 hides it)
    // speedVectorMinutes: 5,
};

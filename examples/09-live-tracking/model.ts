/** The plugin's internal data model, produced by the parsers in `sources/`. */

export interface LabelValue {
    readonly label: string;
    readonly value: string;
}

export interface Competitor {
    readonly id: string;
    /** The person: skipper, athlete, pilot. */
    readonly name: string;
    readonly shortName?: string;
    /** The boat's (or the team's, vehicle's) name. */
    readonly boat?: string;
    /** The class or division the competitor races in, for filtering the leaderboard. */
    readonly category?: string;
    /** Race code as displayed: bib, sail number, callsign. */
    readonly code?: string;
    /** ISO 3166-1 alpha-2 code, upper case. */
    readonly country?: string;
    /** `#rgb` or `#rrggbb`, assigned from the palette when the source has none. */
    readonly color: string;
    readonly photo?: string;
    readonly link?: string;
    readonly extra: ReadonlyArray<LabelValue>;
}

export type CompetitorStatus = 'not-started' | 'racing' | 'finished' | 'retired';

/** Typed telemetry values are in base units: m/s, m, m, degrees, s. */
export type TelemetryType = 'speed' | 'distance' | 'altitude' | 'heading' | 'duration';

export interface TypedTelemetry {
    readonly type: TelemetryType;
    readonly value: number;
    /** Overrides the plugin's label for the type. */
    readonly label?: string;
}

/** Shown exactly as sent. */
export interface UntypedTelemetry {
    readonly type?: undefined;
    readonly label: string;
    readonly value: string;
}

export type Telemetry = TypedTelemetry | UntypedTelemetry;

export interface LeaderboardEntry {
    readonly id: string;
    readonly rank: number;
    readonly status: CompetitorStatus;
    /** Race time in seconds. */
    readonly time?: number;
    readonly telemetry: ReadonlyArray<Telemetry>;
}

export interface Leaderboard {
    /** When the organizer generated the ranking. */
    readonly updated?: Date;
    /** Sorted by rank. */
    readonly entries: ReadonlyArray<LeaderboardEntry>;
}

export interface LatLon {
    readonly lat: number;
    readonly lon: number;
}

export interface Track {
    /** In order; the last point is the current position. Empty when there's no track yet. */
    readonly points: ReadonlyArray<LatLon>;
}

export interface NewsItem {
    readonly id: string;
    readonly title?: string;
    readonly time: Date;
    /** Plain text, shortened. */
    readonly text: string;
    readonly link?: string;
    readonly image?: string;
}

/** An event partner (sponsor), shown with their logo. */
export interface Partner {
    readonly name: string;
    /** Logo URL, shown on a light background. */
    readonly logo: string;
    readonly link?: string;
}

/** The event config a fork fills in, see `event-config/config.ts`. */
export interface EventConfig {
    readonly sources: {
        readonly competitors: string;
        readonly leaderboard: string;
        /** URL template with `{id}` for the competitor's ID. */
        readonly tracks: string;
        readonly news?: string;
    };
    /** Logo URL of the event, shown with the title on a dark background. */
    readonly logo?: string;
    /** Partners' logos, shown at the bottom of the panel in this order. */
    readonly partners?: ReadonlyArray<Partner>;
    /** YouTube video or channel showing the live stream. */
    readonly youtube?: { readonly videoId: string } | { readonly channelId: string };
    /** ISO 8601, e.g. `2027-06-18T10:00:00Z`. */
    readonly start?: string;
    /** ISO 8601. */
    readonly end?: string;
    /** Initial map view; without it the map fits the map features, or the tracks. */
    readonly view?: { readonly lat: number; readonly lon: number; readonly zoom: number };
    /** Refresh intervals in seconds. */
    readonly refresh?: { readonly live?: number; readonly news?: number };
    /** The selected competitor's speed vector shows where they'll be in this many minutes; 0 hides it. */
    readonly speedVectorMinutes?: number;
}

/** The event config with defaults applied and times parsed, see `config.ts`. */
export interface ResolvedEventConfig extends Omit<
    EventConfig,
    'start' | 'end' | 'refresh' | 'speedVectorMinutes'
> {
    readonly start?: Date;
    readonly end?: Date;
    readonly refresh: { readonly live: number; readonly news: number };
    readonly speedVectorMinutes: number;
}

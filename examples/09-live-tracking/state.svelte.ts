/**
 * The plugin's reactive state and its refreshing (arch §5). One instance per tracking session (see
 * `session.ts`), which outlives the panel: `start()` when it begins, `stop()` when it ends.
 */
import { config } from './config';
import { emphasisedIds } from './leaderboard';
import { getPhase } from './phase';
import { Refresher } from './refresher';
import { categoriesOf, categoryIds, searchMatches } from './search';
import { loadCompetitors, loadLive, loadNews } from './sources';

import type { Competitor, Leaderboard, LeaderboardEntry, NewsItem, Track } from './model';
import type { Phase } from './phase';

/** A source's last good data, the error of its last load (if it failed) and when it last loaded. */
export interface SourceState<T> {
    readonly data?: T;
    readonly error?: Error;
    readonly loadedAt?: Date;
}

export class TrackingState {
    private readonly liveRefresher = new Refresher(
        signal => this.refreshLive(signal),
        config.refresh.live * 1000,
    );
    private readonly newsRefresher = new Refresher(
        signal => this.refreshNews(signal),
        config.refresh.news * 1000,
    );

    competitors = $state.raw<SourceState<ReadonlyArray<Competitor>>>({});
    leaderboard = $state.raw<SourceState<Leaderboard>>({});
    /** The last good track per competitor. */
    tracks = $state.raw<ReadonlyMap<string, Track>>(new Map());
    news = $state.raw<SourceState<ReadonlyArray<NewsItem>>>({});
    phase = $state<Phase>(currentPhase());
    /** The selected competitor, shared by the map and the panel. */
    selectedId = $state<string | undefined>();
    /** The competitor hovered on the map or in the panel, emphasised without selecting. */
    hoveredId = $state<string | undefined>();
    /** A request for the map to centre on a competitor, kept until their position is known. */
    centerRequest = $state.raw<{ readonly id: string } | undefined>();
    /** A request for the map to fit all tracks, e.g. from the panel's "Zoom to all tracks". */
    fitRequest = $state.raw<object | undefined>();

    /** Whether the panel (desktop pane or mobile strip) is open; the map layers stay when it closes. */
    panelOpen = $state(false);

    /** Whether the leaderboard shows everyone, or the top 10. */
    leaderboardExpanded = $state(false);
    /** The search in the leaderboard; empty for no search. */
    searchQuery = $state('');
    /** The category the leaderboard is filtered by; undefined for all. */
    category = $state<string | undefined>();

    readonly competitorsById = $derived(
        new Map((this.competitors.data ?? []).map(c => [c.id, c] as const)),
    );
    /** Leaderboard entries of known competitors; unknown ones are skipped. */
    readonly entries: ReadonlyArray<LeaderboardEntry> = $derived(
        (this.leaderboard.data?.entries ?? []).filter(e => this.competitorsById.has(e.id)),
    );
    /** IDs of the competitors matching `searchQuery`, or undefined without a search. */
    readonly searchMatches = $derived(
        searchMatches(this.competitorsById.values(), this.searchQuery),
    );
    /** The competitors' categories, in the order they first appear. */
    readonly categories = $derived(categoriesOf(this.competitorsById.values()));
    /** IDs of the competitors in the chosen category, or undefined for all (or an unknown one). */
    readonly categoryMatches = $derived(
        this.category !== undefined && this.categories.includes(this.category)
            ? categoryIds(this.competitorsById.values(), this.category)
            : undefined,
    );
    /** Competitors whose tracks aren't faded on the map, or undefined for everyone. */
    readonly emphasised = $derived(
        emphasisedIds(this.entries, {
            expanded: this.leaderboardExpanded,
            matches: this.searchMatches,
            category: this.categoryMatches,
        }),
    );

    /** The error to show with Retry: competitors or leaderboard failed and there's nothing to show. */
    readonly loadError = $derived(
        (this.competitors.data === undefined ? this.competitors.error : undefined) ??
            (this.leaderboard.data === undefined ? this.leaderboard.error : undefined),
    );

    start(): void {
        this.liveRefresher.start();
        if (config.sources.news !== undefined) {
            this.newsRefresher.start();
        }
    }

    stop(): void {
        this.liveRefresher.stop();
        this.newsRefresher.stop();
    }

    /** Selects a competitor, or deselects with undefined. `center` also centres the map on them. */
    select(id: string | undefined, center = false): void {
        this.selectedId = id;
        // Any other selection replaces a pending request, so the map never flies to someone else
        this.centerRequest = center && id !== undefined ? { id } : undefined;
    }

    /** Asks the map to pan and zoom so that all tracks are visible. */
    fitAll(): void {
        this.fitRequest = {};
    }

    /** Selects the competitor, or deselects them when they're selected already. */
    toggle(id: string, center = false): void {
        this.select(this.selectedId === id ? undefined : id, center);
    }

    /** Loads everything again at once, e.g. after a failed first load. */
    retry(): void {
        this.liveRefresher.runNow();
        if (config.sources.news !== undefined) {
            this.newsRefresher.runNow();
        }
    }

    /**
     * Loads the competitors (first time only), then the leaderboard and tracks. Unknown IDs in the
     * leaderboard reload the competitors; their tracks follow with the next refresh.
     */
    private async refreshLive(signal: AbortSignal): Promise<void> {
        try {
            const competitors = this.competitors.data ?? (await this.refreshCompetitors(signal));
            const ids = competitors.map(c => c.id);
            const { leaderboard, tracks } = await loadLive(ids, signal);
            this.leaderboard = { data: leaderboard, loadedAt: new Date() };
            this.tracks = mergeTracks(ids, this.tracks, tracks);

            const known = new Set(ids);
            const unknown = leaderboard.entries.filter(e => !known.has(e.id)).map(e => e.id);
            if (unknown.length > 0) {
                console.warn(
                    `Leaderboard: unknown ids ${unknown.join(', ')}, reloading competitors`,
                );
                await this.refreshCompetitors(signal).catch(() => {});
            }
        } catch (err) {
            if (signal.aborted) {
                return;
            }
            this.leaderboard = { ...this.leaderboard, error: toError(err) };
            console.warn('Live data:', err);
        }
        this.stopWhenEnded(this.liveRefresher);
    }

    /** Loads the competitors; on failure keeps the last good list, records the error and throws. */
    private async refreshCompetitors(signal: AbortSignal): Promise<ReadonlyArray<Competitor>> {
        try {
            const data = await loadCompetitors(signal);
            this.competitors = { data, loadedAt: new Date() };
            if (this.selectedId !== undefined && !data.some(c => c.id === this.selectedId)) {
                console.warn(`Unknown competitor "${this.selectedId}", deselecting`);
                this.select(undefined);
            }
            return data;
        } catch (err) {
            if (!signal.aborted) {
                this.competitors = { ...this.competitors, error: toError(err) };
                console.warn('Competitors:', err);
            }
            throw err;
        }
    }

    private async refreshNews(signal: AbortSignal): Promise<void> {
        try {
            this.news = { data: await loadNews(signal), loadedAt: new Date() };
        } catch (err) {
            if (signal.aborted) {
                return;
            }
            this.news = { ...this.news, error: toError(err) };
            console.warn('News:', err);
        }
        this.stopWhenEnded(this.newsRefresher);
    }

    /** After the end, the data loaded once is final. */
    private stopWhenEnded(refresher: Refresher): void {
        this.phase = currentPhase();
        if (this.phase === 'ended') {
            refresher.stopScheduling();
        }
    }
}

function currentPhase(): Phase {
    return getPhase(new Date(), config.start, config.end);
}

/** New tracks for the given competitors; a failed track keeps the competitor's last good one. */
function mergeTracks(
    ids: ReadonlyArray<string>,
    previous: ReadonlyMap<string, Track>,
    loaded: ReadonlyMap<string, Track | Error>,
): Map<string, Track> {
    const tracks = new Map<string, Track>();
    for (const id of ids) {
        const track = loaded.get(id);
        const good = track instanceof Error || track === undefined ? previous.get(id) : track;
        if (good !== undefined) {
            tracks.set(id, good);
        }
    }
    return tracks;
}

function toError(err: unknown): Error {
    return err instanceof Error ? err : new Error(String(err));
}

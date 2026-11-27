/**
 * The plugin's reactive state and its refreshing, as Svelte stores. One instance per tracking
 * session (see `session.ts`), which outlives the panel: `start()` when it begins, `stop()` when it
 * ends. Components take the stores they need from it, e.g. `const { selectedId } = tracking`.
 */
import { derived, get, writable } from 'svelte/store';

import { config } from '../config';
import { loadCompetitors, loadLive, loadNews } from '../sources';
import { emphasisedIds } from '../utils/leaderboard';
import { getPhase } from '../utils/phase';
import { categoriesOf, categoryIds, searchMatches } from '../utils/search';
import { Refresher } from './refresher';

import type { Competitor, Leaderboard, LeaderboardEntry, NewsItem, Track } from '../model';
import type { Phase } from '../utils/phase';

/** A source's last good data, the error of its last load (if it failed) and when it last loaded. */
export interface SourceState<T> {
    readonly data?: T;
    readonly error?: Error;
    readonly loadedAt?: Date;
}

export class TrackingState {
    readonly competitors = writable<SourceState<ReadonlyArray<Competitor>>>({});
    readonly leaderboard = writable<SourceState<Leaderboard>>({});
    /** The last good track per competitor. */
    readonly tracks = writable<ReadonlyMap<string, Track>>(new Map());
    readonly news = writable<SourceState<ReadonlyArray<NewsItem>>>({});
    readonly phase = writable<Phase>(currentPhase());
    /** The selected competitor, shared by the map and the panel. */
    readonly selectedId = writable<string | undefined>(undefined);
    /** The competitor hovered on the map or in the panel, emphasised without selecting. */
    readonly hoveredId = writable<string | undefined>(undefined);
    /** A request for the map to centre on a competitor, kept until their position is known. */
    readonly centerRequest = writable<{ readonly id: string } | undefined>(undefined);
    /** A request for the map to fit all tracks, e.g. from the panel's "Zoom to all tracks". */
    readonly fitRequest = writable<object | undefined>(undefined);

    /** Whether the panel (desktop pane or mobile sheet) is open; the map layers stay when it closes. */
    readonly panelOpen = writable(false);

    /** Whether the leaderboard shows everyone, or the top 10. */
    readonly leaderboardExpanded = writable(false);
    /** The search in the leaderboard; empty for no search. */
    readonly searchQuery = writable('');
    /** The category the leaderboard is filtered by; undefined for all. */
    readonly category = writable<string | undefined>(undefined);

    readonly competitorsById = derived(
        this.competitors,
        $competitors => new Map(($competitors.data ?? []).map(c => [c.id, c] as const)),
    );
    /** Leaderboard entries of known competitors; unknown ones are skipped. */
    readonly entries = derived(
        [this.leaderboard, this.competitorsById],
        ([$leaderboard, $byId]): ReadonlyArray<LeaderboardEntry> =>
            ($leaderboard.data?.entries ?? []).filter(e => $byId.has(e.id)),
    );
    /** IDs of the competitors matching `searchQuery`, or undefined without a search. */
    readonly searchMatches = derived([this.competitorsById, this.searchQuery], ([$byId, $query]) =>
        searchMatches($byId.values(), $query),
    );
    /** The competitors' categories, in the order they first appear. */
    readonly categories = derived(this.competitorsById, $byId => categoriesOf($byId.values()));
    /** IDs of the competitors in the chosen category, or undefined for all (or an unknown one). */
    readonly categoryMatches = derived(
        [this.competitorsById, this.categories, this.category],
        ([$byId, $categories, $category]) =>
            $category !== undefined && $categories.includes($category)
                ? categoryIds($byId.values(), $category)
                : undefined,
    );
    /** Competitors whose tracks aren't faded on the map, or undefined for everyone. */
    readonly emphasised = derived(
        [this.entries, this.leaderboardExpanded, this.searchMatches, this.categoryMatches],
        ([$entries, $expanded, $matches, $category]) =>
            emphasisedIds($entries, {
                expanded: $expanded,
                matches: $matches,
                category: $category,
            }),
    );

    /** The error to show with Retry: competitors or leaderboard failed and there's nothing to show. */
    readonly loadError = derived(
        [this.competitors, this.leaderboard],
        ([$competitors, $leaderboard]) =>
            ($competitors.data === undefined ? $competitors.error : undefined) ??
            ($leaderboard.data === undefined ? $leaderboard.error : undefined),
    );

    private readonly liveRefresher = new Refresher(
        signal => this.refreshLive(signal),
        config.refresh.live * 1000,
    );
    private readonly newsRefresher = new Refresher(
        signal => this.refreshNews(signal),
        config.refresh.news * 1000,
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
        this.selectedId.set(id);
        // Any other selection replaces a pending request, so the map never flies to someone else
        this.centerRequest.set(center && id !== undefined ? { id } : undefined);
    }

    /** Asks the map to pan and zoom so that all tracks are visible. */
    fitAll(): void {
        this.fitRequest.set({});
    }

    /** Selects the competitor, or deselects them when they're selected already. */
    toggle(id: string, center = false): void {
        this.select(get(this.selectedId) === id ? undefined : id, center);
    }

    /** Clears the hover, if it's on the given competitor. */
    unhover(id: string): void {
        if (get(this.hoveredId) === id) {
            this.hoveredId.set(undefined);
        }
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
            const competitors =
                get(this.competitors).data ?? (await this.refreshCompetitors(signal));
            const ids = competitors.map(c => c.id);
            const { leaderboard, tracks } = await loadLive(ids, signal);
            this.tracks.set(mergeTracks(ids, get(this.tracks), tracks));
            this.leaderboard.set({ data: leaderboard, loadedAt: new Date() });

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
            this.leaderboard.update(previous => ({ ...previous, error: toError(err) }));
            console.warn('Live data:', err);
        }
        this.stopWhenEnded(this.liveRefresher);
    }

    /** Loads the competitors; on failure keeps the last good list, records the error and throws. */
    private async refreshCompetitors(signal: AbortSignal): Promise<ReadonlyArray<Competitor>> {
        try {
            const data = await loadCompetitors(signal);
            this.competitors.set({ data, loadedAt: new Date() });
            const selectedId = get(this.selectedId);
            if (selectedId !== undefined && !data.some(c => c.id === selectedId)) {
                console.warn(`Unknown competitor "${selectedId}", deselecting`);
                this.select(undefined);
            }
            return data;
        } catch (err) {
            if (!signal.aborted) {
                this.competitors.update(previous => ({ ...previous, error: toError(err) }));
                console.warn('Competitors:', err);
            }
            throw err;
        }
    }

    private async refreshNews(signal: AbortSignal): Promise<void> {
        try {
            this.news.set({ data: await loadNews(signal), loadedAt: new Date() });
        } catch (err) {
            if (signal.aborted) {
                return;
            }
            this.news.update(previous => ({ ...previous, error: toError(err) }));
            console.warn('News:', err);
        }
        this.stopWhenEnded(this.newsRefresher);
    }

    /** After the end, the data loaded once is final. */
    private stopWhenEnded(refresher: Refresher): void {
        const phase = currentPhase();
        this.phase.set(phase);
        if (phase === 'ended') {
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

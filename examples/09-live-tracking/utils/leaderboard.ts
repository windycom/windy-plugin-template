/** What the leaderboard shows, as pure functions for the panel and the map. */
import type { LeaderboardEntry } from '../model';

export const TOP_COUNT = 10;

export interface LeaderboardOptions {
    readonly selectedId?: string;
    /** Everyone instead of the top 10. */
    readonly expanded?: boolean;
    /** IDs matching the search; undefined without a search. */
    readonly matches?: ReadonlySet<string>;
    /** IDs in the chosen category; undefined for all categories. */
    readonly category?: ReadonlySet<string>;
}

export interface LeaderboardView {
    /**
     * The ranked list of the chosen category: the top 10 when collapsed, everyone but the retired
     * when expanded, the matches but the retired while searching.
     */
    readonly rows: ReadonlyArray<LeaderboardEntry>;
    /** The selected competitor when not in `rows` or `retired`, shown after "…". */
    readonly selected?: LeaderboardEntry;
    /** The retired competitors, shown as a separate group when expanded or searching. */
    readonly retired: ReadonlyArray<LeaderboardEntry>;
    /** Whether "Show all" would show more; never while searching, which shows all matches. */
    readonly hasMore: boolean;
}

/**
 * The leaderboard rows for the current selection, expansion, search and category; `entries` are
 * sorted by rank. The ranks stay the overall ones.
 */
export function leaderboardView(
    entries: ReadonlyArray<LeaderboardEntry>,
    { selectedId, expanded = false, matches, category }: LeaderboardOptions = {},
): LeaderboardView {
    const pool = category === undefined ? entries : entries.filter(e => category.has(e.id));
    let view: LeaderboardView;
    if (matches !== undefined) {
        const found = pool.filter(e => matches.has(e.id));
        view = {
            rows: found.filter(e => e.status !== 'retired'),
            retired: found.filter(e => e.status === 'retired'),
            hasMore: false,
        };
    } else {
        const active = pool.filter(e => e.status !== 'retired');
        const retired = pool.filter(e => e.status === 'retired');
        const hasMore = active.length > TOP_COUNT || retired.length > 0;
        view = expanded
            ? { rows: active, retired, hasMore }
            : { rows: active.slice(0, TOP_COUNT), retired: [], hasMore };
    }
    return withSelected(entries, selectedId, view);
}

/** Adds the selected competitor after "…" if the view doesn't show them. */
function withSelected(
    entries: ReadonlyArray<LeaderboardEntry>,
    selectedId: string | undefined,
    view: LeaderboardView,
): LeaderboardView {
    const shown = [...view.rows, ...view.retired].some(e => e.id === selectedId);
    return shown ? view : { ...view, selected: entries.find(e => e.id === selectedId) };
}

/**
 * The competitors whose tracks stay emphasised on the map: those the leaderboard lists (without a
 * selected competitor it adds after "…"), or undefined for everyone when it lists everyone or
 * there's no ranking yet.
 */
export function emphasisedIds(
    entries: ReadonlyArray<LeaderboardEntry>,
    options: Omit<LeaderboardOptions, 'selectedId'> = {},
): ReadonlySet<string> | undefined {
    const filtered = options.matches !== undefined || options.category !== undefined;
    if (entries.length === 0 || (options.expanded && !filtered)) {
        return undefined;
    }
    const view = leaderboardView(entries, options);
    return new Set([...view.rows, ...view.retired].map(e => e.id));
}

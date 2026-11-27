/**
 * Loaders: the only functions the store calls to get data. A fork with other data formats or URLs
 * changes these, e.g. when the leaderboard and the tracks come from a single URL.
 */
import { config } from '../config';
import { parseCompetitorsJson } from './competitors';
import { parseFeed } from './feed';
import { parseGpx } from './gpx';
import { parseLeaderboardJson } from './leaderboard';

import type { Competitor, Leaderboard, NewsItem, Track } from '../model';

/**
 * The result of {@link loadLive}.
 */
export interface LiveData {
    readonly leaderboard: Leaderboard;
    /** A track or the error loading it, per competitor ID. An error keeps the previous track. */
    readonly tracks: ReadonlyMap<string, Track | Error>;
}

/**
 * Loads all competitors, on open and when the leaderboard has an unknown ID. Throws when the list as
 * a whole can't be loaded; skip invalid items with a warning.
 */
export async function loadCompetitors(signal: AbortSignal): Promise<Competitor[]> {
    const response = await fetchOk(config.sources.competitors, signal);
    return parseCompetitorsJson(await response.json());
}

/**
 * Loads the leaderboard and the tracks of `competitorIds`, on every live refresh. Throws when the
 * leaderboard can't be loaded; a failed track is returned as an `Error` instead.
 */
export async function loadLive(
    competitorIds: ReadonlyArray<string>,
    signal: AbortSignal,
): Promise<LiveData> {
    const [leaderboard, tracks] = await Promise.all([
        fetchOk(config.sources.leaderboard, signal).then(async response =>
            parseLeaderboardJson(await response.json()),
        ),
        Promise.all(competitorIds.map(id => loadTrack(id, signal))),
    ]);
    signal.throwIfAborted();
    return { leaderboard, tracks: new Map(tracks) };
}

/**
 * A competitor's track, or the error loading it; rejects only when aborted.
 */
async function loadTrack(id: string, signal: AbortSignal): Promise<[string, Track | Error]> {
    try {
        const url = config.sources.tracks.replaceAll('{id}', encodeURIComponent(id));
        return [id, parseGpx(await (await fetchOk(url, signal)).text())];
    } catch (err) {
        if (signal.aborted) {
            throw err;
        }
        const error = err instanceof Error ? err : new Error(String(err));
        console.warn(`Track "${id}": ${error.message}`);
        return [id, error];
    }
}

/**
 * Loads the news, newest first, on every news refresh. The `text` must be plain text. Throws when the
 * news can't be loaded, which only hides the news.
 */
export async function loadNews(signal: AbortSignal): Promise<NewsItem[]> {
    if (config.sources.news === undefined) {
        return [];
    }
    const response = await fetchOk(config.sources.news, signal);
    return parseFeed(await response.text());
}

/** Fetches with revalidation and throws on HTTP errors. */
async function fetchOk(url: string, signal: AbortSignal): Promise<Response> {
    const response = await fetch(url, { cache: 'no-cache', signal });
    if (!response.ok) {
        throw new Error(`${url}: HTTP ${response.status}`);
    }
    return response;
}

import { isFiniteNumber, isRecord, nonEmptyString, parseDate } from './validate';

import type {
    CompetitorStatus,
    Leaderboard,
    LeaderboardEntry,
    Telemetry,
    TelemetryType,
} from '../model';

const STATUSES: ReadonlyArray<string> = ['not-started', 'racing', 'finished', 'retired'];
const TELEMETRY_TYPES: ReadonlyArray<string> = [
    'speed',
    'distance',
    'altitude',
    'heading',
    'duration',
];

/**
 * Parses the leaderboard JSON. Entries are sorted by rank. Invalid entries and telemetry
 * values are skipped with a warning.
 */
export function parseLeaderboardJson(json: unknown): Leaderboard {
    if (!isRecord(json) || !Array.isArray(json.entries)) {
        throw new Error('Leaderboard: expected an object with entries');
    }

    const updated = parseDate(json.updated);
    if (json.updated !== undefined && updated === undefined) {
        console.warn(`Leaderboard: invalid updated time "${json.updated}"`);
    }

    const entries: LeaderboardEntry[] = [];
    const ids = new Set<string>();
    for (const item of json.entries) {
        const entry = parseEntry(item);
        if (entry === undefined) {
            console.warn('Leaderboard: skipping an entry without valid id, rank or status', item);
        } else if (ids.has(entry.id)) {
            console.warn(`Leaderboard: skipping duplicate id "${entry.id}"`);
        } else {
            ids.add(entry.id);
            entries.push(entry);
        }
    }
    entries.sort((a, b) => a.rank - b.rank);

    return { updated, entries };
}

function parseEntry(item: unknown): LeaderboardEntry | undefined {
    if (!isRecord(item)) {
        return undefined;
    }
    const id = nonEmptyString(item.id);
    const { rank, status, time } = item;
    if (id === undefined || !isFiniteNumber(rank) || !STATUSES.includes(String(status))) {
        return undefined;
    }
    return {
        id,
        rank,
        status: status as CompetitorStatus,
        time: isFiniteNumber(time) && time >= 0 ? time : undefined,
        telemetry: Array.isArray(item.telemetry) ? parseTelemetry(id, item.telemetry) : [],
    };
}

function parseTelemetry(id: string, values: unknown[]): Telemetry[] {
    return values.flatMap((item): Telemetry[] => {
        if (isRecord(item)) {
            const label = nonEmptyString(item.label);
            const { type, value } = item;
            if (type === undefined && label !== undefined && typeof value === 'string') {
                return [{ label, value }];
            }
            if (type === undefined && label !== undefined && isFiniteNumber(value)) {
                return [{ label, value: String(value) }];
            }
            if (TELEMETRY_TYPES.includes(String(type)) && isFiniteNumber(value)) {
                return [{ type: type as TelemetryType, value, label }];
            }
        }
        console.warn(`Leaderboard: skipping an invalid telemetry value for "${id}"`, item);
        return [];
    });
}

import { eventConfig } from './event-config/config';
import { parseDate } from './sources/validate';

import type { EventConfig, ResolvedEventConfig } from './model';

const DEFAULT_REFRESH = { live: 60, news: 300 };
const DEFAULT_SPEED_VECTOR_MINUTES = 5;

/** Fills in the defaults and parses the times; invalid optional values are dropped with a warning. */
export function withDefaults(cfg: EventConfig): ResolvedEventConfig {
    const start = parseTime(cfg.start, 'start');
    let end = parseTime(cfg.end, 'end');
    if (start !== undefined && end !== undefined && end <= start) {
        console.warn('Event config: end is not after start, ignoring end');
        end = undefined;
    }
    return {
        ...cfg,
        start,
        end,
        refresh: {
            live: interval(cfg.refresh?.live, 'live', DEFAULT_REFRESH.live),
            news: interval(cfg.refresh?.news, 'news', DEFAULT_REFRESH.news),
        },
        speedVectorMinutes: speedVectorMinutes(cfg.speedVectorMinutes),
    };
}

function speedVectorMinutes(value: number | undefined): number {
    if (value === undefined) {
        return DEFAULT_SPEED_VECTOR_MINUTES;
    }
    if (!(value >= 0) || !Number.isFinite(value)) {
        console.warn(
            `Event config: invalid speedVectorMinutes ${value}, using ${DEFAULT_SPEED_VECTOR_MINUTES}`,
        );
        return DEFAULT_SPEED_VECTOR_MINUTES;
    }
    return value;
}

function parseTime(value: string | undefined, name: string): Date | undefined {
    if (value === undefined) {
        return undefined;
    }
    const date = parseDate(value);
    if (date === undefined) {
        console.warn(`Event config: invalid ${name} time "${value}", ignoring it`);
        return undefined;
    }
    return date;
}

function interval(value: number | undefined, name: string, fallback: number): number {
    if (value === undefined) {
        return fallback;
    }
    if (!(value > 0)) {
        console.warn(
            `Event config: invalid ${name} refresh interval ${value}, using ${fallback} s`,
        );
        return fallback;
    }
    return value;
}

export const config = withDefaults(eventConfig);

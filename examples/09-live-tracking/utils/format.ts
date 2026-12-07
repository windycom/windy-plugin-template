/** Formatting of telemetry, times and dates. */
import bcast from '@windy/broadcast';
import { tsToFormattedTime } from '@windy/format';
import metrics from '@windy/metrics';
import { readable } from 'svelte/store';

import { strings } from '../strings';

import type { Telemetry } from '../model';

export interface FormattedTelemetry {
    readonly label: string;
    readonly value: string;
}

/**
 * Formats a telemetry value with its label, typed values in the user's units. A store, so values are
 * formatted again when the user changes their units in Windy's settings:
 * `entry.telemetry.map($formatTelemetry)`.
 */
export const formatTelemetry = readable(format, set => {
    const update = () => set(telemetry => format(telemetry));
    bcast.on('metricChanged', update);
    return () => bcast.off('metricChanged', update);
});

function format(telemetry: Telemetry): FormattedTelemetry {
    if (telemetry.type === undefined) {
        return { label: telemetry.label, value: telemetry.value };
    }
    const label = telemetry.label ?? strings.telemetry[telemetry.type];
    const { value } = telemetry;
    switch (telemetry.type) {
        case 'speed':
            // From m/s, with one decimal
            return { label, value: metrics.speed.convertValue(value, ' ', undefined, 1) };
        case 'distance':
            // From m
            return { label, value: metrics.distance.convertValue(value, ' ') };
        case 'altitude':
            // From m; Windy's `altitude` metric rounds to hundreds, `elevation` to metres
            return { label, value: metrics.elevation.convertValue(value, ' ') };
        case 'heading':
            return { label, value: `${Math.round(((value % 360) + 360) % 360)}°` };
        case 'duration':
            return { label, value: formatDuration(value) };
    }
}

/** Race time: `18:10:05`, or `2d 03:10:05` from a day up. */
export function formatRaceTime(seconds: number): string {
    const total = Math.max(0, Math.floor(seconds));
    const days = Math.floor(total / 86400);
    const hms = [Math.floor((total % 86400) / 3600), Math.floor((total % 3600) / 60), total % 60]
        .map(n => String(n).padStart(2, '0'))
        .join(':');
    return days > 0 ? `${days}d ${hms}` : hms;
}

/** A duration in the two largest units: `2 d 3 h`, `5 h 12 min`, `12 min`, `40 s`. */
export function formatDuration(seconds: number): string {
    const total = Math.max(0, Math.round(seconds));
    const days = Math.floor(total / 86400);
    const hours = Math.floor((total % 86400) / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    if (days > 0) {
        return `${days} d ${hours} h`;
    }
    if (hours > 0) {
        return `${hours} h ${minutes} min`;
    }
    return minutes > 0 ? `${minutes} min` : `${total} s`;
}

/**
 * The time of day in the user's 12 or 24-hour format, with the date when it's not today: `14:05`,
 * or `21 Jun, 14:05`.
 */
export function formatDateTime(date: Date): string {
    const time = tsToFormattedTime(date.getTime());
    if (date.toDateString() === new Date().toDateString()) {
        return time;
    }
    return `${date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}, ${time}`;
}

/**
 * Up to two initials for the avatar, from the first letter of each word: `Ivana Marić` → `IM`,
 * `Jadranka` → `J`, `(GBR) Team` → `GT`. Words without letters are skipped.
 */
export function initials(name: string): string {
    return name
        .split(/\s+/)
        .map(word => Array.from(word).find(char => /\p{L}/u.test(char)))
        .filter((letter): letter is string => letter !== undefined)
        .slice(0, 2)
        .map(letter => letter.toUpperCase())
        .join('');
}

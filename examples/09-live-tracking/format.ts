/**
 * Formatting of telemetry, times and dates. Pure: the user's units come from Windy's
 * settings (see `units.ts`) and are passed in, so this module is unit-tested.
 */
import { strings } from './strings';

import type { Telemetry } from './model';

export type SpeedUnit = 'kt' | 'km/h' | 'mph' | 'm/s';
export type DistanceUnit = 'km' | 'mi' | 'NM';
export type AltitudeUnit = 'm' | 'ft';

export interface Units {
    readonly speed: SpeedUnit;
    readonly distance: DistanceUnit;
    readonly altitude: AltitudeUnit;
}

export const DEFAULT_UNITS: Units = { speed: 'kt', distance: 'NM', altitude: 'm' };

/** Factors from the base units (m/s, m) to each unit. */
const SPEED: Record<SpeedUnit, number> = {
    kt: 3600 / 1852,
    'km/h': 3.6,
    mph: 3600 / 1609.344,
    'm/s': 1,
};
const DISTANCE: Record<DistanceUnit, number> = { km: 1 / 1000, mi: 1 / 1609.344, NM: 1 / 1852 };
const ALTITUDE: Record<AltitudeUnit, number> = { m: 1, ft: 1 / 0.3048 };

export interface FormattedTelemetry {
    readonly label: string;
    readonly value: string;
}

/** A telemetry value with its label, typed values converted to the user's units. */
export function formatTelemetry(
    telemetry: Telemetry,
    units: Units,
    locale?: string,
): FormattedTelemetry {
    if (telemetry.type === undefined) {
        return { label: telemetry.label, value: telemetry.value };
    }
    const label = telemetry.label ?? strings.telemetry[telemetry.type];
    const { value } = telemetry;
    switch (telemetry.type) {
        case 'speed':
            return {
                label,
                value: `${number(value * SPEED[units.speed], 1, locale)} ${units.speed}`,
            };
        case 'distance': {
            const converted = value * DISTANCE[units.distance];
            const digits = converted < 10 ? 1 : 0;
            return { label, value: `${number(converted, digits, locale)} ${units.distance}` };
        }
        case 'altitude':
            return {
                label,
                value: `${number(value * ALTITUDE[units.altitude], 0, locale)} ${units.altitude}`,
            };
        case 'heading':
            return { label, value: `${Math.round(((value % 360) + 360) % 360)}°` };
        case 'duration':
            return { label, value: formatDuration(value) };
    }
}

const numberFormats = new Map<string, Intl.NumberFormat>();

function number(value: number, maxDigits: number, locale?: string): string {
    const key = `${locale ?? ''}|${maxDigits}`;
    let format = numberFormats.get(key);
    if (format === undefined) {
        format = new Intl.NumberFormat(locale, { maximumFractionDigits: maxDigits });
        numberFormats.set(key, format);
    }
    return format.format(value);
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

/** The time of day, with the date when it's not today: `14:05`, or `21 Jun, 14:05`. */
export function formatDateTime(date: Date, now = new Date(), locale?: string): string {
    const time = date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
    if (date.toDateString() === now.toDateString()) {
        return time;
    }
    const day = date.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
    return `${day}, ${time}`;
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

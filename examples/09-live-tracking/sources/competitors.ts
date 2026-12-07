import { palette } from '../palette';
import { httpUrl, isRecord, nonEmptyString } from './validate';

import type { Competitor, LabelValue } from '../model';

const COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const COUNTRY = /^[a-z]{2}$/i;

/**
 * Parses the competitors JSON. Competitors without a valid `color` get palette colours in
 * list order. Invalid competitors and duplicate IDs are skipped with a warning.
 */
export function parseCompetitorsJson(json: unknown): Competitor[] {
    if (!Array.isArray(json)) {
        throw new Error('Competitors: expected an array');
    }
    const competitors: Competitor[] = [];
    const ids = new Set<string>();
    let nextColor = 0;
    for (const item of json) {
        const id = isRecord(item) ? nonEmptyString(item.id) : undefined;
        const name = isRecord(item) ? nonEmptyString(item.name) : undefined;
        if (!isRecord(item) || id === undefined || name === undefined) {
            console.warn('Competitors: skipping an item without id or name', item);
            continue;
        }
        if (ids.has(id)) {
            console.warn(`Competitors: skipping duplicate id "${id}"`);
            continue;
        }
        ids.add(id);

        let color = nonEmptyString(item.color);
        if (color !== undefined && !COLOR.test(color)) {
            console.warn(`Competitors: invalid color "${color}" for "${id}", using the palette`);
            color = undefined;
        }
        const country = nonEmptyString(item.country);

        competitors.push({
            id,
            name,
            shortName: nonEmptyString(item.shortName),
            boat: nonEmptyString(item.boat),
            category: nonEmptyString(item.category),
            code: nonEmptyString(item.code),
            country:
                country !== undefined && COUNTRY.test(country) ? country.toUpperCase() : undefined,
            color: color ?? palette[nextColor++ % palette.length],
            photo: httpUrl(item.photo),
            link: httpUrl(item.link),
            extra: parseExtra(item.extra),
        });
    }
    return competitors;
}

function parseExtra(value: unknown): LabelValue[] {
    if (!Array.isArray(value)) {
        return [];
    }
    return value.flatMap(item => {
        const label = isRecord(item) ? nonEmptyString(item.label) : undefined;
        const text = isRecord(item) ? nonEmptyString(item.value) : undefined;
        return label !== undefined && text !== undefined ? [{ label, value: text }] : [];
    });
}

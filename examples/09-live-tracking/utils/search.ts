/** Searching competitors by name, boat or code, and filtering them by category, as pure functions. */
import type { Competitor } from '../model';

/** Letters that Unicode doesn't decompose into a base letter and a diacritic. */
const FOLDED: Readonly<Record<string, string>> = {
    đ: 'd',
    ł: 'l',
    ø: 'o',
    ß: 'ss',
    æ: 'ae',
    œ: 'oe',
    ı: 'i',
};

/** Lower case without diacritics: `Marić` → `maric`, `Đurić` → `duric`. */
export function normalize(text: string): string {
    return text
        .toLowerCase()
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .replace(/[đłøßæœı]/g, char => FOLDED[char]);
}

/**
 * Whether the competitor matches the query: every word of the query is part of their name, short
 * name, boat or code, ignoring case and diacritics. The code also matches without its spaces, so
 * `cro12` finds `CRO 12`. An empty query matches everyone.
 */
export function matchesQuery(competitor: Competitor, query: string): boolean {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    const { name, shortName, boat, code } = competitor;
    const text = normalize(
        [name, shortName, boat, code, code?.replace(/\s+/g, '')]
            .filter(value => value !== undefined)
            .join('\n'),
    );
    return words.every(word => text.includes(word));
}

/** The IDs of the competitors matching a query, or undefined for an empty query (no search). */
export function searchMatches(
    competitors: Iterable<Competitor>,
    query: string,
): ReadonlySet<string> | undefined {
    if (query.trim() === '') {
        return undefined;
    }
    const ids = new Set<string>();
    for (const competitor of competitors) {
        if (matchesQuery(competitor, query)) {
            ids.add(competitor.id);
        }
    }
    return ids;
}

/** The competitors' categories, in the order they first appear. */
export function categoriesOf(competitors: Iterable<Competitor>): string[] {
    const categories = new Set<string>();
    for (const { category } of competitors) {
        if (category !== undefined) {
            categories.add(category);
        }
    }
    return [...categories];
}

/** The IDs of the competitors in a category, or undefined for all categories. */
export function categoryIds(
    competitors: Iterable<Competitor>,
    category: string | undefined,
): ReadonlySet<string> | undefined {
    if (category === undefined) {
        return undefined;
    }
    const ids = new Set<string>();
    for (const competitor of competitors) {
        if (competitor.category === category) {
            ids.add(competitor.id);
        }
    }
    return ids;
}

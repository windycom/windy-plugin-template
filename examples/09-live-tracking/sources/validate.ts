/** Helpers for validating untrusted source data. */

export function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isFiniteNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
}

/** A non-empty trimmed string, or undefined. */
export function nonEmptyString(value: unknown): string | undefined {
    return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
}

/** The URL if it's absolute http(s), so `javascript:` and similar links never reach the page. */
export function httpUrl(value: unknown): string | undefined {
    const str = nonEmptyString(value);
    if (str === undefined) {
        return undefined;
    }
    try {
        const url = new URL(str);
        return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined;
    } catch {
        return undefined;
    }
}

/** A valid date from an ISO 8601 or RFC 822 string, or undefined. */
export function parseDate(value: unknown): Date | undefined {
    if (typeof value !== 'string' || value.trim() === '') {
        return undefined;
    }
    const date = new Date(value);
    return isNaN(date.getTime()) ? undefined : date;
}

/** Parses an XML document, throwing on malformed XML. */
export function parseXml(text: string): Document {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length > 0) {
        throw new Error('Malformed XML');
    }
    return doc;
}

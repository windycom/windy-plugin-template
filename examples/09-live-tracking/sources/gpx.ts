import { parseXml } from './validate';

import type { LatLon, Track } from '../model';

/**
 * Parses a GPX file: all `<trkpt>` in document order. A file without track points gives
 * an empty track; malformed XML throws. Invalid points are skipped with a warning.
 */
export function parseGpx(text: string): Track {
    return { points: readPoints(parseGpxXml(text), 'trkpt') };
}

/**
 * Parses the course GPX: the route points (`<rtept>`) in document order, or the track points if
 * there are none, so a course drawn as a track works too. Malformed XML throws.
 */
export function parseCourseGpx(text: string): LatLon[] {
    const doc = parseGpxXml(text);
    const route = readPoints(doc, 'rtept');
    return route.length > 0 ? route : readPoints(doc, 'trkpt');
}

function parseGpxXml(text: string): Document {
    const doc = parseXml(text);
    if (doc.documentElement.localName !== 'gpx') {
        throw new Error('GPX: missing <gpx> root element');
    }
    return doc;
}

/** The points of the given element name; invalid ones are skipped with a warning. */
function readPoints(doc: Document, name: 'trkpt' | 'rtept'): LatLon[] {
    const points: LatLon[] = [];
    let invalid = 0;
    for (const point of Array.from(doc.getElementsByTagNameNS('*', name))) {
        const lat = parseFloat(point.getAttribute('lat') ?? '');
        const lon = parseFloat(point.getAttribute('lon') ?? '');
        if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
            points.push({ lat, lon });
        } else {
            invalid++;
        }
    }
    if (invalid > 0) {
        console.warn(`GPX: skipped ${invalid} invalid points (<${name}>)`);
    }
    return points;
}

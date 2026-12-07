import type { LatLon, Telemetry } from '../model';

/** Initial bearing from `a` to `b` in degrees clockwise from north, 0–360. */
export function bearing(a: LatLon, b: LatLon): number {
    const rad = Math.PI / 180;
    const dLon = (b.lon - a.lon) * rad;
    const y = Math.sin(dLon) * Math.cos(b.lat * rad);
    const x =
        Math.cos(a.lat * rad) * Math.sin(b.lat * rad) -
        Math.sin(a.lat * rad) * Math.cos(b.lat * rad) * Math.cos(dLon);
    return (Math.atan2(y, x) / rad + 360) % 360;
}

/**
 * The direction of travel: the `heading` telemetry value, otherwise the bearing between the last two
 * distinct track points, otherwise undefined.
 */
export function courseDirection(
    points: ReadonlyArray<LatLon>,
    telemetry: ReadonlyArray<Telemetry> = [],
): number | undefined {
    const heading = telemetry.find(t => t.type === 'heading');
    if (heading?.type === 'heading') {
        return ((heading.value % 360) + 360) % 360;
    }
    const last = points.at(-1);
    for (let i = points.length - 2; last !== undefined && i >= 0; i--) {
        if (points[i].lat !== last.lat || points[i].lon !== last.lon) {
            return bearing(points[i], last);
        }
    }
    return undefined;
}

/**
 * The marker direction: the direction of travel, otherwise a direction derived from the
 * ID, so it looks random but stays the same.
 */
export function markerHeading(
    id: string,
    points: ReadonlyArray<LatLon>,
    telemetry: ReadonlyArray<Telemetry> = [],
): number {
    const direction = courseDirection(points, telemetry);
    if (direction !== undefined) {
        return direction;
    }
    let hash = 0;
    for (const char of id) {
        hash = (hash * 31 + char.charCodeAt(0)) % 360;
    }
    return hash;
}

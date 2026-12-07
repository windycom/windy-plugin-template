/** The speed vector of the selected competitor, as pure functions. */
import { courseDirection } from './heading';

import type { CompetitorStatus, LatLon, Telemetry } from '../model';

/** Mean Earth radius in metres. */
const EARTH_RADIUS = 6_371_000;

/** The point `distance` metres from `from` in the direction `bearing` (degrees from north). */
export function destination(from: LatLon, bearing: number, distance: number): LatLon {
    const rad = Math.PI / 180;
    const angle = distance / EARTH_RADIUS;
    const lat1 = from.lat * rad;
    const theta = bearing * rad;
    const lat2 = Math.asin(
        Math.sin(lat1) * Math.cos(angle) + Math.cos(lat1) * Math.sin(angle) * Math.cos(theta),
    );
    const lon2 =
        from.lon * rad +
        Math.atan2(
            Math.sin(theta) * Math.sin(angle) * Math.cos(lat1),
            Math.cos(angle) - Math.sin(lat1) * Math.sin(lat2),
        );
    // Longitude normalised to -180–180
    return { lat: lat2 / rad, lon: ((((lon2 / rad + 540) % 360) + 360) % 360) - 180 };
}

/**
 * Where the competitor will be in `minutes` at the current speed and direction: from the last track
 * point, with the `speed` telemetry value and the direction of travel. Undefined unless they're
 * racing with a known, positive speed and a direction.
 */
export function speedVector(
    points: ReadonlyArray<LatLon>,
    telemetry: ReadonlyArray<Telemetry>,
    status: CompetitorStatus,
    minutes: number,
): { readonly from: LatLon; readonly to: LatLon } | undefined {
    const from = points.at(-1);
    const speed = telemetry.find(t => t.type === 'speed');
    const direction = courseDirection(points, telemetry);
    if (
        from === undefined ||
        status !== 'racing' ||
        speed?.type !== 'speed' ||
        !(speed.value > 0) ||
        direction === undefined ||
        !(minutes > 0)
    ) {
        return undefined;
    }
    return { from, to: destination(from, direction, speed.value * minutes * 60) };
}

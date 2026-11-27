/** The user's units from Windy's settings, for `format.ts`. */
import metrics from '@windy/metrics';

import { DEFAULT_UNITS } from './format';

import type { AltitudeUnit, DistanceUnit, SpeedUnit, Units } from './format';

export function getUnits(): Units {
    return {
        speed: pick<SpeedUnit>(
            metrics.speed?.metric,
            ['kt', 'km/h', 'mph', 'm/s'],
            DEFAULT_UNITS.speed,
        ),
        distance: pick<DistanceUnit>(
            metrics.distance?.metric,
            ['km', 'mi', 'NM'],
            DEFAULT_UNITS.distance,
        ),
        altitude: pick<AltitudeUnit>(metrics.altitude?.metric, ['m', 'ft'], DEFAULT_UNITS.altitude),
    };
}

/** The unit if it's one `format.ts` supports, otherwise the default. */
function pick<T extends string>(
    unit: string | undefined,
    supported: ReadonlyArray<T>,
    fallback: T,
): T {
    return supported.find(u => u === unit) ?? fallback;
}

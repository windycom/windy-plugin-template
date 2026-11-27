/** The event lifecycle phase. Without start and end, the event is always live. */
export type Phase = 'before' | 'live' | 'ended';

export function getPhase(now: Date, start?: Date, end?: Date): Phase {
    if (end !== undefined && now >= end) {
        return 'ended';
    }
    if (start !== undefined && now < start) {
        return 'before';
    }
    return 'live';
}

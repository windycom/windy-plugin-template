/**
 * The competitor marker: replace the boat shape for other kinds of races. Markers are HTML elements
 * outside the plugin's component tree, so their styles are global, in `markerCss`.
 */
import type { Competitor } from '../model';

export const MARKER_SIZE = 24;
export const VECTOR_END_SIZE = 8;

/** Labels show from this zoom level up, and always for the selected competitor. */
const LABEL_MIN_ZOOM = 10;
const MAX_ZOOM = 22;

/**
 * The marker's HTML: a boat shape pointing north, rotated to `heading`, with a label and a tooltip
 * with the name and the boat, shown on hover. `data-id` identifies the competitor for hover handling.
 */
export function markerHtml(competitor: Competitor, heading: number, selected: boolean): string {
    const label = competitor.code ?? competitor.shortName ?? competitor.name;
    const tooltip = competitor.boat ? `${competitor.name} · ${competitor.boat}` : competitor.name;
    return `<div class="lt-marker${selected ? ' lt-marker--selected' : ''}" data-id="${escapeHtml(competitor.id)}">
    <svg class="lt-marker__shape" viewBox="0 0 24 24" width="${MARKER_SIZE}" height="${MARKER_SIZE}" style="transform: rotate(${Math.round(heading)}deg)">
        <path d="M12 2 C16.5 8 17 14 15.5 21 L8.5 21 C7 14 7.5 8 12 2 Z" fill="${competitor.color}" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/>
    </svg>
    <span class="lt-marker__label">${escapeHtml(label)}</span>
    <span class="lt-marker__tooltip">${escapeHtml(tooltip)}</span>
</div>`;
}

const labelZoomSelectors = Array.from(
    { length: MAX_ZOOM - LABEL_MIN_ZOOM + 1 },
    (_, i) => `body.zoom${LABEL_MIN_ZOOM + i} .lt-marker__label`,
).join(',\n');

/** Global marker styles. Label visibility uses the `zoomN` class Windy puts on `<body>`. */
export const markerCss = `
.lt-marker {
    position: relative;
    width: ${MARKER_SIZE}px;
    height: ${MARKER_SIZE}px;
}
.lt-marker__shape {
    display: block;
    filter: drop-shadow(0 0 2px rgba(0, 0, 0, 0.6));
}
.lt-marker__label {
    display: none;
    position: absolute;
    left: ${MARKER_SIZE + 2}px;
    top: 50%;
    transform: translateY(-50%);
    white-space: nowrap;
    color: #fff;
    font-size: 12px;
    font-weight: bold;
    text-shadow: 0 0 3px #000, 0 0 3px #000;
    pointer-events: none;
}
${labelZoomSelectors},
.lt-marker--selected .lt-marker__label {
    display: block;
}
.lt-marker__tooltip {
    display: none;
    position: absolute;
    left: 50%;
    bottom: ${MARKER_SIZE + 4}px;
    transform: translateX(-50%);
    padding: 3px 8px;
    border-radius: 4px;
    background: #fff;
    color: #333;
    font-size: 13px;
    white-space: nowrap;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
    pointer-events: none;
}
/* Only where hovering is possible: on touch screens a tap would leave the tooltip shown */
@media (hover: hover) {
    .lt-marker:hover .lt-marker__tooltip {
        display: block;
    }
}
.lt-vector-end {
    width: ${VECTOR_END_SIZE}px;
    height: ${VECTOR_END_SIZE}px;
    box-sizing: border-box;
    border: 1.5px solid #fff;
    border-radius: 50%;
    pointer-events: none;
}
.lt-vector-end__label {
    position: absolute;
    left: ${VECTOR_END_SIZE + 3}px;
    top: 50%;
    transform: translateY(-50%);
    white-space: nowrap;
    color: #fff;
    font-size: 11px;
    text-shadow: 0 0 3px #000, 0 0 3px #000;
}
`;

/** The end of the speed vector: a dot in the competitor's colour with a label. */
export function vectorEndHtml(color: string, label: string): string {
    return `<div class="lt-vector-end" style="background: ${escapeHtml(color)}"><span class="lt-vector-end__label">${escapeHtml(label)}</span></div>`;
}

/** The competitor ID of the marker containing `target`, if any. */
export function markerId(target: EventTarget | null): string | undefined {
    const marker = target instanceof Element ? target.closest('.lt-marker') : null;
    return marker instanceof HTMLElement ? marker.dataset.id : undefined;
}

export function escapeHtml(text: string): string {
    return text.replace(
        /[&<>"']/g,
        char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!,
    );
}

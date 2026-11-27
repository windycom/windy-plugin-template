/**
 * All map layers: the map features KML, the course, one track and one marker per competitor. The
 * only module using `@windy/map`. Lives as long as the tracking session (see `state/session.ts`), not the
 * panel.
 */
import { map as windyMap } from '@windy/map';
import { isMobile, isTablet } from '@windy/rootScope';
import { derived, get, writable } from 'svelte/store';

import { config } from '../config';
import { loadCourse, loadMapFeatures } from '../sources';
import { strings } from '../strings';
import { markerHeading } from './heading';
import {
    MARKER_SIZE,
    VECTOR_END_SIZE,
    markerCss,
    markerHtml,
    markerId,
    vectorEndHtml,
} from './marker';
import { speedVector } from './vector';

import type { Competitor, LatLon, Track } from '../model';
import type { TrackingState } from '../state/state';
import type { Readable, Unsubscriber } from 'svelte/store';

const map = windyMap as L.LeafletGlMap;

/** Track styles: the selected track is thicker, the hovered one emphasised, others fade. */
const TRACK_STYLES = {
    normal: { weight: 2, opacity: 0.8 },
    hovered: { weight: 3, opacity: 1 },
    selected: { weight: 4, opacity: 1 },
    faded: { weight: 2, opacity: 0.25 },
};
type TrackStyle = keyof typeof TRACK_STYLES;

/** The course, dashed: the planned route for everyone, ahead of the boats too. */
const COURSE_STYLE = { color: '#ffffff', weight: 2, opacity: 0.7, dashArray: '8 6' };

/** The selected competitor's speed vector. */
const VECTOR_STYLE = { weight: 2, opacity: 1, dashArray: '6 4' };

/** Leaflet GL zoom level when centring on a competitor. */
const CENTER_ZOOM = 11;
/** Fitting never zooms in further than this, e.g. for tracks of a single point. */
const MAX_FIT_ZOOM = 14;

/** Moving further than this between mousedown and click means a drag, not a click. */
const CLICK_TOLERANCE = 4;

/**
 * Keeps the fitted view clear of Windy's controls on the map: the search at the top, the layer menu
 * on the right (desktop only) and the timeline at the bottom. The parts of the map under the right
 * pane or the mobile sheet are added to it, see `hiddenInsets()`.
 */
const FIT_PADDING = isMobile
    ? { top: 60, right: 20, bottom: 20, left: 20 }
    : isTablet
      ? { top: 60, right: 20, bottom: 100, left: 20 }
      : { top: 60, right: 160, bottom: 100, left: 40 };

type Padding = typeof FIT_PADDING;

/** The mobile sheet's height (`--lt-sheet-height`), assumed while it isn't on the page yet. */
const SHEET_FALLBACK = 220;

interface CompetitorLayers {
    line: L.Polyline;
    marker: L.Marker;
    color: string;
    html: string;
    style: TrackStyle;
}

export class MapLayers {
    private readonly layers = new Map<string, CompetitorLayers>();
    private features: L.KML | undefined;
    private course: L.Polyline | undefined;
    /** Whether the map features and the course have loaded (or failed), so the view can be set. */
    private featuresSettled = false;
    private vector: { line: L.Polyline; end: L.Marker; html: string } | undefined;
    private readonly style: HTMLStyleElement;
    private readonly unsubscribers: Unsubscriber[];
    /** Aborts loading the map features and the course. */
    private readonly controller = new AbortController();
    private viewSet = false;
    /** Bumped when layers are added, so they're styled too. */
    private readonly layersVersion = writable(0);
    private mouseDown = { x: 0, y: 0 };

    /** The plugin's right pane while open, which lies over the map in narrow windows and on tablets. */
    pane: HTMLElement | undefined;
    /** The mobile sheet while open, which lies over the bottom of the map. */
    sheet: HTMLElement | undefined;

    /** @param reopen Opens the panel again, when a marker is clicked while it's closed. */
    constructor(
        private readonly state: TrackingState,
        private readonly reopen: () => void,
    ) {
        this.style = document.createElement('style');
        this.style.textContent = markerCss;
        document.head.appendChild(this.style);
        // Leaflet GL doesn't fire mouse events on our markers, so they use delegated DOM events.
        // Clicks are caught in the capture phase and stopped, so they never reach the map and don't
        // open Windy's forecast picker. Tracks aren't interactive.
        document.addEventListener('pointerover', this.onHover);
        document.addEventListener('pointerout', this.onHover);
        document.addEventListener('mousedown', this.onMouseDown, true);
        document.addEventListener('click', this.onClick, true);

        if (config.view !== undefined) {
            map.setView([config.view.lat, config.view.lon], config.view.zoom);
            this.viewSet = true;
        }
        void this.addMapFeatures();

        // Each one runs now and whenever one of the stores it reads changes
        this.unsubscribers = [
            watch(
                [
                    state.competitors,
                    state.tracks,
                    state.leaderboard,
                    state.selectedId,
                    state.centerRequest,
                ],
                () => this.reconcile(),
            ),
            watch([state.selectedId, state.hoveredId, state.emphasised, this.layersVersion], () =>
                this.applyStyles(),
            ),
            watch([state.centerRequest, state.tracks], () => this.center()),
            watch([state.fitRequest], () => this.fitAll()),
            watch([state.selectedId, state.tracks, state.entries, state.competitorsById], () =>
                this.drawVector(),
            ),
        ];
    }

    destroy(): void {
        this.unsubscribers.forEach(unsubscribe => unsubscribe());
        this.controller.abort();
        for (const { line, marker } of this.layers.values()) {
            line.remove();
            marker.remove();
        }
        this.layers.clear();
        this.removeVector();
        this.features?.remove();
        this.course?.remove();
        this.style.remove();
        document.removeEventListener('pointerover', this.onHover);
        document.removeEventListener('pointerout', this.onHover);
        document.removeEventListener('mousedown', this.onMouseDown, true);
        document.removeEventListener('click', this.onClick, true);
    }

    /**
     * Hovering a marker with a mouse emphasises the track. Touch is ignored: a tap's
     * hover never ends, so the track would stay emphasised (tablets get the desktop UI).
     */
    private readonly onHover = (event: PointerEvent): void => {
        const id = markerId(event.target);
        if (
            event.pointerType !== 'mouse' ||
            id === undefined ||
            markerId(event.relatedTarget) === id
        ) {
            return;
        }
        if (event.type === 'pointerover') {
            this.state.hoveredId.set(id);
        } else {
            this.state.unhover(id);
        }
    };

    private readonly onMouseDown = (event: MouseEvent): void => {
        this.mouseDown = { x: event.clientX, y: event.clientY };
    };

    /**
     * Clicking a marker toggles the selection; the map doesn't move. With the panel
     * closed, it selects the competitor and opens the panel.
     */
    private readonly onClick = (event: MouseEvent): void => {
        const id = markerId(event.target);
        if (id === undefined) {
            return;
        }
        event.stopPropagation();
        const moved = Math.hypot(
            event.clientX - this.mouseDown.x,
            event.clientY - this.mouseDown.y,
        );
        if (moved > CLICK_TOLERANCE) {
            return;
        }
        if (get(this.state.panelOpen)) {
            this.state.toggle(id);
        } else {
            this.state.select(id);
            this.reopen();
        }
    };

    /** Adds, updates and removes competitor layers to match the state. */
    private reconcile(): void {
        const competitors = get(this.state.competitors).data ?? [];
        const tracks = get(this.state.tracks);
        const selectedId = get(this.state.selectedId);
        const telemetry = new Map(
            (get(this.state.leaderboard).data?.entries ?? []).map(e => [e.id, e.telemetry]),
        );

        const shown = new Set<string>();
        for (const competitor of competitors) {
            const track = tracks.get(competitor.id);
            if (track === undefined || track.points.length === 0) {
                continue;
            }
            shown.add(competitor.id);
            const heading = markerHeading(
                competitor.id,
                track.points,
                telemetry.get(competitor.id),
            );
            const html = markerHtml(competitor, heading, competitor.id === selectedId);
            this.update(competitor, track, html);
        }

        for (const [id, { line, marker }] of this.layers) {
            if (!shown.has(id)) {
                line.remove();
                marker.remove();
                this.layers.delete(id);
            }
        }

        // Once the map features are known, which take precedence
        if (this.featuresSettled) {
            this.setInitialView();
        }
    }

    /** Styles the tracks for the selection and hover, and brings the emphasised ones to the front. */
    private applyStyles(): void {
        const selectedId = get(this.state.selectedId);
        const hoveredId = get(this.state.hoveredId);
        const emphasised = get(this.state.emphasised);
        for (const [id, layers] of this.layers) {
            let style: TrackStyle = 'normal';
            if (id === selectedId) {
                style = 'selected';
            } else if (id === hoveredId) {
                style = 'hovered';
            } else if (selectedId !== undefined || (emphasised && !emphasised.has(id))) {
                // Others fade while a competitor is selected, and those not matching the search
                // or outside the top 10 while the leaderboard is collapsed
                style = 'faded';
            }
            if (layers.style !== style) {
                layers.line.setStyle(TRACK_STYLES[style]);
                layers.marker.setZIndexOffset(style === 'selected' ? 1000 : 0);
                layers.style = style;
            }
        }

        // On every run, including when tracks are added, so a new track never ends up above them;
        // the selected track ends up on top of the hovered one
        for (const id of [hoveredId, selectedId]) {
            if (id !== undefined) {
                this.layers.get(id)?.line.bringToFront();
            }
        }
    }

    /** Draws, moves or removes the selected competitor's speed vector. */
    private drawVector(): void {
        const selectedId = get(this.state.selectedId);
        const entry = get(this.state.entries).find(e => e.id === selectedId);
        const track = selectedId === undefined ? undefined : get(this.state.tracks).get(selectedId);
        const color =
            selectedId === undefined
                ? undefined
                : get(this.state.competitorsById).get(selectedId)?.color;
        const vector =
            entry && track && color
                ? speedVector(
                      track.points,
                      entry.telemetry,
                      entry.status,
                      config.speedVectorMinutes,
                  )
                : undefined;
        if (vector === undefined || color === undefined) {
            this.removeVector();
            return;
        }

        const latLngs: L.LatLngTuple[] = [
            [vector.from.lat, vector.from.lon],
            [vector.to.lat, vector.to.lon],
        ];
        const html = vectorEndHtml(color, strings.inMinutes(config.speedVectorMinutes));
        if (this.vector === undefined) {
            const line = new L.Polyline(latLngs, { ...VECTOR_STYLE, color }).addTo(map);
            const end = new L.Marker(latLngs[1], {
                icon: createVectorEndIcon(html),
                interactive: false,
                keyboard: false,
            }).addTo(map);
            this.vector = { line, end, html };
            return;
        }
        this.vector.line.setLatLngs(latLngs);
        this.vector.line.setStyle({ color });
        this.vector.end.setLatLng(latLngs[1]);
        if (this.vector.html !== html) {
            this.vector.end.setIcon(createVectorEndIcon(html));
            this.vector.html = html;
        }
    }

    private removeVector(): void {
        this.vector?.line.remove();
        this.vector?.end.remove();
        this.vector = undefined;
    }

    /** Centres on a requested competitor once their position is known. */
    private center(): void {
        const request = get(this.state.centerRequest);
        const track = request && get(this.state.tracks).get(request.id);
        if (request === undefined || track === undefined) {
            return;
        }
        // A competitor without track points has no position to centre on
        const position = track.points.at(-1);
        if (position !== undefined) {
            // Centred in the visible part of the map, beside the pane or above the sheet
            const { top, right, bottom, left } = this.hiddenInsets();
            const point = map.project([position.lat, position.lon], CENTER_ZOOM);
            const center = map.unproject(
                [point.x + (right - left) / 2, point.y + (bottom - top) / 2],
                CENTER_ZOOM,
            );
            // Leaflet GL's own flyTo() doesn't animate, MapLibre's does. MapLibre takes [lon, lat],
            // and its zoom levels are one below Leaflet GL's.
            map.maplibreMap.flyTo({
                center: [center.lng, center.lat],
                zoom: CENTER_ZOOM - 1,
                speed: 1.4,
            });
            this.viewSet = true;
        }
        this.state.centerRequest.set(undefined);
    }

    private update(competitor: Competitor, track: Track, html: string): void {
        const latLngs = track.points.map((p): L.LatLngTuple => [p.lat, p.lon]);
        const position = latLngs[latLngs.length - 1];
        const existing = this.layers.get(competitor.id);

        if (existing === undefined) {
            const line = new L.Polyline(latLngs, {
                ...TRACK_STYLES.normal,
                color: competitor.color,
            }).addTo(map);
            const marker = new L.Marker(position, { icon: createIcon(html) }).addTo(map);
            this.layers.set(competitor.id, {
                line,
                marker,
                color: competitor.color,
                html,
                style: 'normal',
            });
            this.layersVersion.update(version => version + 1);
            return;
        }

        existing.line.setLatLngs(latLngs);
        existing.marker.setLatLng(position);
        if (existing.color !== competitor.color) {
            existing.line.setStyle({ color: competitor.color });
            existing.color = competitor.color;
        }
        if (existing.html !== html) {
            // Updated in place: replacing the icon element would lose its hover state
            const element = existing.marker.getElement();
            if (element === null) {
                existing.marker.setIcon(createIcon(html));
            } else {
                element.innerHTML = html;
            }
            existing.html = html;
        }
    }

    /** Loads the map features and the course, and shows them below the tracks. */
    private async addMapFeatures(): Promise<void> {
        const { signal } = this.controller;
        const notShown = (what: string, error: unknown): undefined => {
            if (!signal.aborted) {
                console.warn(`${what}: not shown`, error);
            }
            return undefined;
        };
        const [features, course] = await Promise.all([
            loadMapFeatures(signal).then(createFeatures, error => notShown('Map features', error)),
            loadCourse(signal).then(createCourse, error => notShown('Course', error)),
        ]);
        if (signal.aborted) {
            return;
        }
        // Below the tracks, which may be on the map already; the course above the map features
        this.course = course?.addTo(map).bringToBack();
        this.features = features?.addTo(map).bringToBack();
        this.featuresSettled = true;
        this.setInitialView();
    }

    /**
     * Unless the view is set already (by the config or centring on a competitor), fits the map
     * features and the course, otherwise all tracks once they load.
     */
    private setInitialView(): void {
        if (this.viewSet || get(this.state.centerRequest) !== undefined) {
            return;
        }
        const corners = [this.features, this.course].flatMap(layer => {
            const layerBounds = layer?.getBounds();
            return layerBounds?.isValid()
                ? [layerBounds.getSouthWest(), layerBounds.getNorthEast()]
                : [];
        });
        const bounds = new L.LatLngBounds(corners);
        if (bounds.isValid()) {
            fitView(bounds, false, this.fitPadding());
            this.viewSet = true;
        } else {
            this.fitTracks();
        }
    }

    /**
     * The parts of the map that aren't visible: outside the window, under the right pane (which
     * lies over the map in narrow windows and on tablets) or under the mobile sheet.
     */
    private hiddenInsets(): Padding {
        const mapRect = map.getContainer().getBoundingClientRect();
        const visibleRight = Math.min(
            window.innerWidth,
            this.pane?.getBoundingClientRect().left ?? Infinity,
        );
        const sheetTop =
            this.sheet?.getBoundingClientRect().top ??
            (isMobile ? window.innerHeight - SHEET_FALLBACK : Infinity);
        const visibleBottom = Math.min(window.innerHeight, sheetTop);
        return {
            top: Math.max(0, -mapRect.top),
            right: Math.max(0, mapRect.right - visibleRight),
            bottom: Math.max(0, mapRect.bottom - visibleBottom),
            left: Math.max(0, -mapRect.left),
        };
    }

    /** `FIT_PADDING` plus the parts of the map that aren't visible. */
    private fitPadding(): Padding {
        const hidden = this.hiddenInsets();
        return {
            top: FIT_PADDING.top + hidden.top,
            right: FIT_PADDING.right + hidden.right,
            bottom: FIT_PADDING.bottom + hidden.bottom,
            left: FIT_PADDING.left + hidden.left,
        };
    }

    private fitTracks(): void {
        const bounds = this.trackBounds();
        if (bounds !== undefined) {
            fitView(bounds, false, this.fitPadding());
            this.viewSet = true;
        }
    }

    /** Fits all tracks on request, animated like centring. */
    private fitAll(): void {
        if (get(this.state.fitRequest) === undefined) {
            return;
        }
        const bounds = this.trackBounds();
        if (bounds !== undefined) {
            fitView(bounds, true, this.fitPadding());
            this.viewSet = true;
        }
        this.state.fitRequest.set(undefined);
    }

    /** The bounds of all tracks on the map, if any. */
    private trackBounds(): L.LatLngBounds | undefined {
        const corners = [...this.layers.values()].flatMap(({ line }) => {
            const lineBounds = line.getBounds();
            return [lineBounds.getSouthWest(), lineBounds.getNorthEast()];
        });
        const bounds = new L.LatLngBounds(corners);
        return bounds.isValid() ? bounds : undefined;
    }
}

/**
 * Shows the bounds as large as possible inside the padding. Leaflet GL's `fitBounds()` isn't used,
 * because it snaps to whole zoom levels (up to half the possible size), and neither is MapLibre's,
 * whose padding doesn't match the visible map. The view is computed here and set through MapLibre,
 * whose zoom levels are one below Leaflet GL's; `animate` flies there like centring.
 */
function fitView(bounds: L.LatLngBounds, animate: boolean, padding: Padding): void {
    const { top, right, bottom, left } = padding;
    const size = map.getSize();
    const zoomNow = map.getZoom();
    const swNow = map.project(bounds.getSouthWest(), zoomNow);
    const neNow = map.project(bounds.getNorthEast(), zoomNow);
    const scale = Math.min(
        (size.x - left - right) / Math.abs(neNow.x - swNow.x),
        (size.y - top - bottom) / Math.abs(swNow.y - neNow.y),
    );
    const zoom = Math.min(zoomNow + Math.log2(scale), MAX_FIT_ZOOM);

    // The centre of the bounds, shifted so they're centred in the area inside the padding
    const sw = map.project(bounds.getSouthWest(), zoom);
    const ne = map.project(bounds.getNorthEast(), zoom);
    const center = map.unproject(
        [(sw.x + ne.x + right - left) / 2, (sw.y + ne.y + bottom - top) / 2],
        zoom,
    );
    const view = { center: [center.lng, center.lat] as [number, number], zoom: zoom - 1 };
    if (animate) {
        map.maplibreMap.flyTo({ ...view, speed: 1.4 });
    } else {
        map.maplibreMap.jumpTo(view);
    }
}

/** Calls `callback` now and whenever one of the stores changes. */
function watch(stores: [Readable<unknown>, ...Array<Readable<unknown>>], callback: () => void) {
    return derived(stores, () => ({})).subscribe(callback);
}

function createFeatures(kml: Document | undefined): L.KML | undefined {
    return kml === undefined ? undefined : new L.KML(kml);
}

/** The course as a dashed line, if it has at least two points. */
function createCourse(points: LatLon[]): L.Polyline | undefined {
    if (points.length < 2) {
        return undefined;
    }
    return new L.Polyline(
        points.map((p): L.LatLngTuple => [p.lat, p.lon]),
        COURSE_STYLE,
    );
}

function createVectorEndIcon(html: string): L.DivIcon {
    return new L.DivIcon({
        html,
        className: 'lt-marker-icon',
        iconSize: [VECTOR_END_SIZE, VECTOR_END_SIZE],
        iconAnchor: [VECTOR_END_SIZE / 2, VECTOR_END_SIZE / 2],
    });
}

function createIcon(html: string): L.DivIcon {
    return new L.DivIcon({
        html,
        className: 'lt-marker-icon',
        iconSize: [MARKER_SIZE, MARKER_SIZE],
        iconAnchor: [MARKER_SIZE / 2, MARKER_SIZE / 2],
    });
}

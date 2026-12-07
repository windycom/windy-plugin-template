/**
 * The tracking session: the store and the map layers outlive the panel. Opening
 * the panel starts a session or continues the one left on the map; closing it leaves the tracks on
 * the map. A small box on the map, shown for the whole session, opens the panel; its ✕ ends it all.
 * On phones, closing the panel ends the session, without a box.
 */
import bcast from '@windy/broadcast';
import { get } from 'svelte/store';
import { isMobile } from '@windy/rootScope';

import MapBox from '../components/shared/MapBox.svelte';
import { MapLayers } from '../map';
import pluginConfig from '../pluginConfig';
import { TrackingState } from './state';

interface Session {
    readonly tracking: TrackingState;
    readonly mapLayers: MapLayers;
    readonly box?: MapBox;
}

let session: Session | undefined;

/** Called when the panel opens. */
export function panelOpened(): Session {
    if (session === undefined) {
        const tracking = new TrackingState();
        tracking.start();
        session = {
            tracking,
            mapLayers: new MapLayers(tracking, openPanel),
            box: isMobile ? undefined : mountBox(),
        };
    }
    session.tracking.panelOpen.set(true);
    return session;
}

/** Called when the panel closes: the tracks and the box stay, except on phones. */
export function panelClosed(): void {
    if (session === undefined) {
        return;
    }
    session.tracking.panelOpen.set(false);
    if (isMobile) {
        end();
        return;
    }
    session.tracking.hoveredId.set(undefined);
    session.mapLayers.pane = undefined;
}

/**
 * Mounts the box where Windy puts embedded plugins on desktop, above its right-bottom controls, so it
 * moves and hides with them. Without that place, it's fixed on `<body>`.
 */
function mountBox(): MapBox {
    const embedded = document.querySelector<HTMLElement>('[data-plugin="above-rhbottom"]');
    return new MapBox({
        target: embedded ?? document.body,
        props: {
            title: pluginConfig.title,
            docked: embedded !== null,
            onopen: openPanel,
            onclose: end,
        },
    });
}

function openPanel(): void {
    bcast.emit('rqstOpen', pluginConfig.name, undefined);
}

/** Removes everything from the map, stops refreshing and closes the panel; the next open starts afresh. */
function end(): void {
    if (session === undefined) {
        return;
    }
    const { tracking, mapLayers, box } = session;
    // Forgotten first, so closing the panel below doesn't touch it
    session = undefined;
    box?.$destroy();
    mapLayers.destroy();
    tracking.stop();
    if (get(tracking.panelOpen)) {
        bcast.emit('rqstClose', pluginConfig.name);
    }
}

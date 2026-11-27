/**
 * The tracking session (arch §5): the store and the map layers outlive the panel. Opening
 * the panel starts a session or continues the one left on the map; closing it leaves the tracks on
 * the map. A small box on the map, shown for the whole session, opens the panel; its ✕ ends it all.
 * On phones, closing the panel ends the session, without a box.
 */
import bcast from '@windy/broadcast';
import { isMobile } from '@windy/rootScope';
import { mount, unmount } from 'svelte';

import MapBox from './components/shared/MapBox.svelte';
import { MapLayers } from './map/index.svelte';
import pluginConfig from './pluginConfig';
import { TrackingState } from './state.svelte';

interface Session {
    readonly tracking: TrackingState;
    readonly mapLayers: MapLayers;
    readonly box?: ReturnType<typeof mount>;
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
    session.tracking.panelOpen = true;
    return session;
}

/** Called when the panel closes: the tracks and the box stay, except on phones. */
export function panelClosed(): void {
    if (session === undefined) {
        return;
    }
    session.tracking.panelOpen = false;
    if (isMobile) {
        end();
        return;
    }
    session.tracking.hoveredId = undefined;
    session.mapLayers.pane = undefined;
}

/**
 * Mounts the box where Windy puts embedded plugins on desktop, above its right-bottom controls, so it
 * moves and hides with them. Without that place, it's fixed on `<body>`.
 */
function mountBox(): ReturnType<typeof mount> {
    const embedded = document.querySelector<HTMLElement>('[data-plugin="above-rhbottom"]');
    return mount(MapBox, {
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
    if (box !== undefined) {
        void unmount(box);
    }
    mapLayers.destroy();
    tracking.stop();
    if (tracking.panelOpen) {
        bcast.emit('rqstClose', pluginConfig.name);
    }
}

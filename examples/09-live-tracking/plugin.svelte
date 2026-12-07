<!-- Desktop and tablet: the right pane; phone: the bottom sheet. Windy uses
     `mobileUI` only on phones, so the check is `isMobile`, not `isMobileOrTablet` -->
{#if isMobile}
    <!-- Windy's 'small' layout uses no Windy classes; the plugin styles itself -->
    <div class="mobile lt-theme" bind:this={sheet}>
        <Sheet {tracking} />
    </div>
{:else}
    <section class="plugin__content lt-theme" bind:this={pane}>
        <div
            class="plugin__title plugin__title--chevron-back"
            role="button"
            tabindex="0"
            on:click={openMenu}
            on:keydown={e => (e.key === 'Enter' || e.key === ' ') && openMenu()}
        >
            {title}
        </div>
        <Panel {tracking} />
    </section>
{/if}

<script lang="ts">
    import bcast from '@windy/broadcast';
    import { setUrl } from '@windy/location';
    import { isMobile } from '@windy/rootScope';
    import { onDestroy, onMount } from 'svelte';

    import Panel from './components/desktop/Panel.svelte';
    import Sheet from './components/mobile/Sheet.svelte';
    import config from './pluginConfig';
    import { panelClosed, panelOpened } from './state/session';

    const { title } = config;

    const openMenu = () => bcast.emit('rqstOpen', 'menu');

    // The store and map layers outlive the panel: they stay when it closes
    const { tracking, mapLayers } = panelOpened();
    const { selectedId } = tracking;

    /**
     * Called on open and when the URL changes while open (`/live-tracking-example/:competitor?`). Only the
     * selection changes; an ID not loaded yet is applied once the competitors load.
     */
    export const onopen = (params?: { competitor?: unknown }) => {
        const id = params?.competitor;
        if (typeof id === 'string' && id !== '') {
            tracking.select(id, true);
        }
    };

    // Keeps the URL in sync with the selection, so it can be shared. Only when the selection
    // changes, so the competitor in the URL isn't cleared before `onopen` runs.
    let urlId: string | undefined;
    $: if ($selectedId !== urlId) {
        urlId = $selectedId;
        setUrl(config.name, urlId === undefined ? {} : { competitor: urlId });
    }

    let pane: HTMLElement | undefined;
    let sheet: HTMLElement | undefined;

    onMount(() => {
        mapLayers.pane = pane;
        mapLayers.sheet = sheet;
    });

    onDestroy(() => {
        panelClosed();
    });
</script>

<style lang="less">
    // Theme for all plugin components, also the news sheet outside the plugin's element; change
    // the branding here
    :global(.lt-theme) {
        --lt-accent: #7fc8ff;
        --lt-surface: rgba(255, 255, 255, 0.08);
        --lt-border: rgba(255, 255, 255, 0.3);
        --lt-background: rgba(32, 32, 32, 0.97);
        --lt-partner-background: #fff;
        // The mobile sheet's height, in the space Windy gives plugins on phones
        --lt-sheet-height: 220px;
    }

    .mobile {
        color: #fff;
        font-size: 13px;
    }
</style>

<script lang="ts">
    import { onMount, tick } from 'svelte';

    import { config } from '../../config';
    import pluginConfig from '../../pluginConfig';
    import { strings } from '../../strings';
    import Leaderboard from '../desktop/Leaderboard.svelte';
    import Countdown from '../shared/Countdown.svelte';
    import Logo from '../shared/Logo.svelte';
    import CategorySelect from '../shared/CategorySelect.svelte';
    import SearchField from '../shared/SearchField.svelte';
    import NewsSheet from './NewsSheet.svelte';

    import type { Units } from '../../format';
    import type { TrackingState } from '../../state';

    /**
     * The mobile sheet: a bar with the logo and buttons, and the whole leaderboard scrolling
     * below it, at a fixed height in the space Windy gives the plugin.
     */
    export let tracking: TrackingState;
    export let units: Units;

    const {
        news,
        entries,
        tracks,
        phase,
        loadError,
        selectedId,
        categoryMatches,
        leaderboardExpanded,
        searchQuery,
    } = tracking;

    let newsOpen = false;
    let searchOpen = false;
    /** Focus only when opened by the button: focusing on a phone opens the keyboard. */
    let focusSearch = false;
    let body: HTMLElement | undefined;

    onMount(() => {
        // The sheet shows everyone, so no tracks fade as they do for the collapsed desktop list
        $leaderboardExpanded = true;
        // The session may already have a search, from before the sheet was closed
        searchOpen = $searchQuery !== '';
    });

    $: hasNews =
        ($news.data?.length ?? 0) > 0 ||
        config.youtube !== undefined ||
        (config.partners?.length ?? 0) > 0;

    $: scrollToRow($selectedId);

    /**
     * Scrolls the selected competitor's row to the top of the list, once the previously selected
     * row has collapsed. An expanded row is often taller than the list, so `block: 'nearest'`
     * would show its end when it's below; and only the list scrolls, not Windy's containers.
     */
    function scrollToRow(id: string | undefined): void {
        if (id === undefined) {
            return;
        }
        void tick().then(() => {
            const row = body?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`);
            if (body === undefined || row === null || row === undefined) {
                return;
            }
            const top =
                body.scrollTop + row.getBoundingClientRect().top - body.getBoundingClientRect().top;
            body.scrollTo({ top, behavior: 'smooth' });
        });
    }

    function openSearch(): void {
        focusSearch = true;
        searchOpen = true;
    }

    function closeSearch(): void {
        $searchQuery = '';
        searchOpen = false;
        focusSearch = false;
    }
</script>

<section class="sheet" aria-label={strings.leaderboard}>
    <div class="sheet__header">
        <div class="sheet__bar">
            {#if searchOpen}
                <!-- The class and the search together; "Cancel" clears the search, the class stays -->
                <CategorySelect {tracking} />
                <SearchField {tracking} focus={focusSearch} />
                <button class="sheet__text-button" on:click={closeSearch}>{strings.cancel}</button>
            {:else}
                <Logo height={28} maxWidth={160} alt={pluginConfig.title} />
                <span class="sheet__spacer"></span>
                {#if $entries.length > 0}
                    <!-- Highlighted while a class is chosen, as the list is filtered -->
                    <button
                        class="sheet__icon-button"
                        class:sheet__icon-button--active={$categoryMatches !== undefined}
                        aria-label={strings.searchAndFilter}
                        title={strings.searchAndFilter}
                        on:click={openSearch}
                    >
                        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                            <circle
                                cx="6.5"
                                cy="6.5"
                                r="5"
                                fill="none"
                                stroke="currentColor"
                                stroke-width="1.8"
                            />
                            <path
                                d="M10.5 10.5 L15 15"
                                stroke="currentColor"
                                stroke-width="1.8"
                                stroke-linecap="round"
                            />
                        </svg>
                    </button>
                {/if}
                {#if $tracks.size > 0}
                    <button
                        class="sheet__icon-button"
                        aria-label={strings.fitAll}
                        title={strings.fitAll}
                        on:click={() => tracking.fitAll()}
                    >
                        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                            <path
                                d="M2 6 V2 H6 M10 2 H14 V6 M14 10 V14 H10 M6 14 H2 V10"
                                fill="none"
                                stroke="currentColor"
                                stroke-width="1.8"
                                stroke-linecap="round"
                                stroke-linejoin="round"
                            />
                        </svg>
                    </button>
                {/if}
                {#if hasNews}
                    <button
                        class="sheet__icon-button"
                        aria-label={strings.news}
                        title={strings.news}
                        on:click={() => (newsOpen = true)}
                    >
                        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                            <rect
                                x="2"
                                y="2.5"
                                width="12"
                                height="11"
                                rx="1.5"
                                fill="none"
                                stroke="currentColor"
                                stroke-width="1.6"
                            />
                            <path
                                d="M5 6 H11 M5 8.5 H11 M5 11 H9"
                                stroke="currentColor"
                                stroke-width="1.6"
                                stroke-linecap="round"
                            />
                        </svg>
                    </button>
                {/if}
            {/if}
        </div>

        {#if $phase === 'before' && config.start}
            <div class="sheet__countdown"><Countdown target={config.start} /></div>
        {/if}
    </div>

    <div class="sheet__body" bind:this={body}>
        {#if $loadError}
            <div class="sheet__message">
                {strings.loadError}
                <button class="sheet__text-button" on:click={() => tracking.retry()}>
                    {strings.retry}
                </button>
            </div>
        {:else}
            <Leaderboard {tracking} {units} mobile />
        {/if}
    </div>
</section>

{#if newsOpen}
    <NewsSheet items={$news.data ?? []} onclose={() => (newsOpen = false)} />
{/if}

<style lang="less">
    .sheet {
        display: flex;
        flex-direction: column;
        // Fits the space Windy gives plugins on phones, between its timeline and colour legend
        height: var(--lt-sheet-height);
        background: var(--lt-background);
    }

    .sheet__header {
        flex: none;
        // Clear of Windy's close button on the top right corner
        padding: 8px 28px 6px 12px;
    }

    :where(button) {
        border: 0;
        background: none;
        color: inherit;
        font: inherit;
        cursor: pointer;
    }

    .sheet__bar {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 44px;

        :global(.category) {
            max-width: 40%;
        }

        :global(.category__select) {
            height: 40px;
            border-radius: 20px;
            font-size: 14px;
        }

        :global(.search__input) {
            height: 40px;
            border-radius: 20px;
            font-size: 15px;
        }
    }

    .sheet__spacer {
        flex: 1;
    }

    .sheet__icon-button {
        display: flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: 44px;
        height: 44px;
        border-radius: 22px;
        background: var(--lt-surface);
    }

    .sheet__icon-button--active {
        box-shadow: inset 0 0 0 1px var(--lt-accent);
        color: var(--lt-accent);
    }

    .sheet__text-button {
        flex: none;
        height: 40px;
        padding: 0 14px;
        border-radius: 20px;
        background: var(--lt-surface);
    }

    .sheet__countdown {
        margin-top: 6px;

        :global(.countdown) {
            margin: 0;
        }
    }

    .sheet__body {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 0 8px 8px;

        :global(.leaderboard) {
            margin-bottom: 0;
        }

        :global(.leaderboard__heading) {
            margin-bottom: 4px;
        }
    }

    .sheet__message {
        padding: 12px 4px;
    }
</style>

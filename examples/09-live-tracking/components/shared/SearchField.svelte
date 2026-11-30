<div class="search">
    <input
        class="search__input"
        type="search"
        enterkeyhint="search"
        autocomplete="off"
        spellcheck="false"
        placeholder={strings.searchPlaceholder}
        aria-label={strings.search}
        bind:this={input}
        bind:value={$searchQuery}
        use:noShortcuts
        on:keydown={e => {
            if (e.key === 'Escape' && $searchQuery !== '') {
                e.preventDefault();
                e.stopPropagation();
                $searchQuery = '';
            }
        }}
    />
    {#if $searchQuery !== ''}
        <button
            class="search__clear"
            aria-label={strings.clearSearch}
            title={strings.clearSearch}
            on:click={clear}
        >
            ✕
        </button>
    {/if}
</div>

<script lang="ts">
    import { onMount } from 'svelte';

    import { strings } from '../../strings';
    import { noShortcuts } from './noShortcuts';

    import type { TrackingState } from '../../state/state';

    /** The search in the leaderboard. */
    export let tracking: TrackingState;
    /** Focuses the field when it appears. */
    export let focus = false;

    const { searchQuery } = tracking;

    let input: HTMLInputElement | undefined;

    onMount(() => {
        if (focus) {
            input?.focus();
        }
    });

    function clear(): void {
        $searchQuery = '';
        input?.focus();
    }
</script>

<style lang="less">
    .search {
        position: relative;
        flex: 1;
        min-width: 0;
    }

    .search__input {
        width: 100%;
        box-sizing: border-box;
        padding: 4px 28px 4px 10px;
        border: 1px solid var(--lt-border);
        border-radius: 12px;
        background: var(--lt-surface);
        color: inherit;
        font: inherit;
        font-size: 12px;
        outline: none;
        appearance: none;

        &::placeholder {
            color: inherit;
            opacity: 0.6;
        }

        &:focus {
            border-color: var(--lt-accent);
        }

        // The field has its own clear button
        &::-webkit-search-cancel-button {
            display: none;
        }
    }

    .search__clear {
        position: absolute;
        top: 50%;
        right: 4px;
        padding: 2px 6px;
        border: 0;
        background: none;
        color: inherit;
        font-size: 12px;
        cursor: pointer;
        opacity: 0.7;
        transform: translateY(-50%);
    }
</style>

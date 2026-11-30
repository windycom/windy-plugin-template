{#if $categories.length > 1}
    <div class="category">
        <select
            class="category__select"
            aria-label={strings.category}
            title={strings.category}
            {value}
            use:noShortcuts
            on:change={e => ($category = e.currentTarget.value || undefined)}
        >
            <option value="">{strings.allCategories}</option>
            {#each $categories as option (option)}
                <option value={option}>{option}</option>
            {/each}
        </select>
        <svg
            class="category__chevron"
            viewBox="0 0 16 16"
            width="12"
            height="12"
            aria-hidden="true"
        >
            <path
                d="M4 6 L8 10 L12 6"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
            />
        </svg>
    </div>
{/if}

<script lang="ts">
    import { strings } from '../../strings';
    import { noShortcuts } from './noShortcuts';

    import type { TrackingState } from '../../state/state';

    /** Filters the leaderboard by category; shown only when there are two or more. */
    export let tracking: TrackingState;

    const { categories, categoryMatches, category } = tracking;

    /** The empty value stands for all categories. */
    $: value = $categoryMatches === undefined ? '' : ($category ?? '');
</script>

<style lang="less">
    .category {
        position: relative;
        flex: none;
        max-width: 50%;
    }

    .category__select {
        width: 100%;
        box-sizing: border-box;
        padding: 4px 26px 4px 10px;
        border: 1px solid var(--lt-border);
        border-radius: 12px;
        background: var(--lt-surface);
        color: inherit;
        font: inherit;
        font-size: 12px;
        text-overflow: ellipsis;
        appearance: none;
        cursor: pointer;
        outline: none;

        &:focus-visible {
            border-color: var(--lt-accent);
        }

        // The open list uses the plugin's dark background, not the system's
        option {
            background: var(--lt-background);
            color: #fff;
        }
    }

    .category__chevron {
        position: absolute;
        top: 50%;
        right: 9px;
        transform: translateY(-50%);
        opacity: 0.8;
        pointer-events: none;
    }
</style>

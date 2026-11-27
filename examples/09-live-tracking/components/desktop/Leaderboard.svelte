<script lang="ts">
    import { formatDateTime } from '../../format';
    import { leaderboardView } from '../../leaderboard';
    import { strings } from '../../strings';
    import CategorySelect from '../shared/CategorySelect.svelte';
    import SearchField from '../shared/SearchField.svelte';
    import LeaderboardRow from './LeaderboardRow.svelte';

    import type { Units } from '../../format';
    import type { TrackingState } from '../../state.svelte';

    /**
     * The leaderboard. `mobile`: in the mobile sheet, with everyone shown,
     * bigger rows and no search field, which is in the sheet's bar.
     */
    const {
        tracking,
        units,
        mobile = false,
    }: { tracking: TrackingState; units: Units; mobile?: boolean } = $props();

    const view = $derived(
        leaderboardView(tracking.entries, {
            selectedId: tracking.selectedId,
            expanded: mobile || tracking.leaderboardExpanded,
            matches: tracking.searchMatches,
            category: tracking.categoryMatches,
        }),
    );
    const updated = $derived(tracking.leaderboard.data?.updated);
    const title = $derived(tracking.phase === 'ended' ? strings.results : strings.leaderboard);
    /** On mobile, the class filter is behind the search button, so the heading names the class. */
    const shownCategory = $derived(
        mobile && tracking.categoryMatches !== undefined ? tracking.category : undefined,
    );
</script>

<section class="leaderboard">
    <h3 class="leaderboard__heading">
        <span>
            {title}
            {#if shownCategory}
                <span class="leaderboard__category">· {shownCategory}</span>
            {/if}
        </span>
        {#if updated}
            <span class="leaderboard__updated">{strings.rankingAt(formatDateTime(updated))}</span>
        {/if}
    </h3>

    {#if tracking.leaderboard.data === undefined}
        <p class="leaderboard__empty">…</p>
    {:else if tracking.entries.length === 0}
        <p class="leaderboard__empty">{strings.noData}</p>
    {:else}
        <!-- On mobile, both are in the sheet's bar -->
        {#if !mobile}
            <div class="leaderboard__filters">
                <CategorySelect {tracking} />
                <SearchField {tracking} />
            </div>
        {/if}
        {#if view.rows.length === 0 && view.retired.length === 0}
            <p class="leaderboard__empty">{strings.noMatches}</p>
        {/if}
    {/if}

    {#each view.rows as entry (entry.id)}
        <LeaderboardRow {entry} {tracking} {units} touch={mobile} />
    {/each}

    {#if view.selected}
        <div class="leaderboard__gap" aria-hidden="true">…</div>
        <LeaderboardRow entry={view.selected} {tracking} {units} touch={mobile} />
    {/if}

    {#if view.retired.length > 0}
        <h4 class="leaderboard__group">{strings.retired}</h4>
        {#each view.retired as entry (entry.id)}
            <LeaderboardRow {entry} {tracking} {units} touch={mobile} />
        {/each}
    {/if}

    {#if view.hasMore && !mobile}
        <button
            class="leaderboard__toggle"
            onclick={() => (tracking.leaderboardExpanded = !tracking.leaderboardExpanded)}
        >
            {tracking.leaderboardExpanded ? strings.showLess : strings.showAll}
        </button>
    {/if}
</section>

<style lang="less">
    .leaderboard {
        margin-bottom: 16px;
    }

    .leaderboard__heading {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        margin: 0 0 8px;
        font-size: 15px;
    }

    .leaderboard__category {
        color: var(--lt-accent);
    }

    .leaderboard__updated {
        font-size: 12px;
        font-weight: normal;
        opacity: 0.75;
    }

    .leaderboard__filters {
        display: flex;
        gap: 6px;
        margin-bottom: 8px;
    }

    .leaderboard__empty,
    .leaderboard__gap {
        margin: 4px 0;
        padding-left: 30px;
        opacity: 0.6;
    }

    .leaderboard__group {
        margin: 12px 0 4px;
        font-size: 13px;
        opacity: 0.8;
    }

    .leaderboard__toggle {
        display: block;
        margin: 8px auto 0;
        padding: 4px 12px;
        border: 1px solid var(--lt-border);
        border-radius: 12px;
        background: none;
        color: inherit;
        font: inherit;
        font-size: 12px;
        cursor: pointer;

        &:hover {
            background: var(--lt-surface);
        }
    }
</style>

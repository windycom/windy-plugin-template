<script lang="ts">
    import { config } from '../../config';
    import { strings } from '../../strings';
    import Countdown from '../shared/Countdown.svelte';
    import Logo from '../shared/Logo.svelte';
    import Partners from '../shared/Partners.svelte';
    import Leaderboard from './Leaderboard.svelte';
    import News from './News.svelte';
    import Video from './Video.svelte';

    import type { Units } from '../../format';
    import type { TrackingState } from '../../state';

    /** The desktop right pane: logo, video, leaderboard, news and partners. */
    export let tracking: TrackingState;
    export let units: Units;

    const { phase, tracks, loadError, news } = tracking;
</script>

<!-- The title is right above, in Windy's title bar -->
<div class="panel-logo">
    <Logo height={64} maxWidth={280} />
</div>
{#if $phase === 'before' && config.start}
    <Countdown target={config.start} />
{/if}
{#if config.youtube}
    <Video youtube={config.youtube} />
{/if}
{#if $tracks.size > 0}
    <button class="fit-all" on:click={() => tracking.fitAll()}>
        <span aria-hidden="true">⤢</span>
        {strings.fitAll}
    </button>
{/if}
{#if $loadError}
    <div class="panel-error">
        <p>{strings.loadError}</p>
        <button class="panel-error__retry" on:click={() => tracking.retry()}>{strings.retry}</button>
    </div>
{:else}
    <Leaderboard {tracking} {units} />
{/if}
<News items={$news.data ?? []} />
<Partners partners={config.partners ?? []} />

<style lang="less">
    .panel-logo:not(:empty) {
        display: flex;
        justify-content: center;
        margin-bottom: 12px;
    }

    .fit-all {
        display: flex;
        align-items: center;
        gap: 6px;
        margin: 0 0 12px auto;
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

    .panel-error {
        padding: 16px 0;
        text-align: center;
    }

    .panel-error__retry {
        padding: 4px 16px;
        border: 1px solid var(--lt-border);
        border-radius: 12px;
        background: none;
        color: inherit;
        font: inherit;
        cursor: pointer;
    }
</style>

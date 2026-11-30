<svelte:window on:keydown={e => e.key === 'Escape' && onclose()} />

<div class="sheet lt-theme" use:portal>
    <button class="sheet__backdrop" aria-label={strings.close} on:click={onclose}></button>
    <div class="sheet__panel" role="dialog" aria-modal="true" aria-labelledby="lt-news-heading">
        <div class="sheet__header">
            <h3 id="lt-news-heading">{strings.news}</h3>
            <button class="sheet__close" aria-label={strings.close} on:click={onclose}>✕</button>
        </div>
        <div class="sheet__content">
            {#if liveLink}
                <a class="sheet__live" href={liveLink} target="_blank" rel="noopener noreferrer">
                    ▶ {strings.watchLive}
                </a>
            {/if}
            {#each items as item (item.id)}
                <NewsCard {item} />
            {/each}
            <Partners partners={config.partners ?? []} />
        </div>
    </div>
</div>

<script lang="ts">
    import { config } from '../../config';
    import { strings } from '../../strings';
    import NewsCard from '../shared/NewsCard.svelte';
    import Partners from '../shared/Partners.svelte';
    import { portal } from '../shared/portal';

    import type { EventConfig, NewsItem } from '../../model';

    /** The news in an overlay sheet with a link to the live stream and the partners. */
    export let items: ReadonlyArray<NewsItem>;
    export let onclose: () => void;

    /** The live stream opens in YouTube (the app on phones); there's no embedded video on mobile. */
    const liveLink = youtubeLink(config.youtube);

    function youtubeLink(youtube: EventConfig['youtube']): string | undefined {
        if (youtube === undefined) {
            return undefined;
        }
        return 'videoId' in youtube
            ? `https://www.youtube.com/watch?v=${encodeURIComponent(youtube.videoId)}`
            : `https://www.youtube.com/channel/${encodeURIComponent(youtube.channelId)}/live`;
    }
</script>

<style lang="less">
    .sheet {
        position: fixed;
        inset: 0;
        z-index: 1000;
        color: #fff;
    }

    .sheet__backdrop {
        position: absolute;
        inset: 0;
        border: 0;
        background: rgba(0, 0, 0, 0.4);
    }

    .sheet__panel {
        position: absolute;
        right: 0;
        bottom: 0;
        left: 0;
        display: flex;
        flex-direction: column;
        max-height: 75vh;
        border-radius: 12px 12px 0 0;
        background: var(--lt-background);
    }

    .sheet__header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 16px 8px;

        h3 {
            margin: 0;
            font-size: 16px;
        }
    }

    .sheet__close {
        padding: 4px 8px;
        border: 0;
        background: none;
        color: inherit;
        font-size: 16px;
        cursor: pointer;
    }

    .sheet__content {
        overflow-y: auto;
        padding: 0 16px 16px;
    }

    .sheet__live {
        display: block;
        margin-bottom: 12px;
        padding: 10px 12px;
        border-radius: 6px;
        background: #c00;
        color: #fff;
        font-weight: bold;
        text-align: center;
        text-decoration: none;
    }
</style>

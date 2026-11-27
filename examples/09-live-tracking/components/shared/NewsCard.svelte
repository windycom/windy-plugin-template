<script lang="ts">
    import { formatDateTime } from '../../format';
    import { strings } from '../../strings';

    import type { NewsItem } from '../../model';

    const { item }: { item: NewsItem } = $props();
</script>

<article class="news-card">
    {#if item.image}
        <img class="news-card__image" src={item.image} alt="" loading="lazy" />
    {/if}
    <div class="news-card__meta">{formatDateTime(item.time)}</div>
    {#if item.title}
        <h4 class="news-card__title">{item.title}</h4>
    {/if}
    {#if item.text}
        <p class="news-card__text">{item.text}</p>
    {/if}
    {#if item.link}
        <a class="news-card__link" href={item.link} target="_blank" rel="noopener noreferrer">
            {strings.readMore}
        </a>
    {/if}
</article>

<style lang="less">
    .news-card {
        padding: 10px 12px;
        border-radius: 6px;
        margin-bottom: 8px;
        background: var(--lt-surface);
    }

    .news-card__image {
        display: block;
        width: 100%;
        max-height: 160px;
        margin-bottom: 8px;
        border-radius: 4px;
        object-fit: cover;
    }

    .news-card__meta {
        font-size: 11px;
        opacity: 0.7;
    }

    .news-card__title {
        margin: 2px 0 4px;
        font-size: 14px;
        line-height: 1.3;
    }

    .news-card__text {
        margin: 4px 0 0;
        font-size: 13px;
        line-height: 1.4;
    }

    .news-card__link {
        display: inline-block;
        margin-top: 6px;
        font-size: 13px;
        color: var(--lt-accent);
    }
</style>

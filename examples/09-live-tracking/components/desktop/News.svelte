{#if items.length > 0}
    <section class="news">
        <h3 class="news__heading">{strings.news}</h3>
        {#each items as item (item.id)}
            <NewsCard {item} />
        {/each}
    </section>
{/if}

<script lang="ts">
    import { strings } from '../../strings';
    import NewsCard from '../shared/NewsCard.svelte';

    import type { NewsItem } from '../../model';

    export let items: ReadonlyArray<NewsItem>;
</script>

<style lang="less">
    .news__heading {
        margin: 0 0 8px;
        font-size: 15px;
    }
</style>

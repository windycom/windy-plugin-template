<script lang="ts">
    import { strings } from '../../strings';

    import type { Partner } from '../../model';

    /** The partners' logos, each linking to the partner if it has a link. */
    const { partners }: { partners: ReadonlyArray<Partner> } = $props();
</script>

{#if partners.length > 0}
    <section class="partners">
        <h3 class="partners__heading">{strings.partners}</h3>
        <ul class="partners__list">
            {#each partners as partner, i (i)}
                <li>
                    {#if partner.link}
                        <a
                            class="partners__logo"
                            href={partner.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={partner.name}
                        >
                            <img src={partner.logo} alt={partner.name} />
                        </a>
                    {:else}
                        <span class="partners__logo" title={partner.name}>
                            <img src={partner.logo} alt={partner.name} />
                        </span>
                    {/if}
                </li>
            {/each}
        </ul>
    </section>
{/if}

<style lang="less">
    .partners {
        margin-top: 16px;
    }

    .partners__heading {
        margin: 0 0 8px;
        font-size: 15px;
    }

    .partners__list {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
        gap: 8px;
        margin: 0;
        padding: 0;
        list-style: none;
    }

    // Partners' logos are usually made for a light background
    .partners__logo {
        display: flex;
        align-items: center;
        justify-content: center;
        height: 48px;
        padding: 6px;
        box-sizing: border-box;
        border-radius: 6px;
        background: var(--lt-partner-background);

        img {
            max-width: 100%;
            max-height: 100%;
        }
    }
</style>

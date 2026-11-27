<script lang="ts">
    import { config } from '../../config';

    /**
     * The event logo from the config, at most `height` px high and `maxWidth` px wide; nothing
     * without a logo or when it fails to load.
     */
    const {
        height,
        maxWidth,
        alt = '',
    }: { height: number; maxWidth: number; alt?: string } = $props();

    let failed = $state(false);
</script>

{#if config.logo && !failed}
    <img
        class="logo"
        src={config.logo}
        {alt}
        style:max-height="{height}px"
        style:max-width="{maxWidth}px"
        onerror={() => (failed = true)}
    />
{/if}

<style lang="less">
    .logo {
        display: block;
        flex-shrink: 0;
        width: auto;
        height: auto;
    }
</style>

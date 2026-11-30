{#if config.logo && !failed}
    <img
        class="logo"
        src={config.logo}
        {alt}
        style:max-height="{height}px"
        style:max-width="{maxWidth}px"
        on:error={() => (failed = true)}
    />
{/if}

<script lang="ts">
    import { config } from '../../config';

    /**
     * The event logo from the config, at most `height` px high and `maxWidth` px wide; nothing
     * without a logo or when it fails to load.
     */
    export let height: number;
    export let maxWidth: number;
    export let alt = '';

    let failed = false;
</script>

<style lang="less">
    .logo {
        display: block;
        flex-shrink: 0;
        width: auto;
        height: auto;
    }
</style>

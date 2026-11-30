<div class="box fg-white bg-gray-dark rounded-box" class:box--floating={!docked}>
    <button class="box__title" title={strings.openPanel} on:click={onopen}>
        <Logo height={20} maxWidth={80} />
        {title}
    </button>
    <button
        class="closing-x"
        aria-label={strings.removeFromMap}
        title={strings.removeFromMap}
        on:click={onclose}
    ></button>
</div>

<script lang="ts">
    import { strings } from '../../strings';
    import Logo from './Logo.svelte';

    /**
     * Shown on the map while the tracks are, above Windy's right-bottom controls.
     */
    export let title: string;
    /** In Windy's place for embedded plugins, otherwise fixed on the page. */
    export let docked: boolean;
    export let onopen: () => void;
    export let onclose: () => void;
</script>

<style lang="less">
    .box {
        position: relative;
        pointer-events: auto;
        width: 320px;
        box-sizing: border-box;
        margin: 0 8px 15px 0;
        padding-right: 40px;

        // Without Windy's place for embedded plugins
        &--floating {
            position: fixed;
            top: calc(env(safe-area-inset-top, 0px) + 12px);
            left: 12px;
            z-index: 10;
            width: auto;
            margin: 0;
        }

        // Windy's close icon, as on embedded plugins. Its font is Windy's icon font, so it must not
        // be reset like the title's.
        & > .closing-x {
            display: block;
            border: 0;
            padding: 0;
            background: none;
            font-size: 20px;
            top: -5px;
            right: -3px;
        }
    }

    .box__title {
        display: flex;
        align-items: center;
        gap: 8px;
        // A button is only as wide as its content, which would wrap the title
        width: 100%;
        border: 0;
        padding: 0;
        background: none;
        color: inherit;
        font: inherit;
        font-weight: bold;
        text-align: left;
        cursor: pointer;
    }
</style>

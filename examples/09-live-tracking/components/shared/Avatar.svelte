{#if competitor.photo && competitor.photo !== failedPhoto}
    <img
        class="avatar"
        src={competitor.photo}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        style:--lt-avatar-size="{size}px"
        style:border-color={competitor.color}
        on:error={() => (failedPhoto = competitor.photo)}
    />
{:else}
    <span
        class="avatar avatar--initials"
        style:--lt-avatar-size="{size}px"
        style:background={competitor.color}
        style:border-color={competitor.color}
        aria-hidden="true"
    >
        {initials(competitor.name)}
    </span>
{/if}

<script lang="ts">
    import { initials } from '../../utils/format';

    import type { Competitor } from '../../model';

    export let competitor: Competitor;
    export let size = 32;

    /** A photo that fails to load falls back to the initials, until the photo URL changes. */
    let failedPhoto: string | undefined;
</script>

<style lang="less">
    .avatar {
        flex: none;
        width: var(--lt-avatar-size);
        height: var(--lt-avatar-size);
        border: 2px solid;
        border-radius: 50%;
        object-fit: cover;
        box-sizing: border-box;
    }

    .avatar--initials {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: #fff;
        font-size: calc(var(--lt-avatar-size) * 0.38);
        font-weight: bold;
        text-shadow: 0 0 2px rgba(0, 0, 0, 0.6);
    }
</style>

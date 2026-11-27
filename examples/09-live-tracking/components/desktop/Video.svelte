<script lang="ts">
    import { strings } from '../../strings';

    import type { EventConfig } from '../../model';

    /** The YouTube live stream. Forks streaming elsewhere replace this component. */
    const { youtube }: { youtube: NonNullable<EventConfig['youtube']> } = $props();

    const src = $derived(
        'videoId' in youtube
            ? `https://www.youtube.com/embed/${encodeURIComponent(youtube.videoId)}?autoplay=1&mute=1`
            : `https://www.youtube.com/embed/live_stream?channel=${encodeURIComponent(youtube.channelId)}&autoplay=1&mute=1`,
    );
</script>

<div class="video">
    <iframe
        {src}
        title={strings.liveVideo}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerpolicy="strict-origin-when-cross-origin"
        allowfullscreen
    ></iframe>
</div>

<style lang="less">
    .video {
        position: relative;
        aspect-ratio: 16 / 9;
        margin-bottom: 12px;
        border-radius: 6px;
        overflow: hidden;
        background: #000;

        iframe {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            border: 0;
        }
    }
</style>

<script lang="ts">
    import { formatRaceTime } from '../../format';
    import { strings } from '../../strings';

    /** Counts down to the event start. */
    const { target }: { target: Date } = $props();

    let now = $state(Date.now());

    $effect(() => {
        const timer = setInterval(() => (now = Date.now()), 1000);
        return () => clearInterval(timer);
    });

    const remaining = $derived((target.getTime() - now) / 1000);
</script>

{#if remaining > 0}
    <div class="countdown">
        {strings.startsIn}
        <span class="countdown__time">{formatRaceTime(remaining)}</span>
    </div>
{/if}

<style lang="less">
    .countdown {
        margin-bottom: 12px;
        font-size: 14px;
    }

    .countdown__time {
        font-weight: bold;
        font-variant-numeric: tabular-nums;
    }
</style>

{#if remaining > 0}
    <div class="countdown">
        {strings.startsIn}
        <span class="countdown__time">{formatRaceTime(remaining)}</span>
    </div>
{/if}

<script lang="ts">
    import { onMount } from 'svelte';

    import { formatRaceTime } from '../../utils/format';
    import { strings } from '../../strings';

    /** Counts down to the event start. */
    export let target: Date;

    let now = Date.now();

    onMount(() => {
        const timer = setInterval(() => (now = Date.now()), 1000);
        return () => clearInterval(timer);
    });

    $: remaining = (target.getTime() - now) / 1000;
</script>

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

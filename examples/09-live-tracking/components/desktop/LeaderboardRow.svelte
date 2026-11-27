<script lang="ts">
    import { onDestroy } from 'svelte';

    import { formatRaceTime, formatTelemetry } from '../../format';
    import { strings } from '../../strings';
    import Avatar from '../shared/Avatar.svelte';
    import Flag from '../shared/Flag.svelte';

    import type { Units } from '../../format';
    import type { LeaderboardEntry } from '../../model';
    import type { TrackingState } from '../../state.svelte';

    /** Number of telemetry values in the collapsed row. */
    const ROW_TELEMETRY = 3;

    /** `touch`: bigger, for the mobile sheet. */
    const {
        entry,
        tracking,
        units,
        touch = false,
    }: {
        entry: LeaderboardEntry;
        tracking: TrackingState;
        units: Units;
        touch?: boolean;
    } = $props();

    // A row removed under the cursor gets no mouseleave, so it clears its hover itself
    onDestroy(() => {
        if (tracking.hoveredId === entry.id) {
            tracking.hoveredId = undefined;
        }
    });

    const competitor = $derived(tracking.competitorsById.get(entry.id));
    const selected = $derived(tracking.selectedId === entry.id);
    const telemetry = $derived(entry.telemetry.map(t => formatTelemetry(t, units)));
    const time = $derived.by(() => {
        if (entry.status === 'not-started' || entry.status === 'retired') {
            return strings.status[entry.status];
        }
        return entry.time === undefined ? '' : formatRaceTime(entry.time);
    });
</script>

{#if competitor}
    <div
        class="row"
        class:row--selected={selected}
        class:row--touch={touch}
        style:--lt-color={competitor.color}
        data-id={entry.id}
    >
        <button
            class="row__main"
            aria-expanded={selected}
            onclick={() => tracking.toggle(entry.id, true)}
            onpointerenter={e => {
                // Mouse only: on touch screens (tablets get the desktop UI) a tap's hover never ends
                if (e.pointerType === 'mouse') {
                    tracking.hoveredId = entry.id;
                }
            }}
            onpointerleave={() => {
                if (tracking.hoveredId === entry.id) {
                    tracking.hoveredId = undefined;
                }
            }}
        >
            <span class="row__rank">{entry.rank}</span>
            <Avatar {competitor} />
            <span class="row__who">
                <span class="row__name">
                    {#if competitor.country}
                        <Flag country={competitor.country} />
                    {/if}
                    <b>{competitor.name}</b>
                    {#if competitor.boat}
                        <span class="row__boat">{competitor.boat}</span>
                    {/if}
                </span>
                {#if telemetry.length > 0}
                    <span class="row__telemetry">
                        {#each telemetry.slice(0, ROW_TELEMETRY) as value, i (i)}
                            <span title={value.label}>{value.value}</span>
                        {/each}
                    </span>
                {/if}
            </span>
            <span class="row__time">{time}</span>
        </button>

        {#if selected}
            <div class="row__detail">
                <dl>
                    {#if competitor.code}
                        <dt>{strings.code}</dt>
                        <dd>{competitor.code}</dd>
                    {/if}
                    {#if competitor.category}
                        <dt>{strings.category}</dt>
                        <dd>{competitor.category}</dd>
                    {/if}
                    {#each telemetry as value, i (i)}
                        <dt>{value.label}</dt>
                        <dd>{value.value}</dd>
                    {/each}
                    {#each competitor.extra as value, i (i)}
                        <dt>{value.label}</dt>
                        <dd>{value.value}</dd>
                    {/each}
                </dl>
                <div class="row__actions">
                    {#if competitor.link}
                        <a href={competitor.link} target="_blank" rel="noopener noreferrer">
                            {strings.moreInfo}
                        </a>
                    {/if}
                    <button
                        class="row__close"
                        title={strings.deselect}
                        aria-label={strings.deselect}
                        onclick={() => tracking.select(undefined)}
                    >
                        ✕
                    </button>
                </div>
            </div>
        {/if}
    </div>
{/if}

<style lang="less">
    .row {
        border-left: 4px solid var(--lt-color);
        border-radius: 4px;
        margin-bottom: 2px;
    }

    .row--selected {
        background: var(--lt-surface);
    }

    .row__main {
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;
        padding: 6px 8px 6px 6px;
        border: 0;
        border-radius: 0 4px 4px 0;
        background: none;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;

        // Only where hovering is possible: on touch screens the background would stick after a tap
        @media (hover: hover) {
            &:hover {
                background: var(--lt-surface);
            }
        }
    }

    .row__rank {
        flex: none;
        width: 22px;
        text-align: right;
        font-weight: bold;
    }

    .row__who {
        flex: 1;
        min-width: 0;
    }

    .row__name,
    .row__telemetry {
        display: block;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
    }

    .row__name {
        font-size: 13px;
    }

    .row__boat {
        opacity: 0.75;
    }

    .row__telemetry {
        font-size: 11px;
        opacity: 0.75;

        span + span::before {
            content: ' · ';
        }
    }

    .row__time {
        flex: none;
        font-size: 12px;
        font-variant-numeric: tabular-nums;
        opacity: 0.85;
    }

    .row--touch {
        .row__main {
            min-height: 52px;
        }

        .row__name {
            font-size: 14px;
        }

        .row__telemetry,
        .row__time {
            font-size: 12px;
        }

        .row__detail {
            font-size: 13px;
        }

        .row__actions a,
        .row__close {
            padding: 10px 12px;
        }
    }

    .row__detail {
        padding: 0 8px 8px 36px;
        font-size: 12px;

        dl {
            display: grid;
            grid-template-columns: auto 1fr;
            gap: 2px 12px;
            margin: 0;
        }

        dt {
            opacity: 0.7;
        }

        dd {
            margin: 0;
        }
    }

    .row__actions {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 6px;

        a {
            color: var(--lt-accent);
        }
    }

    .row__close {
        margin-left: auto;
        padding: 2px 6px;
        border: 0;
        background: none;
        color: inherit;
        cursor: pointer;
        opacity: 0.7;

        @media (hover: hover) {
            &:hover {
                opacity: 1;
            }
        }
    }
</style>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { useBattleStore } from "../../stores/battle";
import HintTip from "../common/HintTip.vue";

const props = defineProps<{ pressure: number; limit: number; ghost: number | null }>();

const store = useBattleStore();
const { t: translate } = useI18n();

const terms = computed(() => store.pressureTerms);

const SWEEP = 270;
/** 超过上限时指针最多再走这么多格。 */
const OVERSHOOT = 1.2;
const angle = (value: number) =>
    -SWEEP / 2 + (SWEEP * Math.min(value, props.limit + OVERSHOOT)) / props.limit;

function point(degrees: number, radius: number): [number, number] {
    const radians = (degrees * Math.PI) / 180;
    return [100 + radius * Math.sin(radians), 100 - radius * Math.cos(radians)];
}

function arc(begin: number, finish: number, radius: number): string {
    const large = angle(finish) - angle(begin) > 180 ? 1 : 0;
    const start = point(angle(begin), radius).join(" ");
    const end = point(angle(finish), radius).join(" ");
    return `M${start}A${radius} ${radius} 0 ${large} 1 ${end}`;
}

const ticks = computed(() =>
    Array.from({ length: props.limit + 1 }, (_, value) => ({
        value,
        line: `M${point(angle(value), 68).join(" ")}L${point(angle(value), 78).join(" ")}`,
        label: point(angle(value), 56),
    }))
);
const rivets = Array.from({ length: 8 }, (_, index) => point(index * 45, 91));
const high = computed(() => props.pressure >= terms.value.at);
const danger = computed(() => props.pressure >= props.limit - 2);
const bursting = computed(() => props.ghost !== null && props.ghost > props.limit);
const burstText = computed(() => {
    const { eased } = terms.value;
    if (eased === null) return translate("terms.burst.text", { ...terms.value });
    return translate("terms.burst.eased", { ...terms.value, eased });
});
</script>

<template>
    <section class="gauge" :class="{ danger: danger || bursting }">
        <HintTip :title="translate('terms.burst.name')" :text="burstText">
            <svg
                viewBox="0 0 200 200"
                role="meter"
                :aria-label="translate('battle.pressure')"
                aria-valuemin="0"
                :aria-valuemax="limit"
                :aria-valuenow="pressure"
            >
                <circle cx="100" cy="100" r="97" fill="#6b5330" />
                <circle cx="100" cy="100" r="92" fill="#c39c5c" />
                <circle cx="100" cy="100" r="84" fill="#0a1c1d" stroke="#3d2e18" stroke-width="3" />
                <g fill="#f2e2b8">
                    <circle
                        v-for="([left, top], index) in rivets"
                        :key="index"
                        r="2.6"
                        :cx="left"
                        :cy="top"
                    />
                </g>
                <path :d="arc(0, limit, 73)" fill="none" stroke="#4f8f7c" stroke-width="8" />
                <path
                    :d="arc(Math.min(terms.at, limit), limit, 73)"
                    fill="none"
                    stroke="#d8602f"
                    stroke-width="8"
                />
                <path
                    :d="arc(limit, limit + 0.5, 73)"
                    fill="none"
                    stroke="#ff3b24"
                    stroke-width="13"
                />
                <g stroke="#f1e9d3" stroke-width="2">
                    <path v-for="tick in ticks" :key="tick.value" :d="tick.line" />
                </g>
                <g fill="#f1e9d3" font-size="11" text-anchor="middle" dominant-baseline="central">
                    <text
                        v-for="tick in ticks"
                        :key="tick.value"
                        :x="tick.label[0]"
                        :y="tick.label[1]"
                    >
                        {{ tick.value }}
                    </text>
                </g>
                <g
                    v-if="ghost !== null"
                    class="needle ghost"
                    :style="{ transform: `rotate(${angle(ghost)}deg)` }"
                >
                    <path d="M97 100 100 32l3 68Z" />
                </g>
                <g class="needle" :style="{ transform: `rotate(${angle(pressure)}deg)` }">
                    <g class="jitter">
                        <path
                            d="M95 112 100 28l5 84Z"
                            fill="#ffb54d"
                            stroke="#4a2a08"
                            stroke-width="1.5"
                        />
                    </g>
                </g>
                <circle cx="100" cy="100" r="11" fill="#c39c5c" stroke="#3d2e18" stroke-width="3" />
                <circle class="lamp" cx="100" cy="160" r="8" fill="#ff5a3a" />
                <text
                    x="100"
                    y="140"
                    fill="#f1e9d3"
                    font-size="22"
                    font-weight="bold"
                    text-anchor="middle"
                >
                    {{ pressure }}
                </text>
            </svg>
        </HintTip>
        <div class="caption">
            <h2>{{ translate("battle.pressure") }}</h2>
            <span>{{ translate("battle.limit", { limit }) }}</span>
            <HintTip
                :title="translate('terms.highPressure.name')"
                :text="translate('terms.highPressure.text', { at: terms.at })"
            >
                <span class="badge" :class="{ on: high }">
                    {{
                        high
                            ? translate("battle.high")
                            : translate("battle.highLine", { at: terms.at })
                    }}
                </span>
            </HintTip>
            <strong class="warning" role="status">
                {{
                    bursting
                        ? translate("battle.willBurst")
                        : danger
                          ? translate("battle.burstSoon")
                          : ""
                }}
            </strong>
        </div>
    </section>
</template>

<style scoped lang="scss">
.gauge {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-width: 0;
    min-height: 0;
    gap: 4px;

    > .hint {
        width: min(100%, 36vh, 280px);
    }

    svg {
        display: block;
        width: 100%;
    }
}

.needle {
    transform-origin: 100px 100px;
    transition: transform 0.3s cubic-bezier(0.3, 1.6, 0.6, 1);
}

.ghost {
    fill: #f1e9d3;
    opacity: 0.45;
}

.jitter {
    transform-origin: 100px 100px;
}

.lamp {
    opacity: 0.12;
}

.danger {
    .lamp {
        opacity: 1;
    }

    .jitter {
        animation: jitter 0.16s linear infinite alternate;
    }

    .lamp {
        animation: blink 0.7s ease-in-out infinite alternate;
    }
}

.caption {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 2px 10px;
    padding: 4px 8px;
    background: var(--plate);
    border: 1px solid var(--brass-lo);
    font-size: 13px;

    h2 {
        font-size: 15px;
    }
}

.badge {
    padding: 0 6px;
    border: 1px solid var(--brass-lo);
    color: var(--muted);

    &.on {
        border-color: #ff9a5c;
        background: #5b240f;
        color: #ffe0c8;
    }
}

.warning {
    flex-basis: 100%;
    min-height: 1.3em;
    text-align: center;
    color: var(--danger);
}

@keyframes jitter {
    from {
        transform: rotate(-2.5deg);
    }

    to {
        transform: rotate(2.5deg);
    }
}

@keyframes blink {
    from {
        opacity: 0.2;
    }

    to {
        opacity: 1;
    }
}

@media (max-width: 900px) {
    .gauge {
        flex-direction: row;

        > .hint {
            width: 104px;
            flex: none;
        }
    }

    .caption {
        flex-direction: column;
        padding: 2px 4px;

        span {
            white-space: nowrap;
        }
    }

    .warning {
        flex-basis: auto;
        max-width: 5.5em;
        font-size: 12px;
    }
}
</style>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { EnemyState, IntentPreview } from "../../engine/types";
import EnemyArt from "../art/EnemyArt.vue";
import { bulkOf } from "../art/enemyBulk";
import type { Floater } from "../composables/useBattleFx";
import FloatingNumbers from "./FloatingNumbers.vue";
import IntentBadge from "./IntentBadge.vue";
import VitalsBar from "./VitalsBar.vue";

const props = defineProps<{
    enemy: EnemyState;
    intent: IntentPreview | null;
    forecast: { amount: number; times: number } | null;
    aimed: boolean;
    targetable: boolean;
    hit: number;
    lunge: number;
    floaters: readonly Floater[];
}>();
defineEmits<{ choose: []; aim: [] }>();

const { t: translate } = useI18n();
const bulk = computed(() => bulkOf(props.enemy.defId));
const dead = computed(() => props.enemy.hp <= 0);
const forecastText = computed(() => {
    const { forecast } = props;
    if (!forecast) return "";
    const value =
        forecast.times > 1 ? `${forecast.amount}×${forecast.times}` : String(forecast.amount);
    return translate("battle.forecast", { value });
});
/** 在两个同样的动画名之间来回切换，连续触发时动画才会重放。 */
const parity = (count: number) => (count === 0 ? "" : count % 2 ? "odd" : "even");
</script>

<template>
    <article
        class="enemy"
        :class="{ aimed, targetable, dead }"
        :style="{ '--wide': bulk.wide, '--tall': bulk.tall }"
        :data-enemy-uid="enemy.uid"
    >
        <div class="intent-slot">
            <IntentBadge v-if="intent && !dead" :intent="intent" />
        </div>
        <button
            type="button"
            class="body"
            :disabled="dead"
            :aria-label="translate(`enemies.${enemy.defId}.name`)"
            :aria-pressed="aimed"
            @click="$emit('choose')"
            @pointerenter="$emit('aim')"
            @focus="$emit('aim')"
        >
            <span class="lunge" :class="parity(lunge)">
                <span class="shake" :class="parity(hit)">
                    <EnemyArt :enemy-id="enemy.defId" preserveAspectRatio="xMidYMax meet" />
                </span>
            </span>
            <span v-if="forecast && !dead" class="forecast">{{ forecastText }}</span>
            <FloatingNumbers :items="floaters" />
        </button>
        <div class="info">
            <h2>{{ translate(`enemies.${enemy.defId}.name`) }}</h2>
            <VitalsBar
                :hp="enemy.hp"
                :max-hp="enemy.maxHp"
                :guard="enemy.guard"
                :statuses="enemy.statuses"
            />
        </div>
    </article>
</template>

<style scoped lang="scss">
.enemy {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr) auto;
    justify-items: center;
    flex: 0 1 calc(300px * var(--wide));
    min-width: 0;
    height: 100%;
}

.intent-slot {
    display: flex;
    align-items: flex-end;
    min-height: 34px;
}

.body {
    position: relative;
    width: 100%;
    height: 100%;
    min-height: 0;
    padding: 4px;
    border: 2px dashed transparent;
    background: none;

    &:disabled {
        cursor: default;
    }
}

.targetable .body {
    border-color: #b8945a88;
}

.aimed .body {
    border-color: var(--lamp);
    border-style: solid;
}

.lunge,
.shake {
    display: flex;
    align-items: flex-end;
    width: 100%;
    height: 100%;
}

.shake svg {
    display: block;
    width: 100%;
    height: calc(100% * var(--tall));
    transition:
        transform 0.55s ease-in,
        opacity 0.55s ease-in;
}

.dead {
    .shake svg {
        transform: translateY(45%) rotate(14deg);
        opacity: 0;
    }

    .info {
        opacity: 0.55;
    }
}

.shake.odd {
    animation: shake-odd 0.28s;
}

.shake.even {
    animation: shake-even 0.28s;
}

.lunge.odd {
    animation: lunge-odd 0.3s;
}

.lunge.even {
    animation: lunge-even 0.3s;
}

.forecast {
    position: absolute;
    left: 50%;
    bottom: 6px;
    transform: translateX(-50%);
    padding: 2px 10px;
    border: 1px solid var(--lamp);
    background: #2a1a08;
    color: #ffe2b0;
    font-weight: bold;
    white-space: nowrap;
}

.info {
    width: min(100%, 250px);
    padding: 0 4px;
    text-align: center;

    h2 {
        font-size: 15px;
        text-shadow: 0 1px 3px #000;
    }
}

@keyframes shake-odd {
    25% {
        transform: translateX(-10px) rotate(-3deg);
    }

    55% {
        transform: translateX(8px) rotate(2deg);
    }
}

@keyframes shake-even {
    25% {
        transform: translateX(-10px) rotate(-3deg);
    }

    55% {
        transform: translateX(8px) rotate(2deg);
    }
}

@keyframes lunge-odd {
    40% {
        transform: translate(-24px, 14px) scale(1.08);
    }
}

@keyframes lunge-even {
    40% {
        transform: translate(-24px, 14px) scale(1.08);
    }
}
</style>

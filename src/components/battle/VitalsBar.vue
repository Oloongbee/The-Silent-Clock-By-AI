<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { STATUS_IDS, type Statuses } from "../../engine/types";
import GameIcon from "../art/GameIcon.vue";
import HintTip from "../common/HintTip.vue";

const props = defineProps<{ hp: number; maxHp: number; guard: number; statuses: Statuses }>();
const { t: translate } = useI18n();

const ratio = computed(() => Math.max(0, props.hp / props.maxHp));
const shown = computed(() => STATUS_IDS.filter((statusKey) => props.statuses[statusKey] > 0));
</script>

<template>
    <div class="vitals">
        <div class="row">
            <Transition name="guard">
                <HintTip
                    v-if="guard > 0"
                    :title="translate('terms.guard.name')"
                    :text="translate('terms.guard.text')"
                >
                    <span :key="guard" class="guard">
                        <GameIcon name="guard" />
                        <span class="visually-hidden">{{ translate("battle.guard") }}</span>
                        {{ guard }}
                    </span>
                </HintTip>
            </Transition>
            <div
                class="health"
                role="meter"
                :aria-label="translate('battle.hp')"
                aria-valuemin="0"
                :aria-valuemax="maxHp"
                :aria-valuenow="hp"
            >
                <span class="fill" :style="{ transform: `scaleX(${ratio})` }" />
                <span class="value">{{ hp }} / {{ maxHp }}</span>
            </div>
        </div>
        <ul>
            <li v-for="statusKey in shown" :key="statusKey">
                <HintTip
                    :title="translate(`statuses.${statusKey}.name`)"
                    :text="translate(`statuses.${statusKey}.text`)"
                >
                    <span :key="statuses[statusKey]" class="status">
                        <GameIcon :name="statusKey" />
                        <span class="label">{{ translate(`statuses.${statusKey}.name`) }}</span>
                        <strong>{{ statuses[statusKey] }}</strong>
                    </span>
                </HintTip>
            </li>
        </ul>
    </div>
</template>

<style scoped lang="scss">
.vitals {
    width: 100%;
}

.row {
    display: flex;
    align-items: center;
    gap: 5px;
}

.guard {
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 1px 6px;
    border: 2px solid #8fd0e0;
    background: #0d2a33;
    font-weight: bold;
    animation: pop 0.25s ease-out;
}

.health {
    position: relative;
    flex: 1;
    height: 20px;
    overflow: hidden;
    border: 2px solid var(--brass);
    background: #140d0b;

    .fill {
        position: absolute;
        inset: 0;
        background: #8e3426;
        transform-origin: left;
        transition: transform 0.25s ease-out;
    }

    .value {
        position: relative;
        display: block;
        text-align: center;
        font-size: 12px;
        font-weight: bold;
        line-height: 16px;
        font-variant-numeric: tabular-nums;
    }
}

ul {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 4px;
    min-height: 24px;
    margin: 4px 0 0;
    padding: 0;
    list-style: none;
}

.status {
    display: flex;
    align-items: center;
    gap: 3px;
    padding: 1px 6px;
    border: 1px solid var(--brass-lo);
    background: var(--plate);
    font-size: 12px;
    animation: pop 0.25s ease-out;
}

.guard-enter-active,
.guard-leave-active {
    transition:
        transform 0.2s,
        opacity 0.2s;
}

.guard-enter-from,
.guard-leave-to {
    transform: scale(1.8);
    opacity: 0;
}

@keyframes pop {
    from {
        transform: scale(1.35);
    }
}

@media (max-width: 900px) {
    .label {
        display: none;
    }
}
</style>

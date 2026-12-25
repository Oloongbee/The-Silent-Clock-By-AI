<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { relicDef } from "../../stores/library";
import RelicArt from "../art/RelicArt.vue";
import HintTip from "../common/HintTip.vue";
import { FIRST_BURST_FLASH, type Flashes } from "../composables/useBattleFx";
import { useGameText } from "../composables/useGameText";

const props = defineProps<{ relics: readonly string[]; flashes?: Flashes }>();
const { t: translate } = useI18n();
const { relicName, relicText } = useGameText();

/** 在两个同样的动画名之间切换，连续触发时动画才会重放。 */
function flashClass(relicId: string): string {
    const def = relicDef(relicId);
    const keys = [...(def?.passives ?? [])];
    if (def?.firstBurstLoss !== undefined) keys.push(FIRST_BURST_FLASH);
    const count = keys.reduce((total, key) => total + (props.flashes?.[key] ?? 0), 0);
    return count === 0 ? "" : count % 2 ? "odd" : "even";
}
</script>

<template>
    <ul class="relics" :aria-label="translate('run.relics')">
        <li v-for="relicId in relics" :key="relicId">
            <HintTip :title="relicName(relicId)" :text="relicText(relicId)">
                <span class="relic" :class="flashClass(relicId)" :data-relic="relicId">
                    <RelicArt :relic-id="relicId" />
                    <span class="visually-hidden">{{ relicName(relicId) }}</span>
                </span>
            </HintTip>
        </li>
    </ul>
</template>

<style scoped lang="scss">
.relics {
    display: flex;
    flex: 1 1 auto;
    min-width: 0;
    gap: 2px;
    margin: 0;
    padding: 0;
    overflow-x: auto;
    list-style: none;
    scrollbar-width: thin;
}

li {
    display: flex;
    flex: none;
}

.relic {
    display: block;
    width: 40px;
    height: 40px;
    padding: 5px;
    border-radius: 50%;

    svg {
        display: block;
        width: 100%;
        height: 100%;
    }

    &.odd {
        animation: flash-odd 0.8s ease-out;
    }

    &.even {
        animation: flash-even 0.8s ease-out;
    }
}

@keyframes flash-odd {
    15% {
        background: #ffd58a;
        box-shadow: 0 0 14px 6px #f6b965;
    }
}

@keyframes flash-even {
    15% {
        background: #ffd58a;
        box-shadow: 0 0 14px 6px #f6b965;
    }
}

@media (prefers-reduced-motion: reduce) {
    /* 全局规则把动画压到瞬间结束，那样就看不出哪件遗物触发了；只变底色，不算运动。 */
    .relic.odd,
    .relic.even {
        animation-duration: 0.8s !important;
    }
}
</style>

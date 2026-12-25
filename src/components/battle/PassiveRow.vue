<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { PassiveInstance } from "../../engine/types";
import { passiveCardId } from "../../stores/library";
import CardArt from "../art/CardArt.vue";
import HintTip from "../common/HintTip.vue";
import type { Flashes } from "../composables/useBattleFx";
import { useGameText } from "../composables/useGameText";

const props = defineProps<{ passives: readonly PassiveInstance[]; flashes: Flashes }>();
const { t: translate } = useI18n();
const { passiveName, passiveText } = useGameText();

/** 同一种效果合成一格，标出份数。 */
const stacks = computed(() => {
    const counts = new Map<string, number>();
    for (const passive of props.passives) {
        counts.set(passive.defId, (counts.get(passive.defId) ?? 0) + 1);
    }
    return [...counts].map(([defId, count]) => {
        const flashed = props.flashes[defId] ?? 0;
        return { defId, count, flash: flashed === 0 ? "" : flashed % 2 ? "odd" : "even" };
    });
});
</script>

<template>
    <ul :aria-label="translate('battle.passives')">
        <li v-for="stack in stacks" :key="stack.defId" :data-passive="stack.defId">
            <HintTip :title="passiveName(stack.defId)" :text="passiveText(stack.defId)">
                <span class="passive" :class="stack.flash">
                    <CardArt :card-id="passiveCardId(stack.defId)" />
                    <span class="visually-hidden">{{ passiveName(stack.defId) }}</span>
                    <strong v-if="stack.count > 1">×{{ stack.count }}</strong>
                </span>
            </HintTip>
        </li>
    </ul>
</template>

<style scoped lang="scss">
ul {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 6px;
    margin: 4px 0 0;
    padding: 0;
    list-style: none;
}

.passive {
    position: relative;
    display: grid;
    place-items: center;
    width: 52px;
    height: 40px;
    border: 2px solid var(--brass);
    background: #10292a;

    svg {
        width: 100%;
        height: 100%;
    }

    strong {
        position: absolute;
        right: 1px;
        bottom: 0;
        padding: 0 3px;
        background: #04100f;
        font-size: 12px;
    }

    &.odd {
        animation: glow-odd 0.8s ease-out;
    }

    &.even {
        animation: glow-even 0.8s ease-out;
    }
}

@keyframes glow-odd {
    15% {
        border-color: #fff1cc;
        box-shadow: 0 0 14px 6px #f6b965;
    }
}

@keyframes glow-even {
    15% {
        border-color: #fff1cc;
        box-shadow: 0 0 14px 6px #f6b965;
    }
}

@media (prefers-reduced-motion: reduce) {
    /* 只变颜色，不算运动；被全局规则压到瞬间结束就看不出触发了。 */
    .passive.odd,
    .passive.even {
        animation-duration: 0.8s !important;
    }
}
</style>

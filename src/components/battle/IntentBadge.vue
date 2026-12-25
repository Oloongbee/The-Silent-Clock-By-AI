<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { IntentPreview } from "../../engine/types";
import GameIcon from "../art/GameIcon.vue";
import HintTip from "../common/HintTip.vue";

const props = defineProps<{ intent: IntentPreview }>();
const { t: translate } = useI18n();

const attackText = computed(() => {
    const attack = props.intent.attack;
    if (!attack) return "";
    return attack.times > 1 ? `${attack.amount}×${attack.times}` : String(attack.amount);
});

/** 悬停说明：逐项列出效果。 */
const detail = computed(() => {
    const { attack, guard, pressure, statuses } = props.intent;
    const lines = [
        attack ? `${translate("cardType.attack")} ${attackText.value}` : "",
        guard ? `${translate("battle.guard")} +${guard}` : "",
        pressure ? `${translate("battle.pressure")} +${pressure}` : "",
        ...statuses.map(
            ({ status, stacks }) => `${translate(`statuses.${status}.name`)} +${stacks}`
        ),
    ];
    return lines.filter(Boolean).join(" · ");
});
</script>

<template>
    <HintTip
        :title="`${translate('battle.intent')} · ${translate(`moves.${intent.moveId}`)}`"
        :text="detail"
    >
        <span class="intent">
            <span class="move">{{ translate(`moves.${intent.moveId}`) }}</span>
            <span v-if="intent.attack" class="item attack"
                ><GameIcon name="attack" />{{ attackText }}</span
            >
            <span v-if="intent.guard" class="item"
                ><GameIcon name="guard" />{{ intent.guard }}</span
            >
            <span v-if="intent.pressure" class="item"
                ><GameIcon name="pressure" />+{{ intent.pressure }}</span
            >
            <span v-for="entry in intent.statuses" :key="entry.status" class="item">
                <GameIcon :name="entry.status" />{{ entry.stacks }}
            </span>
            <span class="visually-hidden">{{ detail }}</span>
        </span>
    </HintTip>
</template>

<style scoped lang="scss">
.intent {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 2px 8px;
    padding: 3px 10px;
    border: 1px solid var(--brass);
    border-radius: 14px 14px 2px 2px;
    background: var(--plate);
    font-size: 13px;
}

.move {
    font-family: var(--font-title);
    color: var(--brass-hi);
}

.item {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    font-size: 16px;
    font-weight: bold;
}

.attack {
    color: #ffb59f;
}
</style>

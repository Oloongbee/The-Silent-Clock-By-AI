<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { CardDef } from "../../engine/types";
import { useBattleStore } from "../../stores/battle";

const props = defineProps<{ card: CardDef }>();
const store = useBattleStore();
const { t: translate } = useI18n();

const terms = computed(() => {
    const keys = new Set<string>();
    for (const effect of props.card.effects) {
        if (effect.when === "highPressure") keys.add("terms.highPressure");
        if (effect.kind === "status") keys.add(`statuses.${effect.status}`);
        if (effect.kind === "guard" || effect.kind === "ventAll") keys.add("terms.guard");
        if (effect.kind === "grantPassive") keys.add("terms.passive");
    }
    if (props.card.exhaust) keys.add("terms.exhaust");
    return [...keys];
});
const params = computed(() => ({ at: store.pressureTerms.at }));
</script>

<template>
    <aside class="glossary" :class="{ plain: !terms.length }">
        <p>{{ translate(card.targeting === "chosen" ? "battle.dragHint" : "battle.playHint") }}</p>
        <dl v-if="terms.length">
            <div v-for="key in terms" :key="key">
                <dt>{{ translate(`${key}.name`) }}</dt>
                <dd>{{ translate(`${key}.text`, params) }}</dd>
            </div>
        </dl>
    </aside>
</template>

<style scoped lang="scss">
.glossary {
    max-width: 260px;
    padding: 6px 10px;
    border: 1px solid var(--brass);
    background: var(--plate);
    font-size: 12px;
    line-height: 1.5;
    pointer-events: none;

    p,
    dl,
    dd {
        margin: 0;
    }

    p {
        color: var(--muted);
    }

    dt {
        margin-top: 4px;
        font-family: var(--font-title);
        font-weight: bold;
        color: var(--brass-hi);
    }
}

@media (max-width: 900px) {
    .glossary p,
    .glossary.plain {
        display: none;
    }
}
</style>

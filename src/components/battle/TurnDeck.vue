<script setup lang="ts">
import { useI18n } from "vue-i18n";

defineProps<{ discardCount: number; exhaustCount: number; locked: boolean }>();
defineEmits<{ end: []; openDiscard: []; openExhaust: [] }>();
const { t: translate } = useI18n();
</script>

<template>
    <div class="turn">
        <button
            type="button"
            class="brass-button primary end"
            :disabled="locked"
            @click="$emit('end')"
        >
            {{ translate("battle.endTurn") }}
            <kbd aria-hidden="true">E</kbd>
        </button>
        <button type="button" class="brass-button pile" @click="$emit('openDiscard')">
            <span>{{ translate("battle.discardPile") }}</span>
            <strong>{{ discardCount }}</strong>
        </button>
        <button
            v-if="exhaustCount"
            type="button"
            class="brass-button pile"
            @click="$emit('openExhaust')"
        >
            <span>{{ translate("battle.exhaustPile") }}</span>
            <strong>{{ exhaustCount }}</strong>
        </button>
    </div>
</template>

<style scoped lang="scss">
.turn {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
}

.end {
    font-size: clamp(17px, 2.6vh, 24px);
}

kbd {
    margin-left: 4px;
    font-size: 11px;
}

.pile {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
}

@media (max-width: 900px) {
    .turn {
        flex-direction: row-reverse;
        flex-wrap: wrap;
        justify-content: flex-start;
        align-items: center;
        gap: 4px;
    }

    .end {
        padding-inline: 0.5em;
        font-size: 15px;
    }

    .pile {
        gap: 4px;
        padding-inline: 0.35em;
        font-size: 11px;
    }

    kbd {
        display: none;
    }
}
</style>

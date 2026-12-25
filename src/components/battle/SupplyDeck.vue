<script setup lang="ts">
import { useI18n } from "vue-i18n";
import GameIcon from "../art/GameIcon.vue";

defineProps<{ air: number; airPerTurn: number; drawCount: number }>();
defineEmits<{ open: [] }>();
const { t: translate } = useI18n();
</script>

<template>
    <div class="supply">
        <div class="air" :class="{ empty: air === 0 }" role="status">
            <GameIcon name="air" />
            <strong
                >{{ air }}<small>/{{ airPerTurn }}</small></strong
            >
            <span>{{ translate("battle.air") }}</span>
        </div>
        <button type="button" class="brass-button pile" @click="$emit('open')">
            <span>{{ translate("battle.drawPile") }}</span>
            <strong>{{ drawCount }}</strong>
        </button>
    </div>
</template>

<style scoped lang="scss">
.supply {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    gap: 12px;
}

.air {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: clamp(76px, 12vh, 112px);
    aspect-ratio: 1;
    border: 6px double var(--brass-hi);
    border-radius: 50%;
    background: #12504a;
    line-height: 1.1;

    strong {
        font-family: var(--font-title);
        font-size: clamp(22px, 3.6vh, 34px);
    }

    small {
        font-size: 0.6em;
    }

    span {
        font-size: 12px;
    }

    &.empty {
        background: #1b2826;
        border-color: var(--brass-lo);
    }
}

.pile {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
}

@media (max-width: 700px) {
    .supply {
        flex-direction: row;
        justify-content: flex-start;
        gap: 6px;
    }

    .air {
        width: 58px;
        border-width: 4px;

        .game-icon {
            display: none;
        }
    }

    .pile {
        padding-inline: 0.5em;
        font-size: 12px;
    }
}
</style>

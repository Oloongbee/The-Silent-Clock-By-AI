<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { MAX_COPIES, MIN_DECK_SIZE, useBattleStore } from "../../stores/battle";
import CardFace from "../card/CardFace.vue";
import { useGameText } from "../composables/useGameText";

const store = useBattleStore();
const { t: translate } = useI18n();
const { cardName } = useGameText();
</script>

<template>
    <section class="editor">
        <header>
            <h2>{{ translate("prepare.deck") }}</h2>
            <span :class="{ short: store.deck.length < MIN_DECK_SIZE }" aria-live="polite">
                {{
                    translate("prepare.deckCount", { count: store.deck.length, min: MIN_DECK_SIZE })
                }}
            </span>
            <button type="button" class="brass-button" @click="store.resetDeck()">
                {{ translate("prepare.reset") }}
            </button>
        </header>
        <ul>
            <li v-for="cardKey in store.cardIds()" :key="cardKey">
                <CardFace :card-id="cardKey" :dimmed="store.copiesOf(cardKey) === 0" />
                <div class="stepper">
                    <button
                        type="button"
                        :aria-label="translate('prepare.remove', { name: cardName(cardKey) })"
                        :disabled="store.copiesOf(cardKey) === 0"
                        @click="store.removeCard(cardKey)"
                    >
                        −
                    </button>
                    <output>{{ store.copiesOf(cardKey) }}</output>
                    <button
                        type="button"
                        :aria-label="translate('prepare.add', { name: cardName(cardKey) })"
                        :disabled="store.copiesOf(cardKey) >= MAX_COPIES"
                        @click="store.addCard(cardKey)"
                    >
                        +
                    </button>
                </div>
            </li>
        </ul>
    </section>
</template>

<style scoped lang="scss">
.editor {
    --card-w: clamp(92px, min(7.6vw, 18vh), 160px);
    display: flex;
    flex-direction: column;
    min-height: 0;
}

header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 18px;
    margin-bottom: 1.5vh;

    h2 {
        font-size: 20px;
        color: var(--brass-hi);
    }

    button {
        margin-left: auto;
    }
}

.short {
    color: var(--danger);
    font-weight: bold;
}

ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, var(--card-w));
    justify-content: space-between;
    gap: 1.6vh 8px;
    min-height: 0;
    margin: 0;
    padding: 0 8px 8px 0;
    overflow-y: auto;
    list-style: none;
    scrollbar-color: var(--brass) #06171a;
}

.stepper {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 4px;
    background: var(--plate);
    border: 1px solid var(--brass-lo);

    button {
        width: 40px;
        height: 40px;
        border: 0;
        background: #1d3432;
        font-size: 18px;
        line-height: 1;

        &:disabled {
            color: #6f7d74;
        }
    }

    output {
        font-weight: bold;
        font-variant-numeric: tabular-nums;
    }
}

@media (max-width: 500px) {
    .editor {
        --card-w: 112px;
    }

    ul {
        justify-content: space-evenly;
    }
}
</style>

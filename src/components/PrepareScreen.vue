<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { MIN_DECK_SIZE, randomSeed, useBattleStore } from "../stores/battle";
import { useSceneStore } from "../stores/scene";
import SunkenCity from "./art/SunkenCity.vue";
import LanguageSwitch from "./common/LanguageSwitch.vue";
import DeckEditor from "./prepare/DeckEditor.vue";
import EncounterPicker from "./prepare/EncounterPicker.vue";

const store = useBattleStore();
const scenes = useSceneStore();
const { t: translate } = useI18n();

function readSeed(event: Event): void {
    const input = event.target as HTMLInputElement;
    store.seed = Number(input.value.replace(/\D/g, "")) >>> 0;
    input.value = String(store.seed);
}
</script>

<template>
    <main class="prepare">
        <SunkenCity />
        <header>
            <div>
                <h1>{{ translate("app.title") }}</h1>
                <p>{{ translate("title.practice") }}</p>
            </div>
            <div class="actions">
                <button
                    type="button"
                    class="brass-button"
                    data-action="title"
                    @click="scenes.show('title')"
                >
                    {{ translate("prepare.toTitle") }}
                </button>
                <LanguageSwitch />
            </div>
        </header>
        <section class="setup plate">
            <EncounterPicker />
            <div class="seed">
                <label for="seed">{{ translate("prepare.seed") }}</label>
                <input
                    id="seed"
                    :value="store.seed"
                    inputmode="numeric"
                    maxlength="10"
                    @change="readSeed"
                />
                <button type="button" class="brass-button" @click="store.seed = randomSeed()">
                    {{ translate("prepare.reroll") }}
                </button>
            </div>
            <button
                type="button"
                class="brass-button primary start"
                :disabled="store.deck.length < MIN_DECK_SIZE"
                @click="store.startBattle()"
            >
                {{ translate("prepare.start") }}
            </button>
        </section>
        <DeckEditor />
    </main>
</template>

<style scoped lang="scss">
.prepare {
    position: relative;
    display: grid;
    grid-template-columns: clamp(250px, 22vw, 340px) minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
    gap: 2vh 2vw;
    height: 100dvh;
    padding: 2vh 2vw;
    overflow: hidden;

    > :not(:first-child) {
        position: relative;
    }
}

header {
    grid-column: 1 / -1;
    display: flex;
    justify-content: space-between;
    align-items: center;

    h1 {
        font-size: clamp(30px, 5.5vh, 56px);
        color: var(--brass-hi);
    }

    p {
        margin: 0;
        font-size: 14px;
    }
}

.actions {
    display: flex;
    align-items: center;
    gap: 10px;
}

.setup {
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 2vh;
    padding: 2vh 16px;
}

.seed,
.start {
    flex: none;
}

.seed {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;

    input {
        /* 种子最长 10 位，宽度不足时让按钮换行而不是挤输入框。 */
        flex: 1 0 14ch;
        min-width: 0;
        min-height: 40px;
        padding: 6px 8px;
        border: 1px solid var(--brass);
        background: #04100f;
        color: var(--paper);
        font: inherit;
        font-variant-numeric: tabular-nums;
    }

    label,
    button {
        white-space: nowrap;
    }
}

.start {
    margin-top: auto;
    font-size: 22px;
}

@media (max-width: 800px) {
    .prepare {
        grid-template-columns: minmax(0, 1fr);
        grid-template-rows: none;
        height: auto;
        min-height: 100dvh;
        padding: 12px;
    }
}
</style>

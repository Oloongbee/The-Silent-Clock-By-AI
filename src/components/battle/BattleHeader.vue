<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { useBattleStore } from "../../stores/battle";
import LanguageSwitch from "../common/LanguageSwitch.vue";

const store = useBattleStore();
const { t: translate } = useI18n();
</script>

<template>
    <header>
        <div class="title">
            <h1>{{ translate(`encounters.${store.view?.encounterId}.name`) }}</h1>
            <span>{{ translate("battle.turn", { turn: store.view?.turn ?? 1 }) }}</span>
            <span class="seed">{{ translate("battle.seed", { seed: store.seed }) }}</span>
            <span class="keys">{{ translate("battle.keys") }}</span>
        </div>
        <div class="actions">
            <button type="button" class="brass-button" @click="store.startBattle()">
                {{ translate("battle.restart") }}
            </button>
            <button type="button" class="brass-button" @click="store.leaveBattle()">
                {{ translate("battle.leave") }}
            </button>
            <LanguageSwitch />
        </div>
    </header>
</template>

<style scoped lang="scss">
header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 12px;
    padding: 6px 12px;
    border-bottom: 2px solid var(--brass-lo);
    background: var(--plate);
}

.title,
.actions {
    display: flex;
    align-items: center;
    gap: 10px;
}

h1 {
    font-size: 19px;
    color: var(--brass-hi);
}

span {
    font-size: 13px;
}

.seed,
.keys {
    color: var(--muted);
}

button {
    padding-block: 0.2em;
    font-size: 13px;
}

@media (max-width: 1500px), (hover: none) {
    .keys {
        display: none;
    }
}

@media (max-width: 700px) {
    header {
        padding: 4px 8px;
    }

    .seed {
        display: none;
    }

    h1 {
        font-size: 16px;
    }

    .actions {
        gap: 6px;
    }

    button {
        padding-inline: 0.5em;
    }
}
</style>

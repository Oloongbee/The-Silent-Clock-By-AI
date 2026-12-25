<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { useBattleStore } from "../../stores/battle";
import EnemyArt from "../art/EnemyArt.vue";

const store = useBattleStore();
const { t: translate } = useI18n();
</script>

<template>
    <fieldset>
        <legend>{{ translate("prepare.encounter") }}</legend>
        <div class="list">
            <label
                v-for="encounterKey in store.encounterIds()"
                :key="encounterKey"
                :class="{ chosen: store.encounterId === encounterKey }"
            >
                <input
                    v-model="store.encounterId"
                    type="radio"
                    name="encounter"
                    :value="encounterKey"
                    class="visually-hidden"
                />
                <span class="portraits">
                    <EnemyArt
                        v-for="(enemy, index) in store.encounterDef(encounterKey)?.enemies"
                        :key="index"
                        :enemy-id="enemy"
                    />
                </span>
                <span>
                    <strong>{{ translate(`encounters.${encounterKey}.name`) }}</strong>
                    <small>{{ translate(`encounters.${encounterKey}.hint`) }}</small>
                </span>
            </label>
        </div>
    </fieldset>
</template>

<style scoped lang="scss">
fieldset {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 0;
}

legend {
    margin-bottom: 1vh;
    font-family: var(--font-title);
    font-size: 18px;
    color: var(--brass-hi);
}

.list {
    display: flex;
    flex-direction: column;
    gap: 1.2vh;
    min-height: 0;
    padding: 2px 6px 2px 2px;
    overflow-y: auto;
    scrollbar-color: var(--brass) #06171a;
}

@media (max-width: 800px) {
    .list {
        max-height: 44dvh;
    }
}

label {
    flex: none;
    display: grid;
    grid-template-columns: 80px 1fr;
    align-items: center;
    gap: 10px;
    padding: 6px 8px;
    border: 2px solid var(--brass-lo);
    background: #08181a;
    cursor: pointer;

    &.chosen {
        border-color: var(--lamp);
        background: #2a2312;
    }

    &:focus-within {
        outline: 2px solid var(--paper);
    }
}

.portraits {
    display: flex;
    height: clamp(52px, 9vh, 90px);

    svg {
        flex: 1;
        min-width: 0;
        height: 100%;
    }
}

strong {
    display: block;
    font-family: var(--font-title);
    font-size: 17px;
}

small {
    color: var(--muted);
    line-height: 1.4;
}
</style>

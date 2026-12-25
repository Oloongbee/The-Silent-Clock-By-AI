<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { pickBlocker } from "../../stores/library";
import { useRunStore } from "../../stores/run";
import AirPocketScene from "../art/scenes/AirPocketScene.vue";
import ChoiceButton from "./ChoiceButton.vue";
import DeckDialog from "./DeckDialog.vue";
import RoomFrame from "./RoomFrame.vue";

const runs = useRunStore();
const { t: translate } = useI18n();
const picking = ref(false);

const restText = computed(() => {
    const from = runs.run?.hp ?? 0;
    const amount = runs.healPreview;
    if (amount === 0) return translate("airPocket.restFull");
    return translate("airPocket.restText", { amount, from, to: from + amount });
});
const upgradable = computed(() =>
    (runs.run?.deck ?? []).some((card) => pickBlocker(card.defId, "upgrade") === null)
);
</script>

<template>
    <RoomFrame :title="translate('airPocket.title')" :text="translate('airPocket.text')">
        <template #picture><AirPocketScene /></template>
        <ChoiceButton
            data-action="rest"
            :label="translate('airPocket.rest')"
            :detail="restText"
            @choose="runs.dispatch({ type: 'rest' })"
        />
        <ChoiceButton
            data-action="upgrade"
            :label="translate('airPocket.upgrade')"
            :detail="translate('airPocket.upgradeText')"
            :disabled="!upgradable"
            :reason="upgradable ? null : translate('airPocket.upgradeNone')"
            @choose="picking = true"
        />
        <DeckDialog
            v-if="picking && runs.run"
            :cards="runs.run.deck"
            purpose="upgrade"
            @close="picking = false"
            @confirm="runs.dispatch({ type: 'upgradeCard', cardUid: $event })"
        />
    </RoomFrame>
</template>

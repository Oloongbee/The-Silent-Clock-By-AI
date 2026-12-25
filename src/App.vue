<script setup lang="ts">
import { watchEffect } from "vue";
import { useI18n } from "vue-i18n";
import BattleScreen from "./components/BattleScreen.vue";
import PrepareScreen from "./components/PrepareScreen.vue";
import RunScreen from "./components/RunScreen.vue";
import TitleScreen from "./components/TitleScreen.vue";
import { useBattleStore } from "./stores/battle";
import { useSceneStore } from "./stores/scene";

const battle = useBattleStore();
const scenes = useSceneStore();
const { t: translate, locale } = useI18n();

watchEffect(() => {
    document.documentElement.lang = locale.value === "zh" ? "zh-CN" : "en";
    document.title = translate("app.title");
});
</script>

<template>
    <BattleScreen v-if="battle.scene === 'battle'" :key="battle.battleId" />
    <RunScreen v-else-if="scenes.current === 'run'" />
    <PrepareScreen v-else-if="scenes.current === 'practice'" />
    <TitleScreen v-else />
</template>

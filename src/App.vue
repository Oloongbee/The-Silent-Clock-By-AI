<script setup lang="ts">
import { watchEffect } from "vue";
import { useI18n } from "vue-i18n";
import BattleScreen from "./components/BattleScreen.vue";
import PrepareScreen from "./components/PrepareScreen.vue";
import { useBattleStore } from "./stores/battle";

const store = useBattleStore();
const { t: translate, locale } = useI18n();

watchEffect(() => {
    document.documentElement.lang = locale.value === "zh" ? "zh-CN" : "en";
    document.title = translate("app.title");
});
</script>

<template>
    <BattleScreen v-if="store.scene === 'battle'" :key="store.battleId" />
    <PrepareScreen v-else />
</template>

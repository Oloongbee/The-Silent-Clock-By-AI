<script setup lang="ts">
import { useI18n } from "vue-i18n";
import type { CardInstance } from "../../engine/types";
import CardBrowser from "../card/CardBrowser.vue";
import ModalPanel from "../common/ModalPanel.vue";

defineProps<{
    title: string;
    cards: readonly CardInstance[];
    sortByName?: boolean;
}>();
const emit = defineEmits<{ close: [] }>();
const { t: translate } = useI18n();
</script>

<template>
    <ModalPanel :title="`${title} · ${cards.length}`" @close="emit('close')">
        <p v-if="sortByName">{{ translate("pile.sorted") }}</p>
        <CardBrowser :cards="cards" :sort-by-name="sortByName" />
    </ModalPanel>
</template>

<style scoped lang="scss">
p {
    margin: 6px 0 0;
    color: var(--muted);
    font-size: 13px;
}
</style>

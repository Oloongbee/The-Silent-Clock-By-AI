<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { RunNotice } from "../../stores/runNotices";
import RelicArt from "../art/RelicArt.vue";
import { useGameText } from "../composables/useGameText";

const props = defineProps<{ notice: RunNotice }>();
const { t: translate } = useI18n();
const { cardName, relicName } = useGameText();

const text = computed(() => {
    const { key, params, cardId, relicId } = props.notice;
    const name = cardId ? cardName(cardId) : relicId ? relicName(relicId) : "";
    return translate(key, { ...params, name });
});
</script>

<template>
    <span class="notice" :class="notice.tone">
        <RelicArt v-if="notice.relicId" :relic-id="notice.relicId" />{{ text }}
    </span>
</template>

<style scoped lang="scss">
.notice {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 14px;
    border: 1px solid var(--brass);
    background: #10292a;

    &.gain {
        border-color: #e8cf94;
        background: #33280f;
        color: #ffe7b8;
    }

    &.loss {
        border-color: var(--danger);
        background: #33130c;
        color: #ffe1d8;
    }

    svg {
        width: 24px;
        height: 24px;
    }
}
</style>

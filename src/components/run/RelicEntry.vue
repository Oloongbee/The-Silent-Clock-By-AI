<script setup lang="ts">
import RelicArt from "../art/RelicArt.vue";
import { useGameText } from "../composables/useGameText";

defineProps<{ relicId: string }>();
const { relicName, relicText } = useGameText();
</script>

<template>
    <span class="entry">
        <RelicArt :relic-id="relicId" />
        <span>
            <strong>{{ relicName(relicId) }}</strong>
            <span>{{ relicText(relicId) }}</span>
        </span>
    </span>
</template>

<style scoped lang="scss">
.entry {
    display: flex;
    align-items: center;
    gap: 12px;
    text-align: left;
    font-size: 14px;
    line-height: 1.5;

    svg {
        flex: none;
        width: 52px;
        height: 52px;
    }
}

strong {
    display: block;
    color: var(--brass-hi);
    font-family: var(--font-title);
    font-size: 16px;
}
</style>

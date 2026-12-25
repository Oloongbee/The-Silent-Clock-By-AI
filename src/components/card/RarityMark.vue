<script setup lang="ts">
import type { CardRarity } from "../../engine/types";

defineProps<{ rarity: CardRarity }>();

/** 每档稀有度外形不同，不只靠颜色区分。 */
const MARKS: Record<CardRarity, { d: string; color: string }> = {
    starter: { d: "M3 8h14v4H3Z", color: "#98a296" },
    common: { d: "M10 4a6 6 0 1 0 .1 0Z", color: "#d9d2b8" },
    uncommon: { d: "M10 1 18 10 10 19 2 10Z", color: "#8fd8c2" },
    rare: {
        d: "M10 0 13 6.500 20 7.500 15 12.500 16.500 20 10 16.500 3.500 20 5 12.500 0 7.500 7 6.500Z",
        color: "#ffc25e",
    },
};
</script>

<template>
    <svg class="rarity" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
        <path :d="MARKS[rarity].d" :fill="MARKS[rarity].color" />
    </svg>
</template>

<style scoped>
.rarity {
    width: 1.05em;
    height: 1.05em;
    flex: none;
}
</style>

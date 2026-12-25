<script setup lang="ts">
import { computed } from "vue";
import { CARD_GLYPHS } from "./cardGlyphs";
import GlyphShapes from "./GlyphShapes.vue";

const props = defineProps<{ cardId: string }>();

/** 强化版沿用原版插画。 */
const shapes = computed(
    () => CARD_GLYPHS[props.cardId] ?? CARD_GLYPHS[props.cardId.replace(/Plus$/, "")] ?? []
);
</script>

<template>
    <svg viewBox="0 0 100 64" aria-hidden="true" focusable="false">
        <GlyphShapes :shapes="shapes" />
    </svg>
</template>

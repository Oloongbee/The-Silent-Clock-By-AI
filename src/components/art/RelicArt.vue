<script setup lang="ts">
import GlyphShapes from "./GlyphShapes.vue";
import { RELIC_GLYPHS } from "./relicGlyphs";

defineProps<{ relicId: string }>();
</script>

<template>
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <GlyphShapes :shapes="RELIC_GLYPHS[relicId] ?? []" />
    </svg>
</template>

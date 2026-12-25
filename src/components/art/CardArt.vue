<script setup lang="ts">
import { CARD_GLYPHS, type Glyph } from "./cardGlyphs";

defineProps<{ cardId: string }>();

const TONES: Record<Glyph["tone"], string> = {
    brass: "#c99c58",
    glow: "#ffd58a",
    water: "#7dc0ad",
    iron: "#98a296",
    danger: "#ff8a63",
};
</script>

<template>
    <svg viewBox="0 0 100 64" aria-hidden="true" focusable="false">
        <path
            v-for="(shape, index) in CARD_GLYPHS[cardId] ?? []"
            :key="index"
            :d="shape.d"
            :fill="shape.line ? 'none' : TONES[shape.tone]"
            :stroke="shape.line ? TONES[shape.tone] : 'none'"
            :stroke-width="shape.line"
            stroke-linecap="round"
            stroke-linejoin="round"
        />
    </svg>
</template>

<script setup lang="ts">
import { TONES, type Glyph } from "./glyph";

defineProps<{ shapes: readonly Glyph[] }>();
</script>

<template>
    <path
        v-for="(shape, index) in shapes"
        :key="index"
        :d="shape.d"
        :fill="shape.line ? 'none' : TONES[shape.tone]"
        :stroke="shape.line ? TONES[shape.tone] : 'none'"
        :stroke-width="shape.line"
        stroke-linecap="round"
        stroke-linejoin="round"
    />
</template>

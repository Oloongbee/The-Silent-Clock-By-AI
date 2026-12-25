<script setup lang="ts">
import type { RoomType } from "../../engine/run/types";
import GlyphShapes from "./GlyphShapes.vue";
import { ROOM_ART } from "./roomGlyphs";

defineProps<{ type: RoomType }>();
</script>

<template>
    <svg class="room-icon" viewBox="-2 -2 68 68" aria-hidden="true" focusable="false">
        <path class="frame" :d="ROOM_ART[type].frame" stroke-linejoin="round" />
        <GlyphShapes :shapes="ROOM_ART[type].shapes" />
    </svg>
</template>

<style scoped lang="scss">
.room-icon {
    display: block;
    overflow: visible;
}

.frame {
    fill: var(--room-fill, #17332f);
    stroke: var(--room-edge, #b8945a);
    stroke-width: 3.5;
}
</style>

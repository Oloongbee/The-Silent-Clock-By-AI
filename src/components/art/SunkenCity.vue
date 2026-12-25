<script setup lang="ts">
import type { Component } from "vue";
import BoilerBackdrop from "./scenes/BoilerBackdrop.vue";
import StreetBackdrop from "./scenes/StreetBackdrop.vue";
import TowerBackdrop from "./scenes/TowerBackdrop.vue";

/** regionId 缺省或未知时用沉街。 */
defineProps<{ regionId?: string }>();

const BACKDROPS: Record<string, Component> = {
    drownedStreet: StreetBackdrop,
    boilerHall: BoilerBackdrop,
    bellTower: TowerBackdrop,
};
</script>

<template>
    <div class="city" aria-hidden="true">
        <component :is="BACKDROPS[regionId ?? ''] ?? StreetBackdrop" />
        <span v-for="index in 9" :key="index" class="bubble" :style="{ '--nth': index }" />
    </div>
</template>

<style scoped lang="scss">
.city {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;

    > svg {
        width: 100%;
        height: 100%;
    }
}

.bubble {
    position: absolute;
    bottom: 0;
    left: calc(var(--nth) * 11% - 4%);
    width: calc(4px + var(--nth) * 0.8px);
    aspect-ratio: 1;
    border: 1px solid #9fd0bc;
    border-radius: 50%;
    opacity: 0;
    animation: rise 11s linear infinite;
    animation-delay: calc(var(--nth) * -2.7s);
}

@keyframes rise {
    from {
        transform: translate(0, 0);
        opacity: 0;
    }

    20% {
        opacity: 0.45;
    }

    to {
        transform: translate(18px, -90vh);
        opacity: 0;
    }
}

@media (prefers-reduced-motion: reduce) {
    .bubble {
        display: none;
    }
}
</style>

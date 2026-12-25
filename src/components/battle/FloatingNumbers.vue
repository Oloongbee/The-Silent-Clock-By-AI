<script setup lang="ts">
import type { Floater } from "../composables/useBattleFx";

defineProps<{ items: readonly Floater[] }>();
</script>

<template>
    <span class="floaters" aria-live="polite">
        <strong v-for="item in items" :key="item.id" :class="{ blocked: item.blocked }">{{
            item.text
        }}</strong>
    </span>
</template>

<style scoped lang="scss">
.floaters {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    pointer-events: none;
    z-index: 4;

    strong {
        grid-area: 1 / 1;
        font-family: var(--font-title);
        font-size: clamp(24px, 4.4vh, 46px);
        color: var(--danger);
        text-shadow:
            0 0 2px #000,
            0 2px 0 #000,
            0 0 10px #000;
        white-space: nowrap;
        animation: float 0.9s ease-out forwards;
    }

    .blocked {
        color: #a9e1ee;
        font-size: clamp(18px, 3vh, 30px);
    }
}

@media (prefers-reduced-motion: reduce) {
    /* 全局规则把动画压到瞬间结束，飘字会直接停在透明帧上。 */
    .floaters strong {
        animation-name: linger;
        animation-duration: 0.9s !important;
    }
}

@keyframes linger {
    from,
    to {
        opacity: 1;
    }
}

@keyframes float {
    from {
        transform: translateY(10px) scale(1.35);
        opacity: 0;
    }

    15% {
        opacity: 1;
    }

    70% {
        opacity: 1;
    }

    to {
        transform: translateY(-48px) scale(1);
        opacity: 0;
    }
}
</style>

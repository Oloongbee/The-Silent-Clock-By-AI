<script setup lang="ts">
/** depth 取 0 到 1，越接近爆压画面越暗、边框越向内收。 */
defineProps<{ depth: number; bursts: number }>();
</script>

<template>
    <div class="shade" aria-hidden="true">
        <span class="dark" :style="{ opacity: depth }" />
        <span class="rim" :style="{ opacity: depth, transform: `scale(${1.14 - depth * 0.14})` }" />
    </div>
    <div v-if="bursts > 0" :key="bursts" class="burst" aria-hidden="true">
        <span class="flash" />
        <span class="ring" />
    </div>
</template>

<style scoped lang="scss">
.shade,
.burst {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;

    span {
        position: absolute;
        inset: 0;
        transition:
            opacity 0.4s,
            transform 0.4s;
    }
}

.dark {
    background: radial-gradient(ellipse at 50% 45%, rgb(0 0 0 / 25%) 20%, rgb(0 0 0 / 92%) 85%);
}

.rim {
    border: 12px solid #5f4a2b;
    box-shadow:
        inset 0 0 0 3px #c39c5c,
        inset 0 0 90px 30px rgb(110 24 8 / 70%);
}

.burst {
    z-index: 30;

    .flash {
        background: radial-gradient(circle, #fff4d8 0%, #ff7a3c 35%, rgb(120 20 0 / 80%) 80%);
        animation: flash 0.6s ease-out forwards;
    }

    .ring {
        inset: auto;
        top: 50%;
        left: 50%;
        width: 40vmax;
        height: 40vmax;
        margin: -20vmax;
        border: 14px double #ffd9a0;
        border-radius: 50%;
        animation: ring 0.6s ease-out forwards;
    }
}

@keyframes flash {
    from {
        opacity: 0.85;
    }

    to {
        opacity: 0;
    }
}

@keyframes ring {
    from {
        transform: scale(0.1);
        opacity: 1;
    }

    to {
        transform: scale(3);
        opacity: 0;
    }
}
</style>

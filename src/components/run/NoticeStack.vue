<script setup lang="ts">
import { useRunStore } from "../../stores/run";
import NoticeLine from "./NoticeLine.vue";

const runs = useRunStore();
</script>

<template>
    <TransitionGroup tag="ul" name="notice" class="notices" role="status">
        <li v-for="notice in runs.notices" :key="notice.id"><NoticeLine :notice="notice" /></li>
    </TransitionGroup>
</template>

<style scoped lang="scss">
.notices {
    position: absolute;
    z-index: 30;
    grid-row: 2;
    top: 14px;
    right: 24px;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
    pointer-events: none;
}

.notice-enter-active,
.notice-leave-active {
    transition:
        transform 0.25s,
        opacity 0.25s;
}

.notice-enter-from {
    transform: translateX(16px);
    opacity: 0;
}

.notice-leave-to {
    opacity: 0;
}
</style>

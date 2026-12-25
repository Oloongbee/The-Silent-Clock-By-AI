<script setup lang="ts">
import type { StatusId } from "../../engine/types";

export type IconName =
    StatusId | "attack" | "guard" | "pressure" | "air" | "health" | "coin" | "deck";

defineProps<{ name: IconName }>();

const PATHS: Record<IconName, { d: string; color: string }> = {
    attack: { d: "M21 3 9 7l3 2-9 9 3 3 9-9 2 3Z M4 12l3 1-4 4Z", color: "#ff9273" },
    guard: {
        d: "M12 2 4 5v7c1 6 5 8 8 10 3-2 7-4 8-10V5Zm0 4v12c-3-2-5-4-5-7V8Z",
        color: "#8fd0e0",
    },
    pressure: {
        d: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 3a6 6 0 1 1 0 12 6 6 0 0 1 0-12Zm4 2-5 3.500 1.500 1.500Z",
        color: "#f6b965",
    },
    crack: { d: "M13 1 6 12l5 2-4 9 12-13-6-1 4-8Z", color: "#ff9273" },
    rust: {
        d: "M12 2c5 7 7 10 7 13a7 7 0 0 1-14 0c0-3 2-6 7-13Zm-3 12a2 2 0 1 0 .1 0Zm6 3a1.500 1.500 0 1 0 .1 0Z",
        color: "#dc8a52",
    },
    leak: {
        d: "M3 3h18v6H3Zm9 8c2 3 3 4 3 6a3 3 0 0 1-6 0c0-2 1-3 3-6ZM5 11l2 4a1.500 1.500 0 1 1-3 0Zm14 0 1 4a1.500 1.500 0 1 1-3 0Z",
        color: "#7dc0ad",
    },
    air: {
        d: "M9 8a6 6 0 1 0 .1 0Zm0 3a3 3 0 0 0-3 3h1.500a1.500 1.500 0 0 1 1.500-1.500ZM17 2a4 4 0 1 0 .1 0Z",
        color: "#bfeadb",
    },
    // 救生圈
    health: {
        d: "M12 2a10 10 0 1 0 .1 0ZM12 8a4 4 0 1 1-.1 0ZM11 2.500h2v5h-2ZM11 16.500h2v5h-2ZM2.500 11h5v2h-5ZM16.500 11h5v2h-5Z",
        color: "#ff8a70",
    },
    coin: {
        d: "M12 2a10 10 0 1 0 .1 0ZM12 6c3 0 3.500 3 3.500 5.500 0 2 .5 3 1.500 4.500H7c1-1.500 1.500-2.500 1.500-4.500C8.500 9 9 6 12 6Z",
        color: "#ffc25e",
    },
    deck: {
        d: "M4 6 14 2l1.500 3.500L7 9v11L4 19ZM9 8h11v14H9ZM11.500 11v2h6v-2Z",
        color: "#e8cf94",
    },
};
</script>

<template>
    <svg class="game-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path :d="PATHS[name].d" :fill="PATHS[name].color" fill-rule="evenodd" />
    </svg>
</template>

<style scoped>
.game-icon {
    width: 1.25em;
    height: 1.25em;
    flex: none;
    vertical-align: middle;
}
</style>

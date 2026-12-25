<script setup lang="ts">
import type { Component } from "vue";
import BellMonk from "./BellMonk.vue";
import LanternEel from "./LanternEel.vue";
import ShellWright from "./ShellWright.vue";

defineProps<{ enemyId: string }>();

const ART: Record<string, Component> = {
    lanternEel: LanternEel,
    shellwright: ShellWright,
    rustBellMonk: BellMonk,
};
</script>

<template>
    <component :is="ART[enemyId] ?? LanternEel" />
</template>

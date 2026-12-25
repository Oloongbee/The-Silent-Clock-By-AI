<script setup lang="ts">
import type { Component } from "vue";
import BellMoss from "./scenes/BellMoss.vue";
import DiversGrave from "./scenes/DiversGrave.vue";
import DriftingTrunk from "./scenes/DriftingTrunk.vue";
import FloodedVault from "./scenes/FloodedVault.vue";
import RustedWorkshop from "./scenes/RustedWorkshop.vue";
import SilentChapel from "./scenes/SilentChapel.vue";

defineProps<{ ruinId: string }>();

const ART: Record<string, Component> = {
    floodedVault: FloodedVault,
    bellMoss: BellMoss,
    driftingTrunk: DriftingTrunk,
    silentChapel: SilentChapel,
    rustedWorkshop: RustedWorkshop,
    diversGrave: DiversGrave,
};
</script>

<template>
    <component :is="ART[ruinId] ?? DriftingTrunk" />
</template>

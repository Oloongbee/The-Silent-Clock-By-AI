<script setup lang="ts">
import type { Component } from "vue";
import BellMonk from "./BellMonk.vue";
import AnchorWarden from "./enemies/AnchorWarden.vue";
import BoilerMother from "./enemies/BoilerMother.vue";
import DrownedChorister from "./enemies/DrownedChorister.vue";
import PumpTrooper from "./enemies/PumpTrooper.vue";
import SiltLeech from "./enemies/SiltLeech.vue";
import SluiceCrab from "./enemies/SluiceCrab.vue";
import SunkenBell from "./enemies/SunkenBell.vue";
import TideDispatcher from "./enemies/TideDispatcher.vue";
import WireUrchin from "./enemies/WireUrchin.vue";
import LanternEel from "./LanternEel.vue";
import ShellWright from "./ShellWright.vue";

defineProps<{ enemyId: string }>();

const ART: Record<string, Component> = {
    lanternEel: LanternEel,
    shellwright: ShellWright,
    rustBellMonk: BellMonk,
    siltLeech: SiltLeech,
    wireUrchin: WireUrchin,
    pumpTrooper: PumpTrooper,
    drownedChorister: DrownedChorister,
    anchorWarden: AnchorWarden,
    sluiceCrab: SluiceCrab,
    tideDispatcher: TideDispatcher,
    boilerMother: BoilerMother,
    sunkenBell: SunkenBell,
};
</script>

<template>
    <component :is="ART[enemyId] ?? LanternEel" />
</template>

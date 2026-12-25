<script setup lang="ts">
import { computed, ref } from "vue";
import { regionId } from "../stores/library";
import { useRunStore } from "../stores/run";
import SunkenCity from "./art/SunkenCity.vue";
import MapView from "./map/MapView.vue";
import AirPocketView from "./run/AirPocketView.vue";
import MerchantView from "./run/MerchantView.vue";
import NoticeStack from "./run/NoticeStack.vue";
import RegionIntro from "./run/RegionIntro.vue";
import RewardView from "./run/RewardView.vue";
import RuinView from "./run/RuinView.vue";
import StatusBar from "./run/StatusBar.vue";
import SummaryView from "./run/SummaryView.vue";

const runs = useRunStore();
const deckOpen = ref(false);
const stage = computed(() => runs.run?.stage);
const ended = computed(() => stage.value?.kind === "won" || stage.value?.kind === "lost");
const intro = computed(() => runs.introOpen && stage.value?.kind === "map");
</script>

<template>
    <main v-if="runs.run && stage" class="run">
        <SunkenCity :region-id="regionId(runs.run.regionIndex)" />
        <StatusBar v-if="!ended" v-model:deck-open="deckOpen" class="bar" show-health />
        <div class="stage" :class="{ full: ended }">
            <MapView v-if="stage.kind === 'map'" :blocked="deckOpen || intro" />
            <RewardView v-else-if="stage.kind === 'reward'" :stage="stage" />
            <MerchantView v-else-if="stage.kind === 'merchant'" :stage="stage" />
            <AirPocketView v-else-if="stage.kind === 'airPocket'" />
            <RuinView v-else-if="stage.kind === 'ruin'" :stage="stage" />
            <SummaryView v-else-if="ended" :run="runs.run" />
        </div>
        <RegionIntro
            v-if="intro"
            :region-index="runs.run.regionIndex"
            @enter="runs.dismissIntro()"
        />
        <!-- 遗迹界面自己列出结果，再弹一遍就重复了 -->
        <NoticeStack v-if="stage.kind !== 'ruin'" />
    </main>
</template>

<style scoped lang="scss">
.run {
    position: relative;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    height: 100dvh;
    overflow: hidden;
}

.bar,
.stage {
    position: relative;
    min-width: 0;
}

.bar {
    z-index: 5;
}

.stage {
    display: grid;
    min-height: 0;
    padding-block: 10px;

    &.full {
        grid-row: 1 / -1;
    }

    &:has(> .chart) {
        padding: 0;
    }
}
</style>

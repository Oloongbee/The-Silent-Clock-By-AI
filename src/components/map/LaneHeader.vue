<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { LANES } from "../../engine/run/types";
import { laneSummary } from "../../stores/library";
import { useGameText } from "../composables/useGameText";

const { t: translate } = useI18n();
const { limitText } = useGameText();
</script>

<template>
    <ul class="lanes">
        <li v-for="(lane, index) in LANES" :key="lane" :class="lane">
            <strong>
                <span class="drops" aria-hidden="true">{{ "≈".repeat(index + 1) }}</span>
                {{ translate(`map.lanes.${lane}`) }}
            </strong>
            <span>{{ translate("map.pressure", { pressure: laneSummary(lane).pressure }) }}</span>
            <span v-if="laneSummary(lane).limitDelta" class="cost">{{
                limitText(laneSummary(lane).limitDelta)
            }}</span>
            <span>{{ translate("map.coins", { factor: laneSummary(lane).coinFactor }) }}</span>
            <span class="choices">
                {{ translate("map.choices", { count: laneSummary(lane).choices }) }}
            </span>
            <span v-if="laneSummary(lane).guaranteesRare" class="rare">{{
                translate("map.rare")
            }}</span>
        </li>
    </ul>
</template>

<style scoped lang="scss">
.lanes {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    margin: 0;
    padding: 0;
    border-bottom: 2px solid var(--brass-lo);
    list-style: none;
}

li {
    display: flex;
    flex-wrap: wrap;
    align-content: flex-start;
    justify-content: center;
    align-items: baseline;
    gap: 0 12px;
    padding: 5px 8px;
    font-size: 13px;
    line-height: 1.45;
    text-align: center;

    &.shallow {
        background: #1c524d;
    }

    &.middle {
        background: #113639;
    }

    &.deep {
        background: #081a25;
    }
}

strong {
    flex-basis: 100%;
    font-family: var(--font-title);
    font-size: 16px;
    color: var(--brass-hi);
}

.drops {
    color: #9fd0bc;
}

.rare {
    color: #ffc25e;
}

.cost {
    color: var(--danger);
}

@media (max-width: 700px) {
    li {
        padding: 4px 2px;
        font-size: 12px;
    }

    strong {
        font-size: 14px;
    }

    .choices {
        display: none;
    }
}
</style>

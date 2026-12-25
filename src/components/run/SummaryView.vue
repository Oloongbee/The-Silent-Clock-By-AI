<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { RunState } from "../../engine/run/types";
import { useRunStore } from "../../stores/run";
import DiverArt from "../art/DiverArt.vue";
import SunkenBell from "../art/enemies/SunkenBell.vue";
import CardBrowser from "../card/CardBrowser.vue";
import { useGameText } from "../composables/useGameText";
import RelicRow from "./RelicRow.vue";
import RoomFrame from "./RoomFrame.vue";

const props = defineProps<{ run: RunState }>();
const runs = useRunStore();
const { t: translate } = useI18n();
const { regionName } = useGameText();

const outcome = computed(() => (props.run.stage.kind === "won" ? "won" : "lost"));
const facts = computed(() => [
    {
        key: "reached",
        value: translate("summary.reachedAt", {
            region: regionName(props.run.regionIndex),
            floor: runs.room?.floor ?? 0,
        }),
    },
    { key: "battles", value: props.run.stats.battlesWon },
    { key: "elites", value: props.run.stats.elitesWon },
    { key: "deepRooms", value: props.run.stats.deepRooms },
    { key: "seed", value: props.run.seed },
]);
</script>

<template>
    <RoomFrame
        class="summary"
        :class="outcome"
        :title="translate(`summary.${outcome}`)"
        :text="translate(`summary.${outcome}Text`)"
    >
        <template #picture>
            <SunkenBell v-if="outcome === 'won'" />
            <DiverArt v-else />
        </template>
        <dl>
            <div v-for="fact in facts" :key="fact.key">
                <dt>{{ translate(`summary.${fact.key}`) }}</dt>
                <dd>{{ fact.value }}</dd>
            </div>
        </dl>
        <div class="actions">
            <button
                type="button"
                class="brass-button primary"
                data-action="again"
                @click="runs.start()"
            >
                {{ translate("summary.again") }}
            </button>
            <button
                type="button"
                class="brass-button"
                data-action="title"
                @click="runs.leaveToTitle()"
            >
                {{ translate("summary.back") }}
            </button>
        </div>
        <section>
            <h2>{{ translate("summary.relics") }}</h2>
            <RelicRow :relics="run.relics" />
        </section>
        <section>
            <h2>{{ translate("summary.deck") }} · {{ run.deck.length }}</h2>
            <CardBrowser :cards="run.deck" sort-by-name />
        </section>
    </RoomFrame>
</template>

<style scoped lang="scss">
.summary {
    --card-w: 116px;

    :deep(.picture) {
        padding: 16px;
        background: radial-gradient(circle, #143638, #030d0f);
    }

    &.lost :deep(.picture svg) {
        filter: brightness(0.5) saturate(0.6);
        transform: rotate(24deg) translateY(8%);
    }

    &.won :deep(.picture svg) {
        filter: saturate(0.4) brightness(0.8);
        transform: rotate(-12deg);
    }
}

h2 {
    padding-bottom: 2px;
    border-bottom: 1px solid var(--brass-lo);
    font-size: 16px;
}

dl {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 8px 16px;
    margin: 0;
}

dt {
    color: var(--muted);
    font-size: 13px;
}

dd {
    margin: 0;
    font-size: 18px;
    font-weight: bold;
    user-select: text;
}

.actions {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
}

@media (max-width: 800px) {
    .summary {
        --card-w: 104px;
    }

    dd {
        font-size: 15px;
    }
}
</style>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { MapRoom } from "../../engine/run/types";
import { bossHealPercent, bossOf, laneSummary, regionCount } from "../../stores/library";
import { useRunStore } from "../../stores/run";
import EnemyArt from "../art/EnemyArt.vue";
import RoomIcon from "../art/RoomIcon.vue";
import { useGameText } from "../composables/useGameText";
import type { RoomState } from "./MapRoomButton.vue";

const props = defineProps<{ room: MapRoom; state: RoomState }>();
defineEmits<{ enter: [] }>();

const runs = useRunStore();
const { t: translate } = useI18n();
const { limitText } = useGameText();

const isBoss = computed(() => props.room.type === "boss");
const isFight = computed(() => ["battle", "elite", "boss"].includes(props.room.type));
const lane = computed(() => laneSummary(props.room.lane, isBoss.value));
const bossId = computed(() => bossOf(runs.run?.regionIndex ?? 0));
const isFinal = computed(() => isBoss.value && runs.run?.regionIndex === regionCount() - 1);
const reward = computed(() =>
    translate(`map.reward.${isFinal.value ? "finalBoss" : props.room.type}`, {
        choices: lane.value.choices,
        heal: runs.healPreview,
        healPercent: bossHealPercent(),
    })
);
</script>

<template>
    <aside class="brief plate" aria-live="polite">
        <div class="picture">
            <EnemyArt v-if="isBoss" :enemy-id="bossId" />
            <RoomIcon v-else :type="room.type" />
        </div>
        <div class="facts">
            <h2>
                {{ translate(`rooms.${room.type}`)
                }}<template v-if="isBoss"> · {{ translate(`enemies.${bossId}.name`) }}</template>
            </h2>
            <p class="where">
                <span v-if="!isBoss">{{ translate(`map.lanes.${room.lane}`) }}</span>
                <span>{{ translate(`map.${state}`) }}</span>
            </p>
            <ul v-if="isFight">
                <li class="pressure">
                    {{ translate("map.pressure", { pressure: lane.pressure }) }}
                </li>
                <li v-if="lane.limitDelta" class="pressure">{{ limitText(lane.limitDelta) }}</li>
                <li v-if="!isBoss">{{ translate("map.coins", { factor: lane.coinFactor }) }}</li>
                <li v-if="!isBoss && lane.guaranteesRare" class="rare">
                    {{ translate("map.rare") }}
                </li>
            </ul>
            <p>{{ reward }}</p>
        </div>
        <button
            v-if="state === 'reachable'"
            type="button"
            class="brass-button primary"
            @click="$emit('enter')"
        >
            {{ translate("map.enter") }}
        </button>
        <p class="keys">{{ translate("map.hint") }}</p>
    </aside>
</template>

<style scoped lang="scss">
.brief {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 18px 18px 14px;
    line-height: 1.6;
}

.picture {
    display: grid;
    grid-template-rows: minmax(0, 1fr);
    height: clamp(90px, 20vh, 190px);

    svg {
        width: 100%;
        height: 100%;
    }
}

.facts {
    flex: 1;
}

h2 {
    font-size: 22px;
    color: var(--brass-hi);
}

p {
    margin: 6px 0 0;
}

.where {
    display: flex;
    gap: 12px;
    color: var(--muted);
    font-size: 14px;
}

ul {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
}

li {
    padding: 1px 8px;
    border: 1px solid var(--brass-lo);
    background: #08181a;
    font-size: 14px;
}

.pressure {
    border-color: #ff9a5c;
    background: #4a1f0f;
}

.rare {
    color: #ffc25e;
}

.keys {
    color: var(--muted);
    font-size: 12px;
}

@media (hover: none) {
    .keys {
        display: none;
    }
}

@media (max-width: 800px) {
    .brief {
        display: grid;
        grid-template-columns: 58px minmax(0, 1fr) auto;
        align-items: center;
        gap: 4px 10px;
        min-height: 128px;
        padding: 10px 12px;
        font-size: 13px;
        line-height: 1.45;
    }

    .picture {
        height: 62px;
    }

    h2 {
        font-size: 17px;
    }

    p {
        margin-top: 3px;
    }

    ul {
        margin-top: 4px;
    }

    li,
    .where {
        font-size: 12px;
    }

    .keys {
        display: none;
    }
}
</style>

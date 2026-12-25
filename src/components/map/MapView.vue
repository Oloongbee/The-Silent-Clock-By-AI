<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import type { MapRoom } from "../../engine/run/types";
import { regionId } from "../../stores/library";
import { useRunStore } from "../../stores/run";
import LaneHeader from "./LaneHeader.vue";
import MapBackdrop from "./MapBackdrop.vue";
import { floorTop, mapHeight, ROW } from "./mapLayout";
import MapRoomButton, { type RoomState } from "./MapRoomButton.vue";
import MapRoute from "./MapRoute.vue";
import RoomBrief from "./RoomBrief.vue";

/** blocked 为真时有别的面板盖在上面，不响应快捷键。 */
const props = defineProps<{ blocked: boolean }>();

const runs = useRunStore();
const { t: translate } = useI18n();
const scroller = ref<HTMLElement | null>(null);
const selectedId = ref<string | null>(null);
const inspectedId = ref<string | null>(null);

const rooms = computed(() => runs.run?.rooms ?? []);
const path = computed(() => runs.run?.path ?? []);
const reachable = computed(() => runs.reachable.map((room) => room.id));
const shown = computed(
    () =>
        rooms.value.find((room) => room.id === inspectedId.value) ??
        rooms.value.find((room) => room.id === selectedId.value)
);

function stateOf(room: MapRoom): RoomState {
    if (room.id === runs.room?.id) return "here";
    if (path.value.includes(room.id)) return "visited";
    return reachable.value.includes(room.id) ? "reachable" : "unreachable";
}

function enter(roomId: string | null): void {
    if (roomId && reachable.value.includes(roomId)) runs.dispatch({ type: "enterRoom", roomId });
}

function inspect(roomId: string | null): void {
    inspectedId.value = roomId;
    if (roomId && reachable.value.includes(roomId)) selectedId.value = roomId;
}

/** 触屏没有悬停，第一下只选中并显示说明，再点一下才进入。 */
function press(roomId: string, direct: boolean): void {
    inspect(roomId);
    if (direct) enter(roomId);
}

function moveSelection(step: number): void {
    const count = reachable.value.length;
    if (!count) return;
    const index = reachable.value.indexOf(selectedId.value ?? "");
    const nextId = reachable.value[(index + step + count) % count] ?? null;
    inspect(nextId);
    scroller.value
        ?.querySelector<HTMLElement>(`[data-room="${nextId}"]`)
        ?.focus({ preventScroll: true });
}

function onKey(event: KeyboardEvent): void {
    if (props.blocked || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        moveSelection(event.key === "ArrowLeft" ? -1 : 1);
    } else if (event.key === "Enter" && !event.repeat) {
        const button = event.target instanceof Element ? event.target.closest("button") : null;
        // 焦点在别的按钮上时，回车应当触发那个按钮。
        if (button && !button.dataset.room) return;
        event.preventDefault();
        enter(button?.dataset.room ?? selectedId.value);
    }
}

/** 把“当前房间和下一层”放到可视区中间。 */
function scrollToHere(): void {
    const box = scroller.value;
    if (!box) return;
    const top = floorTop((runs.room?.floor ?? 0) + 1) - box.clientHeight / 2 + ROW * 0.2;
    box.scrollTo({ top: Math.max(0, top) });
}

watch(
    reachable,
    (ids) => {
        selectedId.value = ids[0] ?? null;
        inspectedId.value = null;
    },
    { immediate: true }
);
watch(() => [runs.run?.regionIndex, runs.room?.id], scrollToHere, { flush: "post" });

onMounted(() => {
    scrollToHere();
    window.addEventListener("keydown", onKey);
});
onBeforeUnmount(() => window.removeEventListener("keydown", onKey));
</script>

<template>
    <div v-if="runs.run" class="chart">
        <section class="frame" :aria-label="translate('map.title')">
            <LaneHeader />
            <div ref="scroller" class="scroller">
                <div class="building" :style="{ height: `${mapHeight(runs.floorCount)}px` }">
                    <MapBackdrop
                        :floors="runs.floorCount"
                        :region-id="regionId(runs.run.regionIndex)"
                    />
                    <MapRoute
                        :rooms="rooms"
                        :path="path"
                        :reachable="reachable"
                        :floors="runs.floorCount"
                    />
                    <MapRoomButton
                        v-for="room in rooms"
                        :key="room.id"
                        :room="room"
                        :state="stateOf(room)"
                        :selected="selectedId === room.id"
                        @inspect="inspect"
                        @press="press(room.id, $event)"
                    />
                </div>
            </div>
        </section>
        <RoomBrief v-if="shown" :room="shown" :state="stateOf(shown)" @enter="enter(shown.id)" />
    </div>
</template>

<style scoped lang="scss">
.chart {
    display: grid;
    grid-template-columns: minmax(0, 1fr) clamp(260px, 24vw, 340px);
    gap: 14px;
    width: min(1180px, 100%);
    height: 100%;
    min-height: 0;
    margin: 0 auto;
    padding: 10px 14px 14px;
}

.frame {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    min-height: 0;
    border: 3px solid var(--brass-lo);
    background: #06171a;
}

.scroller {
    min-height: 0;
    overflow: hidden auto;
    overscroll-behavior: contain;
    scrollbar-color: var(--brass) #06171a;
}

.building {
    position: relative;
}

@media (max-width: 800px) {
    .chart {
        grid-template-columns: minmax(0, 1fr);
        grid-template-rows: minmax(0, 1fr) auto;
        gap: 6px;
        padding: 6px;
    }
}
</style>

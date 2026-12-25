<script setup lang="ts">
import { computed, onBeforeUnmount } from "vue";
import { useI18n } from "vue-i18n";
import type { MapRoom } from "../../engine/run/types";
import { laneSummary } from "../../stores/library";
import { useRunStore } from "../../stores/run";
import DiverMark from "../art/DiverMark.vue";
import RoomIcon from "../art/RoomIcon.vue";
import { useGameText } from "../composables/useGameText";
import { spotOf } from "./mapLayout";

export type RoomState = "here" | "visited" | "reachable" | "unreachable";

const props = defineProps<{ room: MapRoom; state: RoomState; selected: boolean }>();
/** direct 为假表示触屏上第一次点到这个房间，只应选中，不应进入。 */
const emit = defineEmits<{ inspect: [id: string | null]; press: [direct: boolean] }>();

const LONG_PRESS = 380;
const runs = useRunStore();
const { t: translate } = useI18n();
const { limitText } = useGameText();
const spot = computed(() => spotOf(props.room));

const label = computed(() => {
    const { type, lane, floor } = props.room;
    const isBoss = type === "boss";
    const fights = isBoss || type === "battle" || type === "elite";
    const { pressure, limitDelta } = laneSummary(lane, isBoss);
    return [
        translate(`rooms.${type}`),
        isBoss ? "" : translate(`map.lanes.${lane}`),
        translate("run.floor", { floor, total: runs.floorCount }),
        fights ? translate("map.pressure", { pressure }) : "",
        fights ? limitText(limitDelta) : "",
        translate(`map.${props.state}`),
    ]
        .filter(Boolean)
        .join(", ");
});

let timer: ReturnType<typeof setTimeout> | undefined;
let direct = true;
let longPressed = false;

function down(event: PointerEvent): void {
    const touching = event.pointerType !== "mouse";
    // 随后的聚焦会把这个房间设为选中，所以要在按下时就记住原来的状态。
    direct = !touching || props.selected;
    longPressed = false;
    if (!touching) return;
    timer = setTimeout(() => {
        longPressed = true;
        emit("inspect", props.room.id);
    }, LONG_PRESS);
}

const release = (): void => clearTimeout(timer);

/** 长按松手后浏览器仍会发一次 click，那次只是看说明，不能当成进入。 */
function click(): void {
    if (longPressed) longPressed = false;
    else emit("press", direct);
}

onBeforeUnmount(release);
</script>

<template>
    <button
        type="button"
        class="room"
        :class="[room.type, room.lane, state, { selected }]"
        :style="{ left: `${spot.x}%`, top: `${spot.y}px` }"
        :data-room="room.id"
        :tabindex="state === 'reachable' ? 0 : -1"
        :aria-disabled="state !== 'reachable'"
        :aria-current="state === 'here' ? 'location' : undefined"
        :aria-label="label"
        @pointerdown="down"
        @pointerup="release"
        @pointercancel="release"
        @pointerenter="$event.pointerType === 'mouse' && emit('inspect', room.id)"
        @pointerleave="$event.pointerType === 'mouse' && emit('inspect', null)"
        @focus="emit('inspect', room.id)"
        @contextmenu.prevent
        @click="click"
    >
        <RoomIcon :type="room.type" />
        <span class="name" aria-hidden="true">{{ translate(`rooms.${room.type}`) }}</span>
        <DiverMark v-if="state === 'here'" class="diver" />
    </button>
</template>

<style scoped lang="scss">
.room {
    --room-fill: #1d4b47;
    --room-edge: #9a8a68;
    position: absolute;
    z-index: 2;
    width: 62px;
    padding: 0;
    border: 0;
    background: none;
    transform: translate(-50%, -34px);
    touch-action: manipulation;
    -webkit-touch-callout: none;
    user-select: none;

    &.middle {
        --room-fill: #143638;
    }

    &.deep {
        --room-fill: #0b1c28;
    }

    &.boss {
        --room-fill: #4a1d12;
        width: 112px;
        transform: translate(-50%, -52px);
    }
}

.name {
    display: block;
    width: max-content;
    margin: -2px 0 0 50%;
    padding: 0 6px;
    background: rgb(4 14 15 / 86%);
    font-size: 12px;
    line-height: 17px;
    transform: translateX(-50%);
}

.unreachable {
    cursor: help;

    .room-icon {
        filter: saturate(0.55) brightness(0.72);
    }

    .name {
        color: var(--muted);
    }
}

.visited,
.here {
    --room-edge: #d6bd8a;
    cursor: help;
}

.reachable {
    --room-edge: #ffd58a;

    .room-icon {
        filter: drop-shadow(0 0 7px #f6b965);
        animation: beckon 1.6s ease-in-out infinite alternate;
    }

    .name {
        background: #ffd58a;
        color: #1c1406;
        font-weight: bold;
    }

    &:hover,
    &.selected {
        z-index: 4;

        .room-icon {
            animation: none;
            transform: scale(1.16);
            filter: drop-shadow(0 0 12px #ffd58a);
        }
    }

    &.selected::before {
        content: "";
        position: absolute;
        inset: -9px -9px 10px;
        border: 3px dashed #fff1cc;
        border-radius: 8px;
    }
}

.diver {
    position: absolute;
    right: -22px;
    top: -14px;
    width: 40px;
}

@keyframes beckon {
    to {
        transform: scale(1.07);
    }
}
</style>

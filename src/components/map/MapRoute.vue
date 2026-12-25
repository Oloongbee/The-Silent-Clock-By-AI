<script setup lang="ts">
import { computed } from "vue";
import type { MapRoom } from "../../engine/run/types";
import { mapHeight, spotOf, type Spot } from "./mapLayout";

const props = defineProps<{
    rooms: readonly MapRoom[];
    path: readonly string[];
    reachable: readonly string[];
    floors: number;
}>();

interface Passage {
    key: string;
    from: Spot;
    to: Spot;
    open: boolean;
}

const byId = computed(() => new Map(props.rooms.map((room) => [room.id, room])));
/** 从水面垂直下到第一层。 */
const surfaceAbove = (spot: Spot): Spot => ({ x: spot.x, y: 0 });

const passages = computed<Passage[]>(() => {
    const here = props.path.at(-1);
    const entrances = props.rooms
        .filter((room) => room.floor === 1)
        .map((room) => {
            const to = spotOf(room);
            return { key: `top-${room.id}`, from: surfaceAbove(to), to, open: here === undefined };
        });
    const links = props.rooms.flatMap((room) =>
        room.next.flatMap((nextId) => {
            const target = byId.value.get(nextId);
            if (!target) return [];
            const open = room.id === here && props.reachable.includes(nextId);
            return [{ key: `${room.id}>${nextId}`, from: spotOf(room), to: spotOf(target), open }];
        })
    );
    return [...entrances, ...links];
});

/** 走过的路线：一根从水面一直牵到当前房间的绳子。 */
const rope = computed(() => {
    const spots = props.path.flatMap((roomId) => {
        const room = byId.value.get(roomId);
        return room ? [spotOf(room)] : [];
    });
    const first = spots[0];
    if (!first) return [];
    const points = [surfaceAbove(first), ...spots];
    return points.slice(1).map((to, index) => ({ key: index, from: points[index] ?? to, to }));
});

const lineOf = ({ from, to }: { from: Spot; to: Spot }) => ({
    x1: `${from.x}%`,
    y1: from.y,
    x2: `${to.x}%`,
    y2: to.y,
});
</script>

<template>
    <svg width="100%" :height="mapHeight(floors)" aria-hidden="true" focusable="false">
        <!-- 楼板上凿开的洞，里面搭着铁梯 -->
        <line v-for="item in passages" :key="item.key" v-bind="lineOf(item)" class="shaft" />
        <line
            v-for="item in passages"
            :key="item.key"
            v-bind="lineOf(item)"
            class="ladder"
            :class="{ open: item.open }"
        />
        <g class="rope">
            <line v-for="item in rope" :key="item.key" v-bind="lineOf(item)" class="edge" />
            <line v-for="item in rope" :key="item.key" v-bind="lineOf(item)" class="strand" />
            <line v-for="item in rope" :key="item.key" v-bind="lineOf(item)" class="twist" />
        </g>
    </svg>
</template>

<style scoped lang="scss">
svg {
    position: absolute;
    inset: 0;
    pointer-events: none;
}

.shaft {
    stroke: rgb(4 12 13 / 82%);
    stroke-width: 20;
}

.ladder {
    stroke: #7d7258;
    stroke-width: 11;
    stroke-dasharray: 2.5 10;

    &.open {
        stroke: #ffd58a;
        stroke-width: 14;
        stroke-dasharray: 4 8;
    }
}

.rope {
    stroke-linecap: round;

    .edge {
        stroke: #1a1208;
        stroke-width: 11;
    }

    .strand {
        stroke: #d6bd8a;
        stroke-width: 7;
    }

    .twist {
        stroke: #7a5c30;
        stroke-width: 7;
        stroke-dasharray: 2 7;
        stroke-linecap: butt;
    }
}
</style>

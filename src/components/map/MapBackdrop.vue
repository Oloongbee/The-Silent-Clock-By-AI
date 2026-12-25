<script setup lang="ts">
import { useId } from "vue";
import { LANES, type Lane } from "../../engine/run/types";
import { floorTop, LANE_CENTER, mapHeight, ROW, TOP } from "./mapLayout";

defineProps<{ floors: number; regionId: string }>();

const patternId = useId();

/** 越深的水道颜色越暗，水纹越密。 */
const TINTS: Record<string, Record<Lane, string>> = {
    drownedStreet: { shallow: "#1f5f59", middle: "#133f42", deep: "#0a2230" },
    boilerHall: { shallow: "#5b4430", middle: "#3b2a22", deep: "#231820" },
    bellTower: { shallow: "#35507a", middle: "#233359", deep: "#161c3a" },
};
const BRICK = "M0 0H28M0 14H28M8 0V14M20 14V28";
</script>

<template>
    <svg width="100%" :height="mapHeight(floors)" aria-hidden="true" focusable="false">
        <defs>
            <pattern
                :id="`${patternId}-shallow`"
                width="132"
                height="52"
                patternUnits="userSpaceOnUse"
            >
                <path d="M8 26q16-12 34 0t34 0" class="wave" stroke-width="2.5" />
            </pattern>
            <pattern
                :id="`${patternId}-middle`"
                width="80"
                height="34"
                patternUnits="userSpaceOnUse"
            >
                <path
                    d="M0 10q20-12 40 0t40 0M-20 27q20-12 40 0t40 0 40 0"
                    class="wave"
                    stroke-width="2.2"
                />
            </pattern>
            <pattern :id="`${patternId}-deep`" width="36" height="16" patternUnits="userSpaceOnUse">
                <path d="M0 5q9-7 18 0t18 0M0 13q9 7 18 0t18 0" class="wave" stroke-width="2" />
            </pattern>
            <pattern
                :id="`${patternId}-brick`"
                width="28"
                height="28"
                patternUnits="userSpaceOnUse"
            >
                <rect width="28" height="28" fill="#4a4437" />
                <path :d="BRICK" stroke="#23201a" stroke-width="3" />
            </pattern>
            <linearGradient :id="`${patternId}-gloom`" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stop-color="#000" stop-opacity="0" />
                <stop offset="1" stop-color="#000" stop-opacity="0.55" />
            </linearGradient>
        </defs>
        <g v-for="(lane, index) in LANES" :key="lane">
            <rect
                :x="`${index * 33.34}%`"
                width="33.4%"
                height="100%"
                :fill="(TINTS[regionId] ?? TINTS.drownedStreet)?.[lane]"
            />
            <rect
                :x="`${index * 33.34}%`"
                width="33.4%"
                height="100%"
                :fill="`url(#${patternId}-${lane})`"
            />
        </g>
        <rect width="100%" height="100%" :fill="`url(#${patternId}-gloom)`" />
        <!-- 每个隔间一座拱龛；嵌套 svg 才能让横坐标用百分比、图形用像素 -->
        <template v-for="floor in floors" :key="floor">
            <template v-for="lane in LANES" :key="lane">
                <svg
                    v-if="floor < floors"
                    :x="`${LANE_CENTER[lane]}%`"
                    :y="floorTop(floor)"
                    overflow="visible"
                >
                    <path
                        :d="`M-56 ${ROW}V50Q-56 14 0 14T56 50V${ROW}Z`"
                        fill="#000"
                        opacity="0.2"
                    />
                    <path
                        v-if="(floor + LANES.indexOf(lane)) % 3 === 0"
                        d="M-48 62h8v14h-8Zm88-6h8v14h-8Z"
                        fill="#f6b965"
                        opacity="0.5"
                    />
                </svg>
            </template>
        </template>
        <!-- 承重墙、楼板与外墙 -->
        <g fill="#2e2a22">
            <svg v-for="wall in ['33.34%', '66.67%']" :key="wall" :x="wall" overflow="visible">
                <rect x="-7" :y="TOP" width="14" :height="(floors - 1) * ROW" />
            </svg>
            <g v-for="floor in floors" :key="floor">
                <rect :y="floorTop(floor) - 7" width="100%" height="14" />
                <rect :y="floorTop(floor) - 7" width="100%" height="3" fill="#6b6250" />
            </g>
        </g>
        <rect :y="TOP - 7" width="16" height="100%" :fill="`url(#${patternId}-brick)`" />
        <svg x="100%" overflow="visible">
            <rect
                x="-16"
                :y="TOP - 7"
                width="16"
                height="100%"
                :fill="`url(#${patternId}-brick)`"
            />
        </svg>
    </svg>
</template>

<style scoped lang="scss">
svg {
    display: block;
}

.wave {
    fill: none;
    stroke: #cfeee2;
    stroke-linecap: round;
    opacity: 0.16;
}
</style>

<script setup lang="ts">
const COUNT = 17;
const CENTER = { x: 100, y: 122 };

const reach = (degrees: number, radius: number) => {
    const radians = (degrees * Math.PI) / 180;
    const left = CENTER.x + radius * Math.sin(radians);
    const top = CENTER.y - radius * Math.cos(radians);
    return `${left.toFixed(1)} ${top.toFixed(1)}`;
};

/** 长短交错的弯铁条：根部粗、尖端偏向一侧。 */
const spikes = Array.from({ length: COUNT }, (_, index) => {
    const degrees = -128 + (256 / (COUNT - 1)) * index;
    const length = index % 2 ? 74 : 94;
    return `M${reach(degrees - 6, 40)}L${reach(degrees + (index % 3) * 3 - 3, length)}L${reach(degrees + 6, 40)}Z`;
});
</script>

<template>
    <svg viewBox="0 0 200 220" aria-hidden="true" focusable="false">
        <ellipse cx="100" cy="206" rx="70" ry="8" fill="#020b0d" opacity="0.6" />
        <!-- 铁丝拧成的脚 -->
        <path
            d="M70 158 48 184l10 18m30-34-8 22 6 14m30-36 4 24-8 12m34-46 24 22-8 20"
            fill="none"
            stroke="#1a1613"
            stroke-width="10"
            stroke-linecap="round"
            stroke-linejoin="round"
        />
        <path
            d="M70 158 48 184l10 18m30-34-8 22 6 14m30-36 4 24-8 12m34-46 24 22-8 20"
            fill="none"
            stroke="#b0673a"
            stroke-width="5"
            stroke-linecap="round"
            stroke-linejoin="round"
        />
        <g fill="#8b978c" stroke="#141b19" stroke-width="2.5" stroke-linejoin="round">
            <path v-for="(spike, index) in spikes" :key="index" :d="spike" />
        </g>
        <circle cx="100" cy="122" r="50" fill="#33403f" stroke="#101716" stroke-width="4" />
        <path
            d="M62 100q14-22 40-22"
            fill="none"
            stroke="#7f938b"
            stroke-width="6"
            stroke-linecap="round"
        />
        <!-- 缠身电线 -->
        <g fill="none" stroke-linecap="round">
            <path
                d="M52 134q48 34 96-8M56 104q40-28 88 0M66 88q28 40 20 82M136 88q-30 34-26 82"
                stroke="#2a140a"
                stroke-width="9"
            />
            <path
                d="M52 134q48 34 96-8M56 104q40-28 88 0M66 88q28 40 20 82M136 88q-30 34-26 82"
                stroke="#c77b43"
                stroke-width="5"
            />
            <path d="M148 126q30 4 34 34-2 14-14 10" stroke="#c77b43" stroke-width="5" />
            <path d="M52 134q-26 6-30 30" stroke="#c77b43" stroke-width="5" />
        </g>
        <!-- 瓷绝缘子 -->
        <g fill="#efe6c8" stroke="#2c2419" stroke-width="3">
            <path d="M92 26h16l4 12-4 4 4 10H88l4-10-4-4Z" />
            <path d="M14 162h16l3 9-3 3 3 8H11l3-8-3-3Z" />
        </g>
        <!-- 灯泡眼 -->
        <circle cx="100" cy="124" r="26" fill="#f6b965" opacity="0.2" />
        <path d="M76 124q24-24 48 0-24 24-48 0Z" fill="#130c08" stroke="#c99c58" stroke-width="4" />
        <circle cx="100" cy="124" r="10" fill="#ffd58a" />
        <path
            d="M92 124q2-6 4 0t4 0 4 0 4 0"
            fill="none"
            stroke="#a4491c"
            stroke-width="2.5"
            stroke-linecap="round"
        />
    </svg>
</template>

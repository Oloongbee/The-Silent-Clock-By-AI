<script setup lang="ts">
const DIAL = { x: 130, y: 66 };
const marks = Array.from({ length: 12 }, (_, index) => {
    const radians = (index * Math.PI) / 6;
    const inner = index % 3 ? 29 : 25;
    const spot = (radius: number) =>
        `${(DIAL.x + radius * Math.sin(radians)).toFixed(1)} ${(DIAL.y - radius * Math.cos(radians)).toFixed(1)}`;
    return `M${spot(inner)}L${spot(34)}`;
}).join("");
</script>

<template>
    <svg viewBox="0 0 260 280" aria-hidden="true" focusable="false">
        <ellipse cx="132" cy="270" rx="88" ry="8" fill="#020b0d" opacity="0.6" />
        <!-- 潮水从衣摆下漫出来 -->
        <path
            d="M30 268q14-20 34-10 14-18 36-8 16-14 34 0 20-14 38 2 22-10 36 6 18-2 22 10Z"
            fill="#1d5a55"
            stroke="#9fd0bc"
            stroke-width="3"
        />
        <!-- 长外套 -->
        <path
            d="M96 122q34-18 70 0l34 134-28-8-14 14-26-12-24 12-18-14-26 8Z"
            fill="#26344a"
            stroke="#0a0f18"
            stroke-width="4"
            stroke-linejoin="round"
        />
        <path d="M130 124v132" stroke="#0a0f18" stroke-width="4" />
        <path
            d="M100 126 118 176l12-40 14 40 18-50"
            fill="#3c4f6d"
            stroke="#0a0f18"
            stroke-width="3"
            stroke-linejoin="round"
        />
        <g fill="#e3bd78" stroke="#3b2812" stroke-width="2">
            <circle cx="120" cy="190" r="4.500" />
            <circle cx="120" cy="208" r="4.500" />
            <circle cx="120" cy="226" r="4.500" />
            <circle cx="142" cy="190" r="4.500" />
            <circle cx="142" cy="208" r="4.500" />
            <circle cx="142" cy="226" r="4.500" />
        </g>
        <path d="M82 244q14 6 26 2m46 0q16 6 30 0" stroke="#e3bd78" stroke-width="4" fill="none" />
        <!-- 斜挎的信号绳与怀表 -->
        <path d="M98 128q50 24 66 70" fill="none" stroke="#c9b184" stroke-width="5" />
        <circle cx="166" cy="206" r="12" fill="#efe6c8" stroke="#8c6233" stroke-width="4" />
        <path
            d="M166 206v-7m0 7 5 3"
            stroke="#2a140a"
            stroke-width="2.500"
            stroke-linecap="round"
        />
        <!-- 潮汐钟脑袋 -->
        <path d="M116 104h28v22h-28Z" fill="#8c6233" stroke="#3b2812" stroke-width="3" />
        <circle cx="130" cy="66" r="45" fill="#a9783f" stroke="#3b2812" stroke-width="4" />
        <circle cx="130" cy="66" r="36" fill="#e9e0c2" stroke="#3b2812" stroke-width="3" />
        <path d="M95 74q9-8 18 0t18 0 18 0 17 0A36 36 0 0 1 95 74Z" fill="#3f8a80" />
        <path :d="marks" stroke="#2a140a" stroke-width="3" />
        <path d="M130 48a18 18 0 1 0 14 29 15 15 0 0 1-14-29Z" fill="#2a3b4c" />
        <path d="m130 66 4-30-8 0Zm0 0 22 14 3-6Z" fill="#9c2f1c" />
        <circle cx="130" cy="66" r="5" fill="#2a140a" />
        <path
            d="M98 44q10-16 26-20"
            fill="none"
            stroke="#f6dca4"
            stroke-width="5"
            stroke-linecap="round"
        />
        <!-- 大檐帽 -->
        <path
            d="M88 32q42-20 84 0l-4-22q-38-16-76 0Z"
            fill="#1c2738"
            stroke="#0a0f18"
            stroke-width="4"
            stroke-linejoin="round"
        />
        <path
            d="M80 34q50-20 100 0-50 10-100 0Z"
            fill="#0f1623"
            stroke="#0a0f18"
            stroke-width="3"
        />
        <path d="M123 12h14l3 8-10 7-10-7Z" fill="#ffd58a" />
        <!-- 左臂举信号臂板 -->
        <path
            d="M100 130Q62 134 48 96"
            fill="none"
            stroke="#0a0f18"
            stroke-width="24"
            stroke-linecap="round"
        />
        <path
            d="M100 130Q62 134 48 96"
            fill="none"
            stroke="#26344a"
            stroke-width="16"
            stroke-linecap="round"
        />
        <path d="M52 114 36 30" stroke="#3b2812" stroke-width="8" stroke-linecap="round" />
        <path
            d="m34 24 48-14 6 22-48 14Z"
            fill="#c4492c"
            stroke="#2a0f08"
            stroke-width="4"
            stroke-linejoin="round"
        />
        <path d="m68 14 6 22" stroke="#efe6c8" stroke-width="7" />
        <circle cx="33" cy="44" r="10" fill="#7dc0ad" stroke="#2a140a" stroke-width="4" />
        <circle cx="48" cy="96" r="9" fill="#cfd6c4" stroke="#141a18" stroke-width="3" />
        <!-- 右臂扳道杆 -->
        <path
            d="M164 130q38 8 40 46"
            fill="none"
            stroke="#0a0f18"
            stroke-width="24"
            stroke-linecap="round"
        />
        <path
            d="M164 130q38 8 40 46"
            fill="none"
            stroke="#26344a"
            stroke-width="16"
            stroke-linecap="round"
        />
        <path d="M212 264 200 150" stroke="#141a18" stroke-width="13" stroke-linecap="round" />
        <path d="M212 264 200 150" stroke="#98a296" stroke-width="7" stroke-linecap="round" />
        <circle cx="199" cy="146" r="10" fill="#c4492c" stroke="#2a0f08" stroke-width="4" />
        <path d="M190 250h48l6 18h-58Z" fill="#54625a" stroke="#121a17" stroke-width="4" />
        <circle cx="205" cy="182" r="9" fill="#cfd6c4" stroke="#141a18" stroke-width="3" />
    </svg>
</template>

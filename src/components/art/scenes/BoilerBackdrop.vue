<script setup lang="ts">
/** 三台并排的大锅炉，间距相同，只有炉火明暗不同。 */
const BOILERS = [
    { left: 60, fire: 0.75 },
    { left: 610, fire: 0.35 },
    { left: 1160, fire: 0.6 },
];
</script>

<template>
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" focusable="false">
        <rect width="1600" height="900" fill="#2a2119" />
        <rect y="300" width="1600" height="600" fill="#1f1914" />
        <!-- 高窗与桁架 -->
        <g fill="#6f7a58" opacity="0.22">
            <path
                d="M130 60h90v120h-90Zm120 0h90v120h-90Zm430 0h90v120h-90Zm120 0h90v120h-90Zm430 0h90v120h-90Zm120 0h90v120h-90Z"
            />
        </g>
        <path
            d="M0 220h1600M0 270h1600M0 220l100 50 100-50 100 50 100-50 100 50 100-50 100 50 100-50 100 50 100-50 100 50 100-50 100 50 100-50 100 50 100-50"
            fill="none"
            stroke="#15100c"
            stroke-width="12"
        />
        <!-- 锅炉 -->
        <g v-for="boiler in BOILERS" :key="boiler.left" :transform="`translate(${boiler.left} 0)`">
            <path d="M150 340V0h80v340Z" fill="#17120e" />
            <path
                d="M0 780V500q0-180 190-180t190 180v280Z"
                fill="#2f231b"
                stroke="#120d09"
                stroke-width="10"
            />
            <path
                d="M40 520q10-130 110-160"
                fill="none"
                stroke="#4a3627"
                stroke-width="16"
                stroke-linecap="round"
            />
            <path d="M0 520h380M0 700h380" stroke="#120d09" stroke-width="14" />
            <path
                d="M14 520h360M14 700h360"
                stroke="#5f4a2b"
                stroke-width="6"
                stroke-dasharray="4 24"
                stroke-linecap="round"
            />
            <circle cx="190" cy="620" r="150" fill="#e8632a" :opacity="boiler.fire * 0.16" />
            <path
                d="M110 676v-50q0-56 80-56t80 56v50Z"
                fill="#0d0705"
                stroke="#5f4a2b"
                stroke-width="10"
            />
            <path
                d="M122 670q4-40 30-56 2 22 16 26 0-40 26-58 2 34 22 44 6-18 18-24 2 40 14 68Z"
                fill="#c9501f"
                :opacity="boiler.fire"
            />
            <circle cx="190" cy="430" r="42" fill="#17120e" stroke="#6b5330" stroke-width="9" />
            <path d="m190 430 18-24" stroke="#a9783f" stroke-width="7" stroke-linecap="round" />
        </g>
        <!-- 管线与阀轮 -->
        <path
            d="M0 330h60q60 0 60 60v60M560 0v250q0 60-60 60h-60M1100 0v330M1600 380h-50q-60 0-60-60V200"
            fill="none"
            stroke="#120d09"
            stroke-width="44"
        />
        <path
            d="M0 330h60q60 0 60 60v60M560 0v250q0 60-60 60h-60M1100 0v330M1600 380h-50q-60 0-60-60V200"
            fill="none"
            stroke="#4b3524"
            stroke-width="28"
        />
        <path d="M534 120h52m488-20h52m-52 160h52M1464 250h52" stroke="#7a5a34" stroke-width="16" />
        <circle cx="560" cy="190" r="34" fill="none" stroke="#7a3520" stroke-width="11" />
        <path d="M560 156v68m-34-34h68" stroke="#7a3520" stroke-width="7" />
        <!-- 积水的地面与煤堆 -->
        <path d="M0 760h1600v140H0Z" fill="#120f0d" />
        <path
            d="M0 790q100-16 200 0t200 0 200 0 200 0 200 0 200 0 200 0 200 0"
            fill="none"
            stroke="#3a4a40"
            stroke-width="6"
        />
        <path d="M430 800l60-60 40 20 50-40 60 80Zm560 0 50-50 50 10 60 40Z" fill="#0a0807" />
        <path
            d="M150 830h200m360 20h180m320-18h170"
            stroke="#c9501f"
            stroke-width="7"
            stroke-linecap="round"
            opacity="0.3"
        />
    </svg>
</template>

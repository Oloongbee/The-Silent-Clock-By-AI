<template>
    <svg viewBox="0 0 200 220" aria-hidden="true" focusable="false">
        <ellipse cx="104" cy="208" rx="80" ry="8" fill="#020b0d" opacity="0.6" />
        <!-- 身体：同一条曲线叠几层描边，虚线那层是体节 -->
        <g fill="none" stroke-linecap="round">
            <path
                d="M74 100C122 66 170 108 146 146S108 164 124 184"
                stroke="#1c1015"
                stroke-width="54"
            />
            <path
                d="M74 100C122 66 170 108 146 146S108 164 124 184"
                stroke="#744a50"
                stroke-width="45"
            />
            <path d="M74 88C118 56 162 100 142 138" stroke="#a37072" stroke-width="9" />
            <path
                d="M74 100C122 66 170 108 146 146S108 164 124 184"
                stroke="#4a2a33"
                stroke-width="45"
                stroke-linecap="butt"
                stroke-dasharray="3 12"
            />
        </g>
        <!-- 吸盘口 -->
        <circle cx="62" cy="106" r="33" fill="#8f5c5d" stroke="#1c1015" stroke-width="4" />
        <circle cx="59" cy="107" r="23" fill="#2a0d12" stroke="#d29a8a" stroke-width="4" />
        <path
            d="m59 86 5 10H54Zm18 9-3 11-7-7Zm4 18-11 2 3-9Zm-14 14-6-9 10-1Zm-16 0-3-11 9 3Zm-13-13 10-4-1 10Zm3-17 9 6-8 6Z"
            fill="#efe6c8"
        />
        <circle cx="59" cy="108" r="7" fill="#d8602f" />
        <circle cx="57" cy="106" r="3" fill="#ffd58a" />
        <!-- 背上的藤壶 -->
        <g fill="#c2ad84" stroke="#2c2419" stroke-width="2.5">
            <path d="m134 78 6-14h12l8 16Zm26 28 14-6 8 10-12 12Z" />
        </g>
        <path d="M142 66h8m24 38 4 5" stroke="#2c2419" stroke-width="4" />
        <!-- 淤泥 -->
        <path
            d="M22 210q6-22 34-20 12-14 40-8 12-10 34-2 30-8 40 12 18 2 20 18Z"
            fill="#474632"
            stroke="#161a10"
            stroke-width="4"
        />
        <path
            d="M44 200q12-6 24 0m22-8q14-6 28 2m22 0q12-4 20 4"
            fill="none"
            stroke="#7a7752"
            stroke-width="4"
            stroke-linecap="round"
        />
        <path
            d="M52 140q-2 12 0 18m14-16q2 10 0 26"
            fill="none"
            stroke="#7a7752"
            stroke-width="5"
            stroke-linecap="round"
        />
    </svg>
</template>

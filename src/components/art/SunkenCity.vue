<template>
    <div class="city" aria-hidden="true">
        <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" focusable="false">
            <rect width="1600" height="900" fill="#0f3433" />
            <rect y="240" width="1600" height="660" fill="#0c2a2b" />
            <rect y="480" width="1600" height="420" fill="#092123" />
            <g fill="#8fc7ad" opacity="0.07">
                <path d="M260 0h90L560 700H300Z" />
                <path d="M760 0h50l60 640H690Z" />
                <path d="M1180 0h120l-120 720H900Z" />
            </g>
            <!-- 远景：尖塔与穹顶 -->
            <path
                fill="#0e302f"
                d="M0 640V430l50-10V300l30-70 30 70v160h70V370q60-90 120 0v130h70V250l40-90 40 90v260h110V420h90v-80h60v180h130V380q90-130 180 0v150h80V280l35-100 35 100v220h120V400h70v-60h80v190h110V260l30-80 30 80v300h90V640Z"
            />
            <!-- 中景：拱桥与沉钟塔 -->
            <path
                fill="#092324"
                d="M0 760V520h60v-40h90v40h40v60q70-110 140 0v-60h60v240Zm1080 0V500h50V330l90-120 90 120v170h50v60q60-100 130 0v-70h110v250Z"
            />
            <g transform="translate(1220 360)">
                <path d="M-38 60q4-12 6-40Q-28-22 0-24q28 2 32 44 2 28 8 40Z" fill="#2a4a3c" />
                <path d="M-48 60h96v12h-96Z" fill="#40553f" />
                <path d="m6-20-8 30 10 14-8 34" fill="none" stroke="#092324" stroke-width="4" />
            </g>
            <g fill="#f6b965" opacity="0.55">
                <path
                    d="M108 390h12v22h-12ZM342 330h10v20h-10ZM1010 320h10v24h-10ZM1500 340h10v20h-10ZM250 610h14v26h-14Z"
                />
            </g>
            <!-- 前景：瓦砾与海草 -->
            <path
                fill="#051517"
                d="M0 900V720l90-30 40 40 80-10 50 60 120 20 130-10 100 40 200 10 190-30 110 10 90-50 100 10 60-60 100 20 140-50v220Z"
            />
            <g fill="none" stroke="#14443a" stroke-width="10" stroke-linecap="round">
                <path d="M60 760q-30-60 6-110t-4-90" />
                <path d="M120 770q30-50 4-90t12-60" />
                <path d="M1480 770q-24-70 10-120t-6-100" />
                <path d="M1540 750q28-40 6-90" />
            </g>
        </svg>
        <span v-for="index in 9" :key="index" class="bubble" :style="{ '--nth': index }" />
    </div>
</template>

<style scoped lang="scss">
.city {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;

    svg {
        width: 100%;
        height: 100%;
    }
}

.bubble {
    position: absolute;
    bottom: 0;
    left: calc(var(--nth) * 11% - 4%);
    width: calc(4px + var(--nth) * 0.8px);
    aspect-ratio: 1;
    border: 1px solid #9fd0bc;
    border-radius: 50%;
    opacity: 0;
    animation: rise 11s linear infinite;
    animation-delay: calc(var(--nth) * -2.7s);
}

@keyframes rise {
    from {
        transform: translate(0, 0);
        opacity: 0;
    }

    20% {
        opacity: 0.45;
    }

    to {
        transform: translate(18px, -90vh);
        opacity: 0;
    }
}

@media (prefers-reduced-motion: reduce) {
    .bubble {
        display: none;
    }
}
</style>

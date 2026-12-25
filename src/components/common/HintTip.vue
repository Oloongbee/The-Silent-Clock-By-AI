<script setup lang="ts">
import { onBeforeUnmount, ref, useId } from "vue";

defineProps<{ title: string; text: string }>();

const LONG_PRESS = 380;
const WIDTH = 240;

const tipId = useId();
const anchor = ref<HTMLElement | null>(null);
const position = ref<{ left: number; top: number; above: boolean } | null>(null);
let timer: ReturnType<typeof setTimeout> | undefined;

function show(): void {
    const box = anchor.value?.getBoundingClientRect();
    if (!box) return;
    const width = Math.min(WIDTH, window.innerWidth - 16);
    const left = Math.min(
        Math.max(8, box.left + box.width / 2 - width / 2),
        window.innerWidth - width - 8
    );
    const above = box.top > window.innerHeight / 2;
    position.value = { left, top: above ? box.top - 8 : box.bottom + 8, above };
}

function hide(): void {
    clearTimeout(timer);
    position.value = null;
}

function press(event: PointerEvent): void {
    if (event.pointerType !== "mouse") timer = setTimeout(show, LONG_PRESS);
}

onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
    <span
        ref="anchor"
        class="hint"
        tabindex="0"
        :aria-describedby="position ? tipId : undefined"
        @pointerenter="$event.pointerType === 'mouse' && show()"
        @pointerleave="hide"
        @pointerdown="press"
        @pointerup="hide"
        @pointercancel="hide"
        @focus="show"
        @blur="hide"
        @contextmenu.prevent
    >
        <slot />
        <Teleport to="body">
            <span
                v-if="position"
                :id="tipId"
                role="tooltip"
                class="tip plate"
                :class="{ above: position.above }"
                :style="{ left: `${position.left}px`, top: `${position.top}px` }"
            >
                <strong>{{ title }}</strong>
                {{ text }}
            </span>
        </Teleport>
    </span>
</template>

<style scoped lang="scss">
.hint {
    display: inline-flex;
    cursor: help;
    user-select: none;
    -webkit-touch-callout: none;
}

.tip {
    position: fixed;
    z-index: 90;
    width: min(240px, calc(100vw - 16px));
    padding: 10px 14px;
    font-size: 13px;
    line-height: 1.6;
    pointer-events: none;

    &.above {
        transform: translateY(-100%);
    }

    strong {
        display: block;
        color: var(--brass-hi);
        font-family: var(--font-title);
    }
}
</style>

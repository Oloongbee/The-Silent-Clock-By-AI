<script setup lang="ts">
import { onMounted, ref } from "vue";

defineProps<{ title: string; text?: string }>();

const heading = ref<HTMLElement | null>(null);
/** 换房间后焦点原来的位置已经不在了，移到新标题上，读屏和键盘都能接着用。 */
onMounted(() => heading.value?.focus({ preventScroll: true }));
</script>

<template>
    <article class="room plate" :class="{ pictured: $slots.picture }">
        <div v-if="$slots.picture" class="picture"><slot name="picture" /></div>
        <div class="content">
            <h1 ref="heading" tabindex="-1">{{ title }}</h1>
            <p v-if="text" class="text">{{ text }}</p>
            <slot />
        </div>
    </article>
</template>

<style scoped lang="scss">
.room {
    display: grid;
    grid-template-rows: minmax(0, 1fr);
    width: min(1180px, calc(100% - 28px));
    max-height: 100%;
    min-height: 0;
    margin: auto;

    &.pictured {
        grid-template-columns: minmax(0, 4fr) minmax(0, 7fr);
    }
}

.picture {
    min-height: 0;
    margin: 12px 0 12px 12px;
    border: 3px solid var(--brass-lo);
    overflow: hidden;

    :deep(svg) {
        display: block;
        width: 100%;
        height: 100%;
    }
}

.content {
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
    min-height: 0;
    padding: 20px 24px;
    overflow-y: auto;
}

h1 {
    font-size: clamp(24px, 4vh, 34px);
    color: var(--brass-hi);
    outline: none;
}

.text {
    margin: 0;
    line-height: 1.8;
}

@media (max-width: 800px) {
    .room {
        width: calc(100% - 12px);

        &.pictured {
            grid-template-columns: minmax(0, 1fr);
            grid-template-rows: clamp(110px, 20vh, 170px) minmax(0, 1fr);
        }
    }

    .picture {
        margin: 6px 6px 0;
    }

    .content {
        gap: 10px;
        padding: 12px;
    }

    .text {
        line-height: 1.6;
    }
}
</style>

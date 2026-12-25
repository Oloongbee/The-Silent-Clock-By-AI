<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { bossOf, regionCount, regionId } from "../../stores/library";
import SunkenCity from "../art/SunkenCity.vue";

defineProps<{ regionIndex: number }>();
defineEmits<{ enter: [] }>();

const { t: translate } = useI18n();
const button = ref<HTMLButtonElement | null>(null);
onMounted(() => button.value?.focus());
</script>

<template>
    <section class="intro" role="dialog" aria-modal="true" aria-labelledby="region-name">
        <SunkenCity :region-id="regionId(regionIndex)" />
        <div class="words">
            <p class="order">
                {{ translate("region.order", { index: regionIndex + 1, total: regionCount() }) }}
            </p>
            <h1 id="region-name">{{ translate(`regions.${regionId(regionIndex)}.name`) }}</h1>
            <p class="text">{{ translate(`regions.${regionId(regionIndex)}.text`) }}</p>
            <p>
                {{
                    translate("region.boss", {
                        name: translate(`enemies.${bossOf(regionIndex)}.name`),
                    })
                }}
            </p>
            <button
                ref="button"
                type="button"
                class="brass-button primary"
                data-action="begin"
                @click="$emit('enter')"
            >
                {{ translate("region.enter") }}
            </button>
        </div>
    </section>
</template>

<style scoped lang="scss">
.intro {
    position: absolute;
    inset: 0;
    z-index: 20;
    display: grid;
    place-items: center;
    overflow: hidden;
    background: var(--deep);
}

.words {
    position: relative;
    width: min(620px, 90vw);
    padding: 30px 28px;
    border-block: 3px double var(--brass);
    background: rgb(3 14 16 / 86%);
    text-align: center;
    line-height: 1.8;
    animation: sink 0.7s ease-out;
}

h1 {
    font-size: clamp(36px, min(9vh, 10vw), 72px);
    line-height: 1.25;
    color: var(--brass-hi);
}

p {
    margin: 6px 0;
}

.order {
    color: var(--muted);
}

button {
    margin-top: 14px;
    font-size: 20px;
}

@keyframes sink {
    from {
        transform: translateY(-60px);
        opacity: 0;
    }
}
</style>

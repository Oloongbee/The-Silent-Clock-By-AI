<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import type { CardInstance } from "../../engine/types";
import CardFace from "../card/CardFace.vue";

const props = defineProps<{
    title: string;
    cards: readonly CardInstance[];
    sortByName?: boolean;
}>();
const emit = defineEmits<{ close: [] }>();

const { t: translate, locale } = useI18n();
const dialog = ref<HTMLDialogElement | null>(null);

const listed = computed(() => {
    if (!props.sortByName) return props.cards;
    return [...props.cards].sort((left, right) =>
        translate(`cards.${left.defId}.name`).localeCompare(
            translate(`cards.${right.defId}.name`),
            locale.value
        )
    );
});

onMounted(() => dialog.value?.showModal?.());
onBeforeUnmount(() => dialog.value?.close?.());
</script>

<template>
    <dialog ref="dialog" class="plate" @cancel.prevent="emit('close')" @click.self="emit('close')">
        <div class="panel">
            <header>
                <h2>{{ title }} · {{ cards.length }}</h2>
                <button type="button" class="brass-button" @click="emit('close')">
                    {{ translate("pile.close") }}
                </button>
            </header>
            <p v-if="sortByName">{{ translate("pile.sorted") }}</p>
            <p v-if="!cards.length">{{ translate("pile.empty") }}</p>
            <ul>
                <li v-for="card in listed" :key="card.uid"><CardFace :card-id="card.defId" /></li>
            </ul>
        </div>
    </dialog>
</template>

<style scoped lang="scss">
dialog {
    --card-w: 128px;
    width: min(920px, 94vw);
    max-height: 86dvh;
    padding: 0;
    color: var(--paper);

    &::backdrop {
        background: rgb(2 10 11 / 80%);
    }
}

.panel {
    padding: 14px 18px;
}

header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
}

p {
    color: var(--muted);
    font-size: 13px;
}

ul {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 10px;
    margin: 10px 0 0;
    padding: 0;
    list-style: none;
}

@media (max-width: 500px) {
    dialog {
        --card-w: 104px;
    }

    .panel {
        padding: 10px;
    }
}
</style>

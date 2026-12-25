<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";

defineProps<{ title: string; narrow?: boolean }>();
const emit = defineEmits<{ close: [] }>();

const { t: translate } = useI18n();
const dialog = ref<HTMLDialogElement | null>(null);

onMounted(() => dialog.value?.showModal?.());
onBeforeUnmount(() => dialog.value?.close?.());
</script>

<template>
    <dialog
        ref="dialog"
        class="plate"
        :class="{ narrow }"
        :aria-label="title"
        @cancel.prevent="emit('close')"
        @click.self="emit('close')"
    >
        <div class="panel">
            <header>
                <h2>{{ title }}</h2>
                <button type="button" class="brass-button" @click="emit('close')">
                    {{ translate("pile.close") }}
                </button>
            </header>
            <slot />
        </div>
    </dialog>
</template>

<style scoped lang="scss">
dialog {
    --card-w: 128px;
    width: min(960px, 94vw);
    max-width: none;
    max-height: 88dvh;
    padding: 0;
    color: var(--paper);

    &.narrow {
        width: min(440px, 94vw);
    }

    &::backdrop {
        background: rgb(2 10 11 / 80%);
    }
}

.panel {
    padding: 14px 18px 18px;
}

header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;

    h2 {
        color: var(--brass-hi);
        font-size: 21px;
    }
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

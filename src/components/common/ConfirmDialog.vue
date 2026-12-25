<script setup lang="ts">
import ModalPanel from "./ModalPanel.vue";

defineProps<{ title: string; text: string; yes: string; no: string }>();
const emit = defineEmits<{ yes: []; no: [] }>();
</script>

<template>
    <ModalPanel :title="title" narrow @close="emit('no')">
        <p>{{ text }}</p>
        <div>
            <button type="button" class="brass-button" data-action="no" @click="emit('no')">
                {{ no }}
            </button>
            <button
                type="button"
                class="brass-button primary"
                data-action="yes"
                @click="emit('yes')"
            >
                {{ yes }}
            </button>
        </div>
    </ModalPanel>
</template>

<style scoped lang="scss">
p {
    line-height: 1.7;
}

div {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 12px;
}
</style>

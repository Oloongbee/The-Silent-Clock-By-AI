<script setup lang="ts">
defineProps<{ label: string; detail: string; reason?: string | null; disabled?: boolean }>();
defineEmits<{ choose: [] }>();
</script>

<template>
    <button type="button" class="choice" :disabled="disabled" @click="$emit('choose')">
        <strong>{{ label }}</strong>
        <span>{{ detail }}</span>
        <em v-if="reason">{{ reason }}</em>
    </button>
</template>

<style scoped lang="scss">
.choice {
    display: block;
    width: 100%;
    min-height: 56px;
    padding: 10px 16px;
    border: 2px solid var(--brass);
    border-left-width: 8px;
    background: #0d2628;
    text-align: left;
    line-height: 1.55;

    &:hover:not(:disabled) {
        border-color: var(--brass-hi);
        background: #143638;
    }

    &:disabled {
        border-color: var(--brass-lo);
        color: var(--muted);
    }
}

strong {
    display: block;
    font-family: var(--font-title);
    font-size: 18px;
    color: var(--brass-hi);
}

.choice:disabled strong {
    color: var(--muted);
}

em {
    display: block;
    color: var(--danger);
    font-style: normal;
}
</style>

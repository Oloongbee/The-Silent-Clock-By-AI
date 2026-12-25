<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { useRunStore } from "../../stores/run";
import GameIcon from "../art/GameIcon.vue";

const props = defineProps<{
    name: string;
    price: number;
    /** 与铜币无关的原因，如已售出；优先于铜币不够显示。 */
    blocked?: string | null;
}>();
defineEmits<{ buy: [] }>();

const runs = useRunStore();
const { t: translate } = useI18n();

const missing = computed(() => props.price - (runs.run?.coins ?? 0));
const reason = computed(() => {
    if (props.blocked) return props.blocked;
    return missing.value > 0 ? translate("merchant.short", { amount: missing.value }) : "";
});
</script>

<template>
    <span class="tag">
        <button
            type="button"
            class="brass-button"
            :disabled="reason !== ''"
            :aria-label="translate('merchant.buy', { name, price })"
            @click="$emit('buy')"
        >
            <GameIcon name="coin" />{{ price }}
        </button>
        <span class="reason">{{ reason }}</span>
    </span>
</template>

<style scoped lang="scss">
.tag {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
}

button {
    display: flex;
    align-items: center;
    gap: 5px;
    min-width: 84px;
    justify-content: center;
    font-variant-numeric: tabular-nums;
}

.reason {
    min-height: 1.4em;
    color: var(--danger);
    font-size: 12px;
    line-height: 1.4;
}
</style>

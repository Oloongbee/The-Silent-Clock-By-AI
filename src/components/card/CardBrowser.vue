<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { DeckPickPurpose } from "../../engine/run/types";
import type { CardInstance } from "../../engine/types";
import { pickBlocker } from "../../stores/library";
import { useGameText } from "../composables/useGameText";
import CardFace from "./CardFace.vue";

const props = defineProps<{
    cards: readonly CardInstance[];
    sortByName?: boolean;
    /** 有值时每张牌都可以点选。 */
    purpose?: DeckPickPurpose;
}>();
const emit = defineEmits<{ pick: [uid: string] }>();

const { t: translate, locale } = useI18n();
const { cardName } = useGameText();

const listed = computed(() => {
    const entries = props.cards.map((card) => {
        const key = props.purpose ? pickBlocker(card.defId, props.purpose) : null;
        return { ...card, name: cardName(card.defId), reason: key ? translate(key) : null };
    });
    if (!props.sortByName) return entries;
    return entries.sort((left, right) => left.name.localeCompare(right.name, locale.value));
});
</script>

<template>
    <p v-if="!cards.length" class="empty">{{ translate("pile.empty") }}</p>
    <ul v-else>
        <li v-for="card in listed" :key="card.uid">
            <button
                v-if="purpose"
                type="button"
                class="pick"
                :disabled="card.reason !== null"
                :aria-label="translate('deck.pick', { name: card.name })"
                @click="emit('pick', card.uid)"
            >
                <CardFace
                    :card-id="card.defId"
                    :dimmed="card.reason !== null"
                    :reason="card.reason"
                />
            </button>
            <CardFace v-else :card-id="card.defId" />
        </li>
    </ul>
</template>

<style scoped lang="scss">
.empty {
    color: var(--muted);
    font-size: 14px;
}

ul {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 12px 10px;
    margin: 10px 0 0;
    padding: 0;
    list-style: none;
}

.pick {
    display: block;
    padding: 0;
    border: 0;
    background: none;
    transition: transform 0.14s ease-out;

    &:hover:not(:disabled),
    &:focus-visible {
        transform: translateY(-5px);
    }
}
</style>

<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { useI18n } from "vue-i18n";
import type { DeckCard, DeckPickPurpose } from "../../engine/run/types";
import CardBrowser from "../card/CardBrowser.vue";
import CardFace from "../card/CardFace.vue";
import ModalPanel from "../common/ModalPanel.vue";
import { useGameText } from "../composables/useGameText";
import UpgradeCompare from "./UpgradeCompare.vue";

const props = defineProps<{
    cards: readonly DeckCard[];
    /** 缺省时只看不选。 */
    purpose?: DeckPickPurpose;
}>();
const emit = defineEmits<{ close: []; confirm: [uid: string] }>();

const { t: translate } = useI18n();
const { cardName } = useGameText();

const pickedUid = ref<string | null>(null);
const confirmButton = ref<HTMLButtonElement | null>(null);
const picked = computed(() => props.cards.find((card) => card.uid === pickedUid.value));
const title = computed(
    () => `${translate(`deck.${props.purpose ?? "view"}`)} · ${props.cards.length}`
);

async function pick(uid: string): Promise<void> {
    pickedUid.value = uid;
    await nextTick();
    confirmButton.value?.focus();
}
</script>

<template>
    <ModalPanel :title="title" @close="emit('close')">
        <div v-if="picked" class="confirm">
            <UpgradeCompare v-if="purpose === 'upgrade'" :card-id="picked.defId" />
            <template v-else>
                <CardFace :card-id="picked.defId" />
                <p>{{ translate("deck.removeText", { name: cardName(picked.defId) }) }}</p>
            </template>
            <div class="actions">
                <button
                    ref="confirmButton"
                    type="button"
                    class="brass-button primary"
                    @click="emit('confirm', picked.uid)"
                >
                    {{
                        translate(
                            purpose === "upgrade" ? "deck.confirmUpgrade" : "deck.confirmRemove"
                        )
                    }}
                </button>
                <button type="button" class="brass-button" @click="pickedUid = null">
                    {{ translate("deck.back") }}
                </button>
            </div>
        </div>
        <CardBrowser v-else :cards="cards" :purpose="purpose" sort-by-name @pick="pick" />
    </ModalPanel>
</template>

<style scoped lang="scss">
.confirm {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    padding-top: 12px;

    > .face {
        --card-w: min(200px, 48vw);
    }

    p {
        margin: 0;
        text-align: center;
    }
}

.actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 12px;
}
</style>

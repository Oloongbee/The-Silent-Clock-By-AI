<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { upgradedCardId } from "../../stores/library";
import CardFace from "../card/CardFace.vue";

defineProps<{ cardId: string }>();
const { t: translate } = useI18n();
</script>

<template>
    <div class="compare">
        <figure>
            <figcaption>{{ translate("deck.before") }}</figcaption>
            <CardFace :card-id="cardId" />
        </figure>
        <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false">
            <path d="M4 14h18V4l16 16-16 16V26H4Z" fill="#c99c58" />
        </svg>
        <figure>
            <figcaption>{{ translate("deck.after") }}</figcaption>
            <CardFace :card-id="upgradedCardId(cardId) ?? cardId" />
        </figure>
    </div>
</template>

<style scoped lang="scss">
.compare {
    --card-w: min(200px, 36vw);
    display: flex;
    justify-content: center;
    align-items: center;
    gap: clamp(8px, 3vw, 28px);
}

figure {
    margin: 0;
    text-align: center;
}

figcaption {
    margin-bottom: 6px;
    color: var(--muted);
    font-size: 14px;
}

svg {
    flex: none;
    width: clamp(20px, 5vw, 40px);
}
</style>

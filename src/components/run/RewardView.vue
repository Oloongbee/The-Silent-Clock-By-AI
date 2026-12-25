<script setup lang="ts">
import { ref } from "vue";
import { useI18n } from "vue-i18n";
import type { RunStage } from "../../engine/run/types";
import { useRunStore } from "../../stores/run";
import GameIcon from "../art/GameIcon.vue";
import CardFace from "../card/CardFace.vue";
import { useGameText } from "../composables/useGameText";
import RelicEntry from "./RelicEntry.vue";
import RoomFrame from "./RoomFrame.vue";

defineProps<{ stage: Extract<RunStage, { kind: "reward" }> }>();
const runs = useRunStore();
const { t: translate } = useI18n();
const { cardName } = useGameText();

const pickedId = ref<string | null>(null);

const choose = (cardId: string | null) => runs.dispatch({ type: "chooseReward", cardId });

/** 再点一次已选中的牌等同于确认，和手牌的操作一致。 */
function press(cardId: string): void {
    if (pickedId.value === cardId) choose(cardId);
    else pickedId.value = cardId;
}
</script>

<template>
    <RoomFrame class="reward" :title="translate('reward.title')">
        <ul class="gains">
            <li>
                <GameIcon name="coin" />{{ translate("reward.coins", { amount: stage.coins }) }}
            </li>
            <li v-if="stage.healed > 0">
                <GameIcon name="health" />{{ translate("reward.healed", { amount: stage.healed }) }}
            </li>
        </ul>
        <section v-if="stage.relicId" class="found">
            <h2>{{ translate("reward.relic") }}</h2>
            <RelicEntry :relic-id="stage.relicId" />
        </section>
        <section>
            <h2>{{ translate("reward.choose") }}</h2>
            <ul class="choices">
                <li v-for="cardId in stage.cardChoices" :key="cardId">
                    <button
                        type="button"
                        class="option"
                        :class="{ picked: pickedId === cardId }"
                        :aria-pressed="pickedId === cardId"
                        :aria-label="translate('deck.pick', { name: cardName(cardId) })"
                        @click="press(cardId)"
                    >
                        <CardFace :card-id="cardId" :lit="pickedId === cardId" />
                    </button>
                </li>
            </ul>
        </section>
        <div class="actions">
            <button
                type="button"
                class="brass-button primary"
                data-action="take"
                :disabled="pickedId === null"
                @click="choose(pickedId)"
            >
                {{ translate("reward.take") }}
            </button>
            <button type="button" class="brass-button" data-action="skip" @click="choose(null)">
                {{ translate("reward.skip") }}
            </button>
        </div>
    </RoomFrame>
</template>

<style scoped lang="scss">
.reward {
    --card-w: clamp(118px, min(15vw, 25vh), 196px);
    width: min(960px, calc(100% - 28px));
    text-align: center;
}

h2 {
    margin-bottom: 10px;
    font-size: 17px;
}

.gains,
.choices {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    margin: 0;
    padding: 0;
    list-style: none;
}

.gains {
    gap: 6px 24px;
    font-size: 17px;

    li {
        display: flex;
        align-items: center;
        gap: 6px;
    }
}

.choices {
    gap: 14px;
}

.found {
    align-self: center;
    padding: 10px 18px;
    border: 1px solid var(--brass);
    background: #2a2312;
}

.option {
    display: block;
    padding: 6px;
    border: 3px solid transparent;
    background: none;
    transition: transform 0.14s ease-out;

    &:hover {
        transform: translateY(-4px);
    }

    &.picked {
        border-color: var(--lamp);
        background: #2a2312;
    }
}

.actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 14px;
    margin-top: 4px;
}

@media (max-width: 800px) {
    .reward {
        --card-w: min(150px, 39vw);
        width: calc(100% - 12px);
    }

    .choices {
        gap: 6px;
    }

    /* 选牌多时内容要滚动，确认按钮始终留在手边。 */
    .actions {
        position: sticky;
        bottom: -12px;
        z-index: 3;
        margin: 0 -12px -12px;
        padding: 10px 0 14px;
        border-top: 1px solid var(--brass-lo);
        background: var(--plate);
    }
}
</style>

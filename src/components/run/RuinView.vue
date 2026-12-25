<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import type { RuinOption, RunStage } from "../../engine/run/types";
import { ruinDef, upgradedCardId } from "../../stores/library";
import { useRunStore } from "../../stores/run";
import type { RunNotice } from "../../stores/runNotices";
import RuinArt from "../art/RuinArt.vue";
import CardFace from "../card/CardFace.vue";
import { useGameText } from "../composables/useGameText";
import ChoiceButton from "./ChoiceButton.vue";
import DeckDialog from "./DeckDialog.vue";
import NoticeLine from "./NoticeLine.vue";
import RelicEntry from "./RelicEntry.vue";
import RoomFrame from "./RoomFrame.vue";

const props = defineProps<{ stage: Extract<RunStage, { kind: "ruin" }> }>();
const runs = useRunStore();
const { t: translate } = useI18n();
const { optionText } = useGameText();

/** 选牌面板可以先关掉看看别处，但选完之前不能离开。 */
const browsing = ref(true);

const options = computed(() => ruinDef(props.stage.ruinId)?.options ?? []);
const chosen = computed(() => options.value.find((option) => option.id === props.stage.chosen));

/** 随机得到的牌要让玩家看到效果；强化时提示里带的是原版 id。 */
function shownCard({ key, cardId }: RunNotice): string | null {
    if (cardId === undefined || key === "notice.removed") return null;
    return key === "notice.upgraded" ? upgradedCardId(cardId) : cardId;
}

function shortBy(option: RuinOption): string | null {
    const missing = (option.cost ?? 0) - (runs.run?.coins ?? 0);
    return missing > 0 ? translate("merchant.short", { amount: missing }) : null;
}
</script>

<template>
    <RoomFrame
        :title="translate(`ruins.${stage.ruinId}.name`)"
        :text="chosen ? undefined : translate(`ruins.${stage.ruinId}.text`)"
    >
        <template #picture><RuinArt :ruin-id="stage.ruinId" /></template>
        <template v-if="chosen">
            <p class="result">{{ optionText(stage.ruinId, chosen, "result") }}</p>
            <ul v-if="runs.latest.length">
                <li v-for="notice in runs.latest" :key="notice.id">
                    <NoticeLine :notice="notice" />
                    <CardFace v-if="shownCard(notice)" :card-id="shownCard(notice) ?? ''" />
                    <RelicEntry v-if="notice.relicId" :relic-id="notice.relicId" />
                </li>
            </ul>
            <button
                v-if="stage.picking"
                type="button"
                class="brass-button primary"
                data-action="pick"
                @click="browsing = true"
            >
                {{ translate(`ruin.pick.${stage.picking}`) }}
            </button>
            <button
                v-else
                type="button"
                class="brass-button primary"
                data-action="leave"
                @click="runs.dispatch({ type: 'leaveRoom' })"
            >
                {{ translate("ruin.leave") }}
            </button>
        </template>
        <template v-else>
            <ChoiceButton
                v-for="option in options"
                :key="option.id"
                :data-option="option.id"
                :label="optionText(stage.ruinId, option, 'label')"
                :detail="optionText(stage.ruinId, option, 'detail')"
                :reason="shortBy(option)"
                :disabled="shortBy(option) !== null"
                @choose="runs.dispatch({ type: 'chooseRuinOption', optionId: option.id })"
            />
        </template>
        <DeckDialog
            v-if="stage.picking && browsing && runs.run"
            :cards="runs.run.deck"
            :purpose="stage.picking"
            @close="browsing = false"
            @confirm="runs.dispatch({ type: 'pickDeckCard', cardUid: $event })"
        />
    </RoomFrame>
</template>

<style scoped lang="scss">
.result {
    margin: 0;
    font-size: 17px;
    line-height: 1.8;
}

ul {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 16px;
    margin: 0;
    padding: 0;
    list-style: none;
}

li {
    --card-w: 136px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
}

.brass-button {
    align-self: flex-start;
}
</style>

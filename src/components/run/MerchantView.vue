<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import type { RunStage } from "../../engine/run/types";
import { useRunStore } from "../../stores/run";
import MerchantBell from "../art/scenes/MerchantBell.vue";
import CardFace from "../card/CardFace.vue";
import { useGameText } from "../composables/useGameText";
import DeckDialog from "./DeckDialog.vue";
import PriceTag from "./PriceTag.vue";
import RelicEntry from "./RelicEntry.vue";
import RoomFrame from "./RoomFrame.vue";

const props = defineProps<{ stage: Extract<RunStage, { kind: "merchant" }> }>();
const runs = useRunStore();
const { t: translate } = useI18n();
const { cardName, relicName } = useGameText();
const picking = ref(false);

const soldText = (sold: boolean) => (sold ? translate("merchant.sold") : null);
const removalBlocked = computed(() => {
    if (props.stage.removalUsed) return translate("merchant.used");
    return runs.canRemoveCards ? null : translate("errors.cannotRemove");
});

function remove(cardUid: string): void {
    picking.value = false;
    runs.dispatch({ type: "buyRemoval", cardUid });
}
</script>

<template>
    <RoomFrame
        class="merchant"
        :title="translate('merchant.title')"
        :text="translate('merchant.text')"
    >
        <template #picture><MerchantBell /></template>
        <section>
            <h2>{{ translate("merchant.cards") }}</h2>
            <ul class="cards">
                <li v-for="(item, index) in stage.cards" :key="item.id">
                    <CardFace :card-id="item.id" :dimmed="item.sold" />
                    <PriceTag
                        data-shelf="card"
                        :name="cardName(item.id)"
                        :price="item.price"
                        :blocked="soldText(item.sold)"
                        @buy="runs.dispatch({ type: 'buyCard', index })"
                    />
                </li>
            </ul>
        </section>
        <section v-if="stage.relics.length">
            <h2>{{ translate("merchant.relics") }}</h2>
            <ul class="goods">
                <li v-for="(item, index) in stage.relics" :key="item.id">
                    <RelicEntry :relic-id="item.id" :class="{ sold: item.sold }" />
                    <PriceTag
                        data-shelf="relic"
                        :name="relicName(item.id)"
                        :price="item.price"
                        :blocked="soldText(item.sold)"
                        @buy="runs.dispatch({ type: 'buyRelic', index })"
                    />
                </li>
            </ul>
        </section>
        <section>
            <h2>{{ translate("merchant.removal") }}</h2>
            <div class="goods removal">
                <p>{{ translate("merchant.removalText") }}</p>
                <PriceTag
                    data-shelf="removal"
                    :name="translate('merchant.removal')"
                    :price="stage.removalPrice"
                    :blocked="removalBlocked"
                    @buy="picking = true"
                />
            </div>
        </section>
        <button
            type="button"
            class="brass-button primary leave"
            data-action="leave"
            @click="runs.dispatch({ type: 'leaveRoom' })"
        >
            {{ translate("merchant.leave") }}
        </button>
        <DeckDialog
            v-if="picking && runs.run"
            :cards="runs.run.deck"
            purpose="remove"
            @close="picking = false"
            @confirm="remove"
        />
    </RoomFrame>
</template>

<style scoped lang="scss">
.merchant {
    --card-w: clamp(104px, min(9.4vw, 19vh), 158px);

    &.pictured {
        grid-template-columns: minmax(0, 3fr) minmax(0, 8fr);
        width: min(1320px, calc(100% - 28px));
    }

    :deep(.content) {
        gap: 10px;
    }
}

h2 {
    margin-bottom: 6px;
    padding-bottom: 2px;
    border-bottom: 1px solid var(--brass-lo);
    font-size: 16px;
}

ul,
p {
    margin: 0;
    padding: 0;
    list-style: none;
}

.cards {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 8px;

    li {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
    }
}

.goods {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(270px, 1fr));
    gap: 8px 20px;

    li {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
    }
}

.removal {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.sold {
    opacity: 0.45;
}

.leave {
    align-self: flex-end;
}

@media (max-height: 760px) {
    .merchant :deep(.content) {
        gap: 6px;
        padding-block: 12px;
    }

    .merchant :deep(.text) {
        line-height: 1.4;
    }
}

@media (max-width: 800px) {
    .merchant.pictured {
        grid-template-columns: minmax(0, 1fr);
        width: calc(100% - 12px);
    }

    .cards {
        justify-content: center;
    }

    .leave {
        align-self: stretch;
    }
}
</style>

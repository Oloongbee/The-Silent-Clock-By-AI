<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { useRunStore } from "../../stores/run";
import GameIcon from "../art/GameIcon.vue";
import LanguageSwitch from "../common/LanguageSwitch.vue";
import type { Flashes } from "../composables/useBattleFx";
import { useGameText } from "../composables/useGameText";
import DeckDialog from "./DeckDialog.vue";
import RelicRow from "./RelicRow.vue";

/** 战斗里生命由玩家区显示，这里不再重复。 */
defineProps<{ showHealth?: boolean; flashes?: Flashes }>();
/** 由外层持有：牌组打开时外层要停用自己的快捷键。 */
const deckOpen = defineModel<boolean>("deckOpen", { default: false });

const runs = useRunStore();
const { t: translate } = useI18n();
const { regionName } = useGameText();

const place = computed(() =>
    runs.room
        ? translate("run.floor", { floor: runs.room.floor, total: runs.floorCount })
        : translate("run.entrance")
);
</script>

<template>
    <header
        v-if="runs.run"
        class="status"
        :class="{ fighting: !showHealth }"
        :aria-label="translate('run.status')"
    >
        <slot />
        <p class="place">
            <strong>{{ regionName(runs.run.regionIndex) }}</strong>
            <span>{{ place }}</span>
        </p>
        <p v-if="showHealth" class="count health">
            <GameIcon name="health" />
            <span class="visually-hidden">{{ translate("battle.hp") }}</span>
            {{ runs.run.hp }}/{{ runs.run.maxHp }}
        </p>
        <p class="count coins">
            <GameIcon name="coin" />
            <span class="visually-hidden">{{ translate("run.coins") }}</span>
            {{ runs.run.coins }}
        </p>
        <RelicRow class="row" :relics="runs.run.relics" :flashes="flashes" />
        <div class="actions">
            <button type="button" class="brass-button deck" @click="deckOpen = true">
                <GameIcon name="deck" />
                <span class="word">{{ translate("run.deck") }}</span>
                {{ runs.run.deck.length }}
            </button>
            <button
                type="button"
                class="brass-button leave"
                :title="translate(runs.saveBlocked ? 'title.saveBlocked' : 'run.toTitleHint')"
                @click="runs.leaveToTitle()"
            >
                {{ translate("run.toTitle") }}
            </button>
            <LanguageSwitch />
        </div>
        <DeckDialog v-if="deckOpen" :cards="runs.run.deck" @close="deckOpen = false" />
    </header>
</template>

<style scoped lang="scss">
.status {
    display: flex;
    align-items: center;
    gap: 4px 14px;
    padding: 5px 12px;
    border-bottom: 2px solid var(--brass-lo);
    background: var(--plate);
}

p {
    margin: 0;
    white-space: nowrap;
}

.place {
    display: flex;
    flex-direction: column;
    line-height: 1.3;
    font-size: 12px;

    strong {
        font-family: var(--font-title);
        font-size: 16px;
        color: var(--brass-hi);
    }
}

.count {
    display: flex;
    align-items: center;
    gap: 4px;
    font-weight: bold;
    font-variant-numeric: tabular-nums;
}

.actions {
    display: flex;
    align-items: center;
    gap: 8px;

    > button {
        display: flex;
        align-items: center;
        gap: 6px;
        padding-inline: 0.7em;
        font-size: 14px;
        white-space: nowrap;
    }
}

@media (max-width: 900px) {
    .status {
        flex-wrap: wrap;
        padding: 4px 8px;
        gap: 2px 10px;
    }

    /* 拆开这一组：语言切换留在第一行，按钮和遗物同排，省出一行高度。 */
    .actions {
        display: contents;

        > button {
            order: 5;
            font-size: 13px;
        }

        > :last-child {
            margin-left: auto;
        }
    }

    .row {
        order: 4;
        flex: 1 1 180px;
    }

    .fighting .place {
        display: none;
    }

    .word {
        display: none;
    }
}
</style>

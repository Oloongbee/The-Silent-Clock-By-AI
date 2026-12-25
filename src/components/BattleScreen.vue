<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useBattleStore } from "../stores/battle";
import { regionId } from "../stores/library";
import { useRunStore } from "../stores/run";
import SunkenCity from "./art/SunkenCity.vue";
import BattleHeader from "./battle/BattleHeader.vue";
import DepthShade from "./battle/DepthShade.vue";
import EnemyView from "./battle/EnemyView.vue";
import HandFan from "./battle/HandFan.vue";
import PileModal from "./battle/PileModal.vue";
import PlayerView from "./battle/PlayerView.vue";
import PressureGauge from "./battle/PressureGauge.vue";
import ResultOverlay from "./battle/ResultOverlay.vue";
import SupplyDeck from "./battle/SupplyDeck.vue";
import TermGlossary from "./battle/TermGlossary.vue";
import TurnDeck from "./battle/TurnDeck.vue";
import { useBattleFx } from "./composables/useBattleFx";
import { useCardPlay } from "./composables/useCardPlay";
import { useEnemyRows } from "./composables/useEnemyRows";
import StatusBar from "./run/StatusBar.vue";

type Pile = "drawPile" | "discardPile" | "exhaustPile";

const store = useBattleStore();
const runs = useRunStore();
const { t: translate } = useI18n();

const openPile = ref<Pile | null>(null);
const deckOpen = ref(false);
/** 练习场的战斗不属于任何区域，用默认背景。 */
const region = computed(() =>
    store.mode === "run" && runs.run ? regionId(runs.run.regionIndex) : undefined
);
const view = computed(() => store.view);
const result = computed(() =>
    !store.busy && view.value?.phase !== "player" ? view.value?.phase : null
);
const play = useCardPlay(() => openPile.value !== null || deckOpen.value || result.value != null);
const fx = useBattleFx();
const enemies = useEnemyRows(play);

const depth = computed(() => {
    const player = view.value?.player;
    return player ? Math.min(1, player.pressure / player.pressureLimit) : 0;
});

/** 选中牌后在压力表上标出打出后的水压。 */
const ghost = computed(() => {
    const def = play.activeDef.value;
    const player = view.value?.player;
    if (!def || !player) return null;
    const after = Math.max(0, player.pressure + def.pressure);
    const vents = def.effects.some((effect) => effect.kind === "ventAll");
    return vents && after <= player.pressureLimit ? 0 : after;
});
</script>

<template>
    <main v-if="view" class="battle">
        <SunkenCity :region-id="region" />
        <DepthShade :depth="depth" :bursts="fx.bursts.value" />
        <StatusBar
            v-if="store.mode === 'run'"
            v-model:deck-open="deckOpen"
            class="head"
            :flashes="fx.flashes"
        >
            <div class="bout">
                <h1>{{ translate(`encounters.${view.encounterId}.name`) }}</h1>
                <span>{{ translate("battle.turn", { turn: view.turn }) }}</span>
            </div>
        </StatusBar>
        <BattleHeader v-else class="head" />
        <PlayerView
            class="player-area"
            :player="view.player"
            :hit="fx.hits.player ?? 0"
            :floaters="fx.floatersFor()"
            :passives="store.cardPassives"
            :flashes="fx.flashes"
        />
        <section class="enemies">
            <EnemyView
                v-for="entry in enemies"
                :key="entry.enemy.uid"
                v-bind="entry"
                :hit="fx.hits[entry.enemy.uid] ?? 0"
                :lunge="fx.lunges[entry.enemy.uid] ?? 0"
                :floaters="fx.floatersFor(entry.enemy.uid)"
                @choose="play.pressEnemy(entry.enemy.uid)"
                @aim="play.hoverEnemy(entry.enemy.uid)"
            />
        </section>
        <PressureGauge
            class="gauge-area"
            :pressure="view.player.pressure"
            :limit="view.player.pressureLimit"
            :ghost="ghost"
        />
        <SupplyDeck
            class="supply-area"
            :air="view.player.air"
            :air-per-turn="view.player.airPerTurn"
            :draw-count="view.drawPile.length"
            @open="openPile = 'drawPile'"
        />
        <HandFan class="hand-area" :play="play" />
        <TurnDeck
            class="turn-area"
            :discard-count="view.discardPile.length"
            :exhaust-count="view.exhaustPile.length"
            :locked="store.busy || view.phase !== 'player'"
            @end="play.endTurn()"
            @open-discard="openPile = 'discardPile'"
            @open-exhaust="openPile = 'exhaustPile'"
        />
        <TermGlossary v-if="play.activeDef.value" class="terms" :card="play.activeDef.value" />
        <p v-if="store.notice" :key="store.notice.id" class="notice" role="alert">
            {{ translate(store.notice.key, store.notice.params) }}
        </p>
        <PileModal
            v-if="openPile"
            :title="translate(`battle.${openPile}`)"
            :cards="view[openPile]"
            :sort-by-name="openPile === 'drawPile'"
            @close="openPile = null"
        />
        <ResultOverlay v-if="result" :won="result === 'won'" />
    </main>
</template>

<style scoped lang="scss">
.battle {
    --card-w: clamp(108px, min(10.8vw, 19vh), 176px);
    position: relative;
    display: grid;
    grid-template-columns: clamp(170px, 18vw, 320px) minmax(0, 1fr) clamp(170px, 18vw, 320px);
    grid-template-rows: auto minmax(0, 1fr) auto;
    grid-template-areas:
        "head head head"
        "player enemies gauge"
        "supply hand turn";
    gap: 6px 10px;
    height: 100dvh;
    overflow: hidden;
}

.head,
.player-area,
.enemies,
.gauge-area,
.supply-area,
.hand-area,
.turn-area {
    position: relative;
    z-index: 2;
}

.head {
    grid-area: head;
}

.player-area {
    grid-area: player;
    padding-left: 12px;
}

.enemies {
    grid-area: enemies;
    display: flex;
    justify-content: center;
    gap: clamp(8px, 3vw, 56px);
    min-height: 0;
}

.gauge-area {
    grid-area: gauge;
    padding-right: 12px;
}

.supply-area {
    grid-area: supply;
    padding: 0 0 12px 12px;
}

.hand-area {
    grid-area: hand;
    z-index: 6;
}

.turn-area {
    grid-area: turn;
    padding: 0 12px 12px 0;
}

.bout {
    line-height: 1.3;

    h1 {
        font-size: 19px;
        color: var(--brass-hi);
        white-space: nowrap;
    }

    span {
        font-size: 13px;
    }
}

/* 叠在玩家立绘上半部，不占布局空间。 */
.terms {
    grid-area: player;
    align-self: start;
    z-index: 7;
    margin-left: 12px;
}

.notice {
    position: absolute;
    z-index: 25;
    left: 50%;
    bottom: calc(var(--card-w) * 1.54 + 42px);
    transform: translateX(-50%);
    margin: 0;
    padding: 6px 18px;
    border: 1px solid var(--danger);
    background: #33130c;
    color: #ffe1d8;
    white-space: nowrap;
    pointer-events: none;
}

@media (max-width: 900px) {
    .battle {
        --card-w: 108px;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        grid-template-rows: auto minmax(0, 1fr) 118px auto auto;
        grid-template-areas:
            "head head"
            "enemies enemies"
            "player gauge"
            "hand hand"
            "supply turn";
        gap: 4px;
    }

    .player-area {
        padding-left: 6px;
    }

    .gauge-area {
        padding-right: 6px;
    }

    .hand-area {
        --tilt-scale: 0.5;
        margin-inline: 8px;
    }

    .supply-area {
        padding: 4px 0 8px 6px;
    }

    .turn-area {
        padding: 0 6px 8px 0;
    }

    .terms {
        grid-area: enemies;
        /* 让开敌人意图：意图最多两行，选目标时必须看得到。 */
        margin: 64px 6px 0;
    }

    .bout h1 {
        font-size: 16px;
    }
}
</style>

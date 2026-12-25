import { defineStore } from "pinia";
import { computed, ref, shallowRef } from "vue";
import { CONTENT, STARTER_DECK } from "../content";
import {
    canPlayCard,
    createBattle,
    isGameError,
    previewCardDamage,
    previewIntent,
    RULES,
    step,
} from "../engine";
import type {
    BattleEvent,
    BattleSetup,
    BattleState,
    Command,
    IntentPreview,
    StepResult,
} from "../engine/types";
import { cardDef, cardIds, encounterDef, encounterIds } from "./library";
import { applyEvent, openingView } from "./playback";
import { NOTICE_DURATION, pauseFor } from "./timings";

export type BattleScene = "prepare" | "battle";
/** practice 是练习场的单场战斗，可以重开；run 由整局启动，结果要交回整局。 */
export type BattleMode = "practice" | "run";
export const MIN_DECK_SIZE = 10;
export const MAX_COPIES = 9;

export interface PlayedEvent {
    seq: number;
    event: BattleEvent;
}

export interface Notice {
    id: number;
    key: string;
    params: Record<string, string | number>;
}

export function randomSeed(): number {
    return crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
}

export const useBattleStore = defineStore("battle", () => {
    const scene = ref<BattleScene>("prepare");
    const mode = ref<BattleMode>("practice");
    /** 遗物带来的持续效果，它们由遗物栏展示。 */
    const relicPassives = shallowRef<readonly string[]>([]);
    const encounterId = ref("twinEels");
    const deck = ref<string[]>([...STARTER_DECK]);
    const seed = ref(randomSeed());

    const authoritative = shallowRef<BattleState | null>(null);
    const view = shallowRef<BattleState | null>(null);
    const queue = shallowRef<readonly BattleEvent[]>([]);
    const busy = ref(false);
    const latest = shallowRef<PlayedEvent | null>(null);
    const actedEnemies = shallowRef<ReadonlySet<string>>(new Set());
    const notice = shallowRef<Notice | null>(null);
    const battleId = ref(0);
    /** 只在回合开始和播放结束时重算：引擎按“回合结束前”推算，对播放到一半的状态重算会把衰减扣两次。 */
    const intents = shallowRef<Readonly<Record<string, IntentPreview>>>({});

    const cardPassives = computed(() =>
        (view.value?.player.passives ?? []).filter(
            (passive) => !relicPassives.value.includes(passive.defId)
        )
    );
    /** 压力表和术语说明用的数值；eased 不为 null 时，下一次爆压只失去这么多。 */
    const pressureTerms = computed(() => {
        const player = view.value?.player;
        return {
            at: player?.highPressureAt ?? RULES.highPressureAt,
            loss: RULES.burstHpLoss,
            after: RULES.pressureAfterBurst,
            eased: player?.nextBurstLoss ?? null,
        };
    });

    function refreshIntents(state: BattleState): void {
        const alive = state.enemies.filter((enemy) => enemy.hp > 0 && state.phase === "player");
        intents.value = Object.fromEntries(
            alive.map((enemy) => [enemy.uid, previewIntent(CONTENT, state, enemy.uid)])
        );
    }

    let generation = 0;
    let sequence = 0;
    let wake: (() => void) | null = null;
    let noticeTimer: ReturnType<typeof setTimeout> | undefined;

    function wait(duration: number): Promise<void> {
        return new Promise((resolve) => {
            const timer = setTimeout(resolve, duration);
            wake = () => {
                clearTimeout(timer);
                resolve();
            };
        });
    }

    function cancelPlayback(): void {
        generation += 1;
        wake?.();
        wake = null;
        queue.value = [];
        busy.value = false;
        latest.value = null;
        actedEnemies.value = new Set();
        notice.value = null;
    }

    async function play(result: StepResult, start: BattleState): Promise<void> {
        const token = generation;
        authoritative.value = result.state;
        view.value = start;
        queue.value = result.events;
        busy.value = true;
        for (const event of result.events) {
            view.value = applyEvent(view.value, event, result.state);
            if (event.type === "enemyActed") {
                actedEnemies.value = new Set([...actedEnemies.value, event.enemyUid]);
            }
            if (event.type === "turnStarted") {
                actedEnemies.value = new Set();
                refreshIntents(result.state);
            }
            latest.value = { seq: ++sequence, event };
            queue.value = queue.value.slice(1);
            await wait(pauseFor(event));
            if (token !== generation) return;
        }
        view.value = structuredClone(result.state);
        refreshIntents(result.state);
        actedEnemies.value = new Set();
        busy.value = false;
    }

    function showNotice(key: string, params: Notice["params"] = {}): void {
        clearTimeout(noticeTimer);
        notice.value = { id: ++sequence, key, params };
        noticeTimer = setTimeout(() => (notice.value = null), NOTICE_DURATION);
    }

    function openBattle(nextMode: BattleMode, setup: BattleSetup): Promise<void> {
        cancelPlayback();
        const result = createBattle(CONTENT, setup);
        mode.value = nextMode;
        relicPassives.value = setup.passives ?? [];
        battleId.value += 1;
        scene.value = "battle";
        return play(result, openingView(result.state, result.events));
    }

    function startBattle(): Promise<void> {
        return openBattle("practice", {
            encounterId: encounterId.value,
            deck: [...deck.value],
            seed: seed.value,
        });
    }

    function startRunBattle(setup: BattleSetup): Promise<void> {
        return openBattle("run", setup);
    }

    function playAgain(): Promise<void> {
        seed.value = randomSeed();
        return startBattle();
    }

    function leaveBattle(): void {
        cancelPlayback();
        authoritative.value = null;
        view.value = null;
        scene.value = "prepare";
    }

    async function dispatch(command: Command): Promise<void> {
        const state = authoritative.value;
        if (busy.value || !state) return;
        let result: StepResult;
        try {
            result = step(CONTENT, state, command);
        } catch (error) {
            if (!isGameError(error)) throw error;
            showNotice(error.messageKey, error.params);
            return;
        }
        notice.value = null;
        await play(result, structuredClone(state));
    }

    function copiesOf(cardId: string): number {
        return deck.value.filter((encounterKey) => encounterKey === cardId).length;
    }

    function addCard(cardId: string): void {
        if (copiesOf(cardId) < MAX_COPIES) deck.value = [...deck.value, cardId];
    }

    function removeCard(cardId: string): void {
        const index = deck.value.lastIndexOf(cardId);
        if (index >= 0) deck.value = deck.value.filter((_, position) => position !== index);
    }

    function resetDeck(): void {
        deck.value = [...STARTER_DECK];
    }

    const intentOf = (enemyUid: string) => intents.value[enemyUid] ?? null;
    const damagePreview = (cardUid: string, targetUid?: string) =>
        view.value ? previewCardDamage(CONTENT, view.value, cardUid, targetUid) : null;
    const unplayableReason = (cardUid: string) =>
        view.value ? canPlayCard(CONTENT, view.value, cardUid) : null;

    return {
        cardDef,
        encounterDef,
        cardIds,
        encounterIds,
        intentOf,
        damagePreview,
        unplayableReason,
        scene,
        mode,
        cardPassives,
        pressureTerms,
        encounterId,
        deck,
        seed,
        authoritative,
        view,
        queue,
        busy,
        latest,
        actedEnemies,
        notice,
        battleId,
        startBattle,
        startRunBattle,
        playAgain,
        leaveBattle,
        dispatch,
        showNotice,
        copiesOf,
        addCard,
        removeCard,
        resetDeck,
    };
});

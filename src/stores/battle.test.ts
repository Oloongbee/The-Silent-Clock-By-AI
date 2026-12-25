import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createBattle, GameError, step } from "../engine";
import type { BattleState, StepResult } from "../engine/types";
import { useBattleStore } from "./battle";

vi.mock("../content", () => ({
    CONTENT: { cards: {}, enemies: {}, encounters: {}, passives: {} },
    STARTER_DECK: ["hook"],
}));
vi.mock("../engine", async (importOriginal) => ({
    ...(await importOriginal<typeof import("../engine")>()),
    createBattle: vi.fn(),
    step: vi.fn(),
    previewIntent: vi.fn((_db: unknown, _state: unknown, enemyUid: string) => ({
        enemyUid,
        moveId: "bite",
        statuses: [],
    })),
}));

const card = { uid: "c1", defId: "hook" };
const noStatus = { crack: 0, rust: 0, leak: 0 };

function fakeState(): BattleState {
    return {
        encounterId: "twinEels",
        phase: "player",
        turn: 1,
        rngState: 1,
        player: {
            hp: 60,
            maxHp: 60,
            guard: 0,
            air: 3,
            airPerTurn: 3,
            pressure: 0,
            pressureLimit: 10,
            highPressureAt: 6,
            pressureDecayPerTurn: 1,
            nextBurstLoss: null,
            passives: [],
            statuses: { ...noStatus },
        },
        enemies: [
            {
                uid: "e1",
                defId: "lanternEel",
                hp: 24,
                maxHp: 24,
                guard: 0,
                statuses: { ...noStatus },
                moveIndex: 0,
            },
        ],
        drawPile: [],
        hand: [card],
        discardPile: [],
        exhaustPile: [],
    };
}

function hitResult(): StepResult {
    const state = fakeState();
    state.hand = [];
    state.discardPile = [card];
    state.player.air = 2;
    state.enemies[0]!.hp = 17;
    return {
        state,
        events: [
            { type: "cardPlayed", card, targetUid: "e1" },
            { type: "airChanged", air: 2 },
            {
                type: "damaged",
                targetUid: "e1",
                source: "attack",
                blocked: 0,
                hpLost: 7,
                hp: 17,
                guard: 0,
            },
            { type: "cardDiscarded", card },
        ],
    };
}

const playHook = { type: "playCard", cardUid: "c1", targetUid: "e1" } as const;

async function startedStore() {
    const store = useBattleStore();
    const opening = { state: fakeState(), events: [{ type: "cardDrawn" as const, card }] };
    vi.mocked(createBattle).mockReturnValue(opening);
    const playing = store.startBattle();
    await vi.runAllTimersAsync();
    await playing;
    return store;
}

beforeEach(() => {
    vi.useFakeTimers();
    setActivePinia(createPinia());
    vi.mocked(step).mockReset();
});

afterEach(() => {
    vi.useRealTimers();
});

describe("battle store 播放队列", () => {
    it("逐条更新显示状态，播完与权威状态一致", async () => {
        const store = await startedStore();
        vi.mocked(step).mockReturnValue(hitResult());
        const playing = store.dispatch(playHook);
        expect(store.view?.hand).toEqual([]);
        expect(store.view?.enemies[0]?.hp).toBe(24);
        await vi.runAllTimersAsync();
        await playing;
        expect(store.busy).toBe(false);
        expect(store.view).toEqual(store.authoritative);
    });

    it("播放中拒绝新指令", async () => {
        const store = await startedStore();
        vi.mocked(step).mockReturnValue(hitResult());
        const playing = store.dispatch(playHook);
        await store.dispatch({ type: "endTurn" });
        expect(step).toHaveBeenCalledTimes(1);
        await vi.runAllTimersAsync();
        await playing;
    });

    it("重开时取消旧队列", async () => {
        const store = await startedStore();
        vi.mocked(step).mockReturnValue(hitResult());
        const playing = store.dispatch(playHook);
        const restarting = store.startBattle();
        await vi.runAllTimersAsync();
        await Promise.all([playing, restarting]);
        expect(store.view?.enemies[0]?.hp).toBe(24);
        expect(store.view?.hand).toEqual([card]);
        expect(store.busy).toBe(false);
    });

    it("离开战斗后旧队列不再写入", async () => {
        const store = await startedStore();
        vi.mocked(step).mockReturnValue(hitResult());
        const playing = store.dispatch(playHook);
        store.leaveBattle();
        await vi.runAllTimersAsync();
        await playing;
        expect(store.view).toBeNull();
        expect(store.scene).toBe("prepare");
    });

    it("GameError 变成短暂提示，状态不变", async () => {
        const store = await startedStore();
        vi.mocked(step).mockImplementation(() => {
            throw new GameError("errors.notEnoughAir");
        });
        const before = store.view;
        await store.dispatch(playHook);
        expect(store.notice?.key).toBe("errors.notEnoughAir");
        expect(store.view).toBe(before);
        await vi.runAllTimersAsync();
        expect(store.notice).toBeNull();
    });
});

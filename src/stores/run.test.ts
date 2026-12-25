/** 用真实引擎和内容跑整局层，战斗由模拟玩家代打。 */
import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { chooseCommand } from "../../sim/bot";
import { CONTENT, RUN_CONTENT } from "../content";
import { createRun, parseRun, serializeRun } from "../engine/run";
import type { RunState } from "../engine/run/types";
import { useBattleStore } from "./battle";
import { useRunStore } from "./run";
import { useSceneStore } from "./scene";

const SAVE_KEY = "sunken-bell.run";
const SEED = 7;

const savedText = () => localStorage.getItem(SAVE_KEY);
const savedRun = () => parseRun(RUN_CONTENT, savedText() ?? "");

/** 每次都用新的 Pinia，相当于刷新页面。 */
function openPage() {
    setActivePinia(createPinia());
    return { runs: useRunStore(), battle: useBattleStore(), scenes: useSceneStore() };
}

function enterFirstRoom(runs: ReturnType<typeof useRunStore>): void {
    const target = runs.reachable[0];
    if (!target) throw new Error("no reachable room");
    runs.dispatch({ type: "enterRoom", roomId: target.id });
}

async function playOut(battle: ReturnType<typeof useBattleStore>, fight: boolean): Promise<void> {
    await vi.runAllTimersAsync();
    while (battle.authoritative?.phase === "player") {
        const command = fight ? chooseCommand(CONTENT, battle.authoritative) : null;
        void battle.dispatch(command ?? { type: "endTurn" });
        await vi.runAllTimersAsync();
    }
}

function stubSave(text: string): void {
    localStorage.setItem(SAVE_KEY, text);
}

beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
});

afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
});

describe("run store 存档", () => {
    it("每条指令后写入，刷新后可以继续", () => {
        const first = openPage();
        expect(first.runs.canContinue).toBe(false);
        first.runs.start(SEED);
        expect(savedRun()).toEqual(first.runs.run);
        enterFirstRoom(first.runs);
        expect(savedRun()?.stage.kind).toBe("battle");

        const second = openPage();
        expect(second.runs.canContinue).toBe(true);
        expect(second.runs.run).toEqual(first.runs.run);
        expect(second.scenes.current).toBe("title");
    });

    it("刷新后从这场战斗的开头重来", async () => {
        const first = openPage();
        first.runs.start(SEED);
        enterFirstRoom(first.runs);
        await vi.runAllTimersAsync();
        const opening = first.battle.authoritative;
        void first.battle.dispatch({ type: "endTurn" });
        await vi.runAllTimersAsync();
        expect(first.battle.authoritative).not.toEqual(opening);

        const second = openPage();
        second.runs.resume();
        await vi.runAllTimersAsync();
        expect(second.battle.mode).toBe("run");
        expect(second.battle.authoritative).toEqual(opening);
    });

    it.each(["", "{", "null", '{"seed":1}'])("损坏的存档 %j 会提示并丢弃", (text) => {
        stubSave(text);
        const { runs } = openPage();
        expect(runs.canContinue).toBe(false);
        expect(runs.saveDamaged).toBe(true);
        expect(savedText()).toBeNull();
        runs.start(SEED);
        expect(runs.saveDamaged).toBe(false);
    });

    it("localStorage 抛错时仍然可以玩，并给出提示", async () => {
        const blocked = () => {
            throw new DOMException("denied", "SecurityError");
        };
        vi.stubGlobal("localStorage", {
            getItem: blocked,
            setItem: blocked,
            removeItem: blocked,
        });
        const { runs, battle } = openPage();
        runs.start(SEED);
        expect(runs.saveBlocked).toBe(true);
        enterFirstRoom(runs);
        await playOut(battle, true);
        runs.finishBattle();
        expect(runs.run?.stage.kind).toBe("reward");
        vi.unstubAllGlobals();
    });
});

describe("run store 战斗接入", () => {
    it("按契约把房间的水压和整局的生命带进战斗", () => {
        const { runs, battle } = openPage();
        runs.start(SEED);
        enterFirstRoom(runs);
        const stage = runs.run?.stage;
        if (stage?.kind !== "battle") throw new Error("not in battle");
        expect(battle.scene).toBe("battle");
        expect(battle.view?.encounterId).toBe(stage.encounterId);
        expect(battle.view?.player.pressure).toBe(stage.pressure);
        expect(battle.view?.player.hp).toBe(runs.run?.hp);
    });

    it("胜利后带着剩余生命进入奖励，战斗界面关闭", async () => {
        const { runs, battle } = openPage();
        runs.start(SEED);
        enterFirstRoom(runs);
        await playOut(battle, true);
        expect(battle.authoritative?.phase).toBe("won");
        expect(runs.run?.stage.kind).toBe("battle");
        const remaining = battle.authoritative?.player.hp;
        runs.finishBattle();
        expect(battle.scene).toBe("prepare");
        expect(runs.run?.stage.kind).toBe("reward");
        expect(runs.run?.hp).toBe(remaining);
        expect(runs.run?.stats.battlesWon).toBe(1);
    });

    it("战败后结束整局并清除存档", async () => {
        const { runs, battle, scenes } = openPage();
        runs.start(SEED);
        enterFirstRoom(runs);
        await playOut(battle, false);
        runs.finishBattle();
        expect(runs.run?.stage.kind).toBe("lost");
        expect(runs.canContinue).toBe(false);
        expect(savedText()).toBeNull();
        runs.leaveToTitle();
        expect(runs.run).toBeNull();
        expect(scenes.current).toBe("title");
    });

    it("战斗没打完时不能交结果", async () => {
        const { runs, battle } = openPage();
        runs.start(SEED);
        enterFirstRoom(runs);
        await vi.runAllTimersAsync();
        runs.finishBattle();
        expect(battle.scene).toBe("battle");
        expect(runs.run?.stage.kind).toBe("battle");
    });

    it("练习场的战斗不影响整局", async () => {
        const { runs, battle } = openPage();
        runs.start(SEED);
        const before = runs.run;
        void battle.startBattle();
        expect(battle.mode).toBe("practice");
        await playOut(battle, false);
        runs.finishBattle();
        expect(runs.run).toBe(before);
    });
});

describe("run store 通关与提示", () => {
    /** 把存档改到最后一个区域的首领门口。 */
    function atFinalBoss(): RunState {
        const { run } = createRun(RUN_CONTENT, "salvager", SEED);
        const regionIndex = RUN_CONTENT.regions.length - 1;
        const boss = RUN_CONTENT.regions[regionIndex]?.boss;
        const path: string[] = [];
        let current = run.rooms.find((room) => room.floor === 1);
        while (current && current.type !== "boss") {
            path.push(current.id);
            const nextId: string | undefined = current.next[0];
            current = run.rooms.find((room) => room.id === nextId);
        }
        return {
            ...run,
            regionIndex,
            path,
            roomId: path.at(-1) ?? null,
            rooms: run.rooms.map((room) =>
                room.type === "boss" ? { ...room, encounterId: boss } : room
            ),
        };
    }

    it("打赢最后的首领就通关，并清除存档", () => {
        stubSave(serializeRun(atFinalBoss()));
        const { runs } = openPage();
        expect(runs.canContinue).toBe(true);
        runs.resume();
        enterFirstRoom(runs);
        expect(savedText()).not.toBeNull();
        runs.dispatch({ type: "finishBattle", won: true, hp: 20 });
        expect(runs.run?.stage.kind).toBe("won");
        expect(savedText()).toBeNull();
    });

    it("被拒绝的指令变成短暂提示，状态不变", async () => {
        const { runs } = openPage();
        runs.start(SEED);
        const before = runs.run;
        runs.dispatch({ type: "enterRoom", roomId: "nowhere" });
        expect(runs.notices.map((notice) => notice.key)).toEqual(["errors.roomUnreachable"]);
        expect(runs.run).toBe(before);
        await vi.runAllTimersAsync();
        expect(runs.notices).toEqual([]);
    });
});

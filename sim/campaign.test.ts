import { describe, expect, it } from "vitest";
import { RUN_CONTENT } from "../src/content";
import { createRun, runStep } from "../src/engine/run";
import type { MapRoom, RunState } from "../src/engine/run";
import { Dice } from "../src/engine/run/dice";
import { playRun } from "./campaign";
import { chooseRunCommand, ROUTES } from "./runBot";

function atPocket(hp: number): RunState {
    const { run } = createRun(RUN_CONTENT, "salvager", 1);
    const room: MapRoom = { id: "a", floor: 1, lane: "middle", type: "airPocket", next: [] };
    return runStep(RUN_CONTENT, { ...run, hp, rooms: [room] }, { type: "enterRoom", roomId: "a" })
        .run;
}

describe("整局自动对战", () => {
    it("三种路线都能打到有结果，同一种子的记录完全一致", () => {
        for (const route of ROUTES) {
            for (let seed = 1; seed <= 20; seed++) {
                const record = playRun(RUN_CONTENT, "salvager", seed, route);
                expect(record.won).toBe(record.fights.every((fight) => fight.won));
                expect(record.fights.length).toBeGreaterThan(0);
            }
            const first = playRun(RUN_CONTENT, "salvager", 7, route);
            expect(playRun(RUN_CONTENT, "salvager", 7, route)).toEqual(first);
        }
    });

    it("偏深道的策略在深道打的仗比偏浅道的多", () => {
        const deepFights = (route: (typeof ROUTES)[number]) =>
            Array.from({ length: 40 }, (_, seed) => playRun(RUN_CONTENT, "salvager", seed, route))
                .flatMap((record) => record.fights)
                .filter((fight) => fight.lane === "deep").length;
        expect(deepFights("deep")).toBeGreaterThan(deepFights("shallow") * 3);
    });

    it("气穴里血少时休息，血多时强化", () => {
        const choose = (hp: number) =>
            chooseRunCommand(RUN_CONTENT, atPocket(hp), "balanced", new Dice(1)).type;
        expect(choose(20)).toBe("rest");
        expect(choose(60)).toBe("upgradeCard");
    });

    it("奖励里全是低分牌时会跳过", () => {
        const { run } = createRun(RUN_CONTENT, "salvager", 1);
        const rewarded: RunState = {
            ...run,
            deck: Array.from({ length: 40 }, (_, index) => ({ uid: `x${index}`, defId: "winch" })),
            stage: {
                kind: "reward",
                coins: 0,
                relicId: null,
                healed: 0,
                cardChoices: ["winch"],
            },
        };
        expect(chooseRunCommand(RUN_CONTENT, rewarded, "balanced", new Dice(1))).toEqual({
            type: "chooseReward",
            cardId: null,
        });
    });
});

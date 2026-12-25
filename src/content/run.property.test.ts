import { describe, expect, it } from "vitest";
import { createBattle, isGameError } from "../engine";
import {
    availableRooms,
    battleSetupFor,
    canUpgrade,
    createRun,
    parseRun,
    RUN_RULES,
    runStep,
    serializeRun,
} from "../engine/run";
import type { RunCommand, RunState } from "../engine/run";
import { nextRandom } from "../engine/rng";
import { CONTENT, RUN_CONTENT } from "./index";

function deepFreeze<Value>(value: Value): Value {
    if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
        Object.values(value).forEach(deepFreeze);
        Object.freeze(value);
    }
    return value;
}

/** 当前阶段的全部合法指令；战斗用随机的剩余生命代替真打。 */
function legalCommands(run: RunState, random: () => number): RunCommand[] {
    const { stage } = run;
    const removable = run.deck.length > RUN_RULES.minDeckSize ? run.deck : [];
    const upgradable = run.deck.filter((card) => canUpgrade(RUN_CONTENT, card.defId));
    switch (stage.kind) {
        case "map":
            return availableRooms(run).map((room) => ({ type: "enterRoom", roomId: room.id }));
        case "battle": {
            const won = random() < 0.98;
            const hp = won ? Math.max(1, Math.ceil(run.hp * (0.6 + random() * 0.4))) : 0;
            return [{ type: "finishBattle", won, hp }];
        }
        case "reward":
            return [null, ...stage.cardChoices].map((cardId) => ({ type: "chooseReward", cardId }));
        case "merchant": {
            const shelf = (type: "buyCard" | "buyRelic", items: typeof stage.cards) =>
                items.flatMap((item, index): RunCommand[] =>
                    !item.sold && item.price <= run.coins ? [{ type, index }] : []
                );
            const canRemove = !stage.removalUsed && stage.removalPrice <= run.coins;
            return [
                { type: "leaveRoom" },
                ...shelf("buyCard", stage.cards),
                ...shelf("buyRelic", stage.relics),
                ...(canRemove ? removable : []).map((card): RunCommand => ({
                    type: "buyRemoval",
                    cardUid: card.uid,
                })),
            ];
        }
        case "airPocket":
            return [
                { type: "rest" },
                ...upgradable.map((card): RunCommand => ({
                    type: "upgradeCard",
                    cardUid: card.uid,
                })),
            ];
        case "ruin": {
            if (stage.picking !== null) {
                const cards = stage.picking === "remove" ? removable : upgradable;
                return cards.map((card) => ({ type: "pickDeckCard", cardUid: card.uid }));
            }
            if (stage.chosen !== null) return [{ type: "leaveRoom" }];
            return (RUN_CONTENT.ruins[stage.ruinId]?.options ?? [])
                .filter((option) => (option.cost ?? 0) <= run.coins)
                .map((option) => ({ type: "chooseRuinOption", optionId: option.id }));
        }
        case "won":
        case "lost":
            return [];
    }
}

function assertInvariants(run: RunState): void {
    expect(run.hp).toBeGreaterThanOrEqual(run.stage.kind === "lost" ? 0 : 1);
    expect(run.hp).toBeLessThanOrEqual(run.maxHp);
    expect(run.coins).toBeGreaterThanOrEqual(0);
    expect(new Set(run.deck.map((card) => card.uid)).size).toBe(run.deck.length);
    expect(run.deck.length).toBeGreaterThanOrEqual(RUN_RULES.minDeckSize);
    expect(new Set(run.relics).size).toBe(run.relics.length);
    for (const value of [run.hp, run.maxHp, run.coins]) expect(Number.isInteger(value)).toBe(true);
}

describe("整局随机性质", () => {
    it("随机合法指令打完 200 局：不卡死、不变量成立、每步都能存读档，同种子同指令结果深度相等", () => {
        const finished = { won: 0, lost: 0 };
        for (let game = 0; game < 200; game++) {
            let randomState = game * 7919;
            const random = () => {
                const next = nextRandom(randomState);
                randomState = next.state;
                return next.value;
            };
            const commands: RunCommand[] = [];
            let run = deepFreeze(createRun(RUN_CONTENT, "salvager", game).run);
            while (run.stage.kind !== "won" && run.stage.kind !== "lost") {
                const legal = legalCommands(run, random);
                const command = legal[Math.floor(random() * legal.length)];
                if (!command) throw new Error(`第 ${game} 局卡在 ${run.stage.kind}`);
                commands.push(command);
                run = deepFreeze(runStep(RUN_CONTENT, run, command).run);
                assertInvariants(run);
                expect(parseRun(RUN_CONTENT, serializeRun(run))).toEqual(run);
                if (run.stage.kind === "battle") {
                    const setup = battleSetupFor(RUN_CONTENT, run);
                    const { state } = createBattle(CONTENT, setup);
                    expect(state.player).toMatchObject({ hp: run.hp, maxHp: run.maxHp });
                }
                // 3 个区域、每区域 9 层，加上商贩和遗迹里的操作，远用不到这么多步。
                expect(commands.length).toBeLessThan(400);
            }
            finished[run.stage.kind] += 1;

            let replay = createRun(RUN_CONTENT, "salvager", game).run;
            for (const command of commands) replay = runStep(RUN_CONTENT, replay, command).run;
            expect(replay).toEqual(run);
        }
        expect(finished.won).toBeGreaterThan(50);
        expect(finished.lost).toBeGreaterThan(10);
    }, 60000);

    it("任意指令打在任意阶段上，只会成功或抛 GameError，且从不修改传入的 run", () => {
        const probes: RunCommand[] = [
            { type: "enterRoom", roomId: "nope" },
            { type: "finishBattle", won: true, hp: 1 },
            { type: "chooseReward", cardId: null },
            { type: "buyCard", index: -1 },
            { type: "buyRelic", index: 0 },
            { type: "buyRemoval", cardUid: "c1" },
            { type: "rest" },
            { type: "upgradeCard", cardUid: "c1" },
            { type: "chooseRuinOption", optionId: "leave" },
            { type: "pickDeckCard", cardUid: "c1" },
            { type: "leaveRoom" },
        ];
        for (let game = 0; game < 20; game++) {
            let randomState = game;
            const random = () => {
                const next = nextRandom(randomState);
                randomState = next.state;
                return next.value;
            };
            let run = deepFreeze(createRun(RUN_CONTENT, "salvager", game).run);
            while (run.stage.kind !== "won" && run.stage.kind !== "lost") {
                for (const probe of probes) {
                    try {
                        runStep(RUN_CONTENT, run, probe);
                    } catch (error) {
                        expect(isGameError(error), String(error)).toBe(true);
                    }
                }
                const legal = legalCommands(run, random);
                const command = legal[Math.floor(random() * legal.length)];
                if (!command) throw new Error(`第 ${game} 局卡在 ${run.stage.kind}`);
                run = deepFreeze(runStep(RUN_CONTENT, run, command).run);
            }
        }
    }, 60000);
});

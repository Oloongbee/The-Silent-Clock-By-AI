import { describe, expect, it } from "vitest";
import { createBattle, step } from "./battle";
import { isGameError } from "./errors";
import { canPlayCard, previewCardDamage, previewIntent } from "./preview";
import { battle, card, content, end, enemy, play } from "./testkit";
import type { BattleState, Command, ContentDb } from "./types";

const strike = card("strike", [{ kind: "damage", target: "chosen", amount: 10 }]);
const rise = card("rise", [], { pressure: 2 });
const hit = { id: "hit", effects: [{ kind: "damage", target: "player", amount: 5 }] } as const;

describe("爆压", () => {
    it("水压正好等于上限时不爆压", () => {
        const library = content([rise]);
        const state = battle(library, ["rise"]);
        state.player.pressure = 8;
        const { state: after, events } = play(library, state);
        expect(after.player).toMatchObject({ pressure: 10, hp: 60 });
        expect(events.some((event) => event.type === "pressureBurst")).toBe(false);
    });

    it("超过上限时失去 8 点生命（无视缓冲）并回落到 4，这张牌照常结算", () => {
        const library = content([
            card("over", [{ kind: "damage", target: "chosen", amount: 1, highPressureBonus: 9 }], {
                pressure: 3,
            }),
        ]);
        const state = battle(library, ["over"]);
        state.player.pressure = 8;
        state.player.guard = 20;
        const after = play(library, state).state;
        expect(after.player).toMatchObject({ pressure: 4, hp: 52, guard: 20 });
        // 回落到 4 后不再是高压
        expect(enemy(after).hp).toBe(99);
    });

    it("引发爆压的上升触发一次渗漏，回落不再触发", () => {
        const library = content([rise]);
        const state = battle(library, ["rise"]);
        state.player.pressure = 10;
        enemy(state).statuses.leak = 3;
        expect(enemy(play(library, state).state).hp).toBe(97);
    });

    it("爆压杀死玩家、同时渗漏杀光敌人时判败", () => {
        const library = content([rise]);
        const state = battle(library, ["rise"]);
        state.player.pressure = 10;
        state.player.hp = 5;
        enemy(state).hp = 2;
        enemy(state).statuses.leak = 3;
        const { state: after, events } = play(library, state);
        expect(after.phase).toBe("lost");
        expect(events.at(-1)).toEqual({ type: "battleEnded", result: "lost" });
        expect(after.discardPile).toHaveLength(1);
    });
});

describe("胜负", () => {
    it("敌人全灭立即获胜，后续效果不再结算", () => {
        const library = content(
            [
                card("finisher", [
                    { kind: "damage", target: "chosen", amount: 10 },
                    { kind: "guard", target: "self", amount: 9 },
                ]),
            ],
            undefined,
            1,
            10
        );
        const { state, events } = play(library, battle(library, ["finisher"]));
        expect(state.phase).toBe("won");
        expect(state.player.guard).toBe(0);
        expect(events.at(-1)).toEqual({ type: "battleEnded", result: "won" });
    });

    it("玩家死亡立即判败，后面的敌人不再行动，也不开始新回合", () => {
        const library = content([], [hit], 2);
        const state = battle(library);
        state.player.hp = 3;
        const { state: after, events } = end(library, state);
        expect(after.phase).toBe("lost");
        expect(events.filter((event) => event.type === "enemyActed")).toHaveLength(1);
        expect(events.some((event) => event.type === "turnStarted")).toBe(false);
    });
});

describe("回合与牌堆", () => {
    it("开局抽 5 张，气为 3，水压为 0", () => {
        const library = content([]);
        const { state } = createBattle(library, {
            encounterId: "fight",
            deck: Array<string>(8).fill("filler"),
            seed: 1,
        });
        expect(state.hand).toHaveLength(5);
        expect(state.drawPile).toHaveLength(3);
        expect(state.player).toMatchObject({ air: 3, pressure: 0, hp: 60 });
    });

    it("抽牌堆抽空后洗入弃牌堆继续抽", () => {
        const library = content([]);
        const state = battle(library);
        state.drawPile = [{ uid: "a", defId: "filler" }];
        state.discardPile = ["b", "c", "d", "e", "f"].map((uid) => ({ uid, defId: "filler" }));
        const { state: after, events } = end(library, state);
        expect(after.hand).toHaveLength(5);
        expect(after.hand[0]?.uid).toBe("a");
        expect(after.drawPile).toHaveLength(1);
        expect(events).toContainEqual({ type: "pileShuffled", count: 5 });
    });

    it("结算中抽牌触发洗牌时，正在打出的牌不在其中", () => {
        const library = content([card("cycle", [{ kind: "draw", count: 3 }])]);
        const state = battle(library, ["cycle"]);
        state.discardPile = [{ uid: "a", defId: "filler" }];
        const after = play(library, state).state;
        expect(after.hand.map((held) => held.uid)).toEqual(["a"]);
        expect(after.discardPile.map((held) => held.uid)).toEqual(["h0"]);
    });

    it("手牌最多 10 张，多余的牌留在抽牌堆", () => {
        const library = content([card("cycle", [{ kind: "draw", count: 5 }])]);
        const state = battle(library, ["cycle", ...Array<string>(8).fill("filler")]);
        state.drawPile = ["a", "b", "c", "d"].map((uid) => ({ uid, defId: "filler" }));
        const after = play(library, state).state;
        expect(after.hand).toHaveLength(10);
        expect(after.drawPile).toHaveLength(2);
    });

    it("回合结束弃手牌、水压降 2 且不低于 0、清玩家缓冲、补气抽牌", () => {
        const library = content([]);
        const state = battle(library, ["filler"]);
        state.player.pressure = 1;
        state.player.guard = 9;
        state.player.air = 0;
        const after = end(library, state).state;
        expect(after.player).toMatchObject({ pressure: 0, guard: 0, air: 3 });
        expect(after.turn).toBe(2);
    });

    it("敌人砌的缓冲保留到玩家下一回合，并在它下次行动前清空", () => {
        const library = content(
            [],
            [
                { id: "shell", effects: [{ kind: "guard", target: "self", amount: 12 }] },
                { id: "rest", effects: [] },
            ]
        );
        const first = end(library, battle(library)).state;
        expect(enemy(first).guard).toBe(12);
        expect(enemy(end(library, first).state).guard).toBe(0);
    });

    it("敌人招式按表循环", () => {
        const library = content([], [hit, { id: "rest", effects: [] }]);
        const first = end(library, battle(library)).state;
        expect(enemy(first).moveIndex).toBe(1);
        expect(enemy(end(library, first).state).moveIndex).toBe(0);
    });
});

describe("非法指令", () => {
    const library = content([strike, card("costly", [], { cost: 9 })]);

    function expectRejected(state: BattleState, command: Command, key: string): void {
        const snapshot = JSON.stringify(state);
        let caught: unknown;
        try {
            step(library, state, command);
        } catch (error) {
            caught = error;
        }
        expect(isGameError(caught) && caught.messageKey).toBe(key);
        expect(JSON.stringify(state)).toBe(snapshot);
    }

    it("各类非法指令抛出固定的 message key，原 state 不变", () => {
        const state = battle(library, ["strike", "costly"]);
        const playing = (cardUid: string, targetUid?: string): Command => ({
            type: "playCard",
            cardUid,
            targetUid,
        });
        expectRejected(state, playing("nope"), "errors.cardNotInHand");
        expectRejected(state, playing("h1"), "errors.notEnoughAir");
        expectRejected(state, playing("h0"), "errors.targetRequired");
        expectRejected(state, playing("h0", "enemy9"), "errors.invalidTarget");
        enemy(state).hp = 0;
        expectRejected(state, playing("h0", "enemy1"), "errors.invalidTarget");
        state.phase = "won";
        expectRejected(state, playing("h0", "enemy1"), "errors.battleOver");
        expectRejected(state, { type: "endTurn" }, "errors.battleOver");
    });

    it("canPlayCard 只返回阶段、手牌、气三类原因，可打出时返回 null", () => {
        const state = battle(library, ["strike", "costly"]);
        expect(canPlayCard(library, state, "h0")).toBeNull();
        expect(canPlayCard(library, state, "h1")).toBe("errors.notEnoughAir");
        expect(canPlayCard(library, state, "zz")).toBe("errors.cardNotInHand");
        state.phase = "lost";
        expect(canPlayCard(library, state, "h0")).toBe("errors.battleOver");
    });

    it("合法指令也不修改传入的 state", () => {
        const state = battle(library, ["strike"]);
        const snapshot = JSON.stringify(state);
        play(library, state);
        end(library, state);
        expect(JSON.stringify(state)).toBe(snapshot);
    });
});

function dealt(library: ContentDb, state: BattleState): number[] {
    return play(library, state).events.flatMap((event) =>
        event.type === "damaged" && event.source === "attack" ? [event.blocked + event.hpLost] : []
    );
}

describe("预览与实际一致", () => {
    const library = content([
        card("heavy", [{ kind: "damage", target: "chosen", amount: 14, highPressureBonus: 6 }], {
            pressure: 3,
        }),
        card("toll", [{ kind: "damage", target: "chosen", amount: { perPressure: 3 } }], {
            pressure: 2,
        }),
        card("burst", [{ kind: "damage", target: "chosen", amount: 3, times: 3 }]),
        card("guardOnly", [{ kind: "guard", target: "self", amount: 1 }]),
    ]);

    it("卡牌伤害预览在各种水压、锈蚀、裂缝下等于实际结算值", () => {
        for (const defId of ["heavy", "toll", "burst"]) {
            for (let pressure = 0; pressure <= 10; pressure++) {
                const state = battle(library, [defId]);
                state.player.pressure = pressure;
                state.player.statuses.rust = pressure % 3;
                enemy(state).statuses.crack = pressure % 4;
                const preview = previewCardDamage(library, state, "h0", "enemy1");
                expect(dealt(library, state)).toEqual(
                    Array<number>(preview?.times ?? 0).fill(preview?.amount ?? -1)
                );
            }
        }
    });

    it("没有伤害效果时返回 null，缺省目标时不计裂缝", () => {
        const state = battle(library, ["guardOnly", "burst"]);
        enemy(state).statuses.crack = 5;
        expect(previewCardDamage(library, state, "h0")).toBeNull();
        expect(previewCardDamage(library, state, "h1")).toEqual({ amount: 3, times: 3 });
    });

    it("意图预览计入玩家减层和排在前面的敌人施加的裂缝，等于实际伤害", () => {
        const two = content(
            [],
            [
                {
                    id: "mark",
                    effects: [{ kind: "status", target: "player", status: "crack", stacks: 2 }],
                },
                hit,
            ],
            2
        );
        const state = battle(two);
        enemy(state, 1).moveIndex = 1;
        enemy(state, 1).statuses.rust = 1;
        state.player.statuses.crack = 2;
        const intent = previewIntent(two, state, "enemy2");
        expect(intent.attack).toEqual({ amount: 7, times: 1 });
        expect(end(two, state).state.player.hp).toBe(60 - 7);
    });

    it("意图预览列出缓冲、水压和施加给玩家的状态", () => {
        const mixed = content(
            [],
            [
                {
                    id: "chant",
                    effects: [
                        { kind: "guard", target: "self", amount: 10 },
                        { kind: "pressure", amount: 2 },
                        { kind: "status", target: "player", status: "rust", stacks: 1 },
                    ],
                },
            ]
        );
        expect(previewIntent(mixed, battle(mixed), "enemy1")).toEqual({
            enemyUid: "enemy1",
            moveId: "chant",
            guard: 10,
            pressure: 2,
            statuses: [{ status: "rust", stacks: 1 }],
        });
    });
});

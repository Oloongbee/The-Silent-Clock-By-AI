import { describe, expect, it } from "vitest";
import { createBattle } from "./battle";
import { isHighPressure, previewCardDamage, previewIntent } from "./preview";
import { battle, card, content, end, enemy, play } from "./testkit";
import type {
    BattleEvent,
    BattleSetup,
    BattleState,
    CardDef,
    ContentDb,
    Effect,
    MoveDef,
    PassiveDef,
    TriggerPoint,
} from "./types";

const strike = card("strike", [{ kind: "damage", target: "chosen", amount: 10 }]);
const rise = card("rise", [], { pressure: 2 });
const surge: MoveDef = { id: "surge", effects: [{ kind: "pressure", amount: 3 }] };
const hit: MoveDef = { id: "hit", effects: [{ kind: "damage", target: "player", amount: 5 }] };

function guardOn(on: TriggerPoint, amount: number, extra: Partial<PassiveDef> = {}): PassiveDef {
    return {
        id: `${on}Guard`,
        on,
        effects: [{ kind: "guard", target: "self", amount }],
        ...extra,
    };
}

interface Scene {
    cards?: readonly CardDef[];
    moves?: readonly MoveDef[];
    enemies?: number;
    maxHp?: number;
}

function library(passives: readonly PassiveDef[], scene: Scene = {}): ContentDb {
    return content(
        scene.cards ?? [strike, rise],
        scene.moves,
        scene.enemies,
        scene.maxHp,
        passives
    );
}

/** 手牌为 hand、带着 passives 的对局，已跳过开战时的触发。 */
function armed(db: ContentDb, hand: readonly string[]): BattleState {
    const state = battle(db, hand);
    state.player.passives = Object.keys(db.passives).map((defId, index) => ({
        uid: `p${index}`,
        defId,
        timesTriggered: 0,
    }));
    return state;
}

function opening(db: ContentDb, setup: Partial<BattleSetup> = {}) {
    const deck = Array<string>(12).fill("filler");
    return createBattle(db, { encounterId: "fight", deck, seed: 3, ...setup });
}

function triggered(events: readonly BattleEvent[]): string[] {
    return events.flatMap((event) =>
        event.type === "passiveTriggered" ? [event.passive.defId] : []
    );
}

const kinds = (events: readonly BattleEvent[]) => events.map((event) => event.type);

describe("持续效果的触发点", () => {
    it("battleStart 在第一回合抽牌之后触发一次，后续回合不再触发", () => {
        const db = library([guardOn("battleStart", 8)]);
        const { state, events } = opening(db, { passives: ["battleStartGuard"] });
        expect(state.player.guard).toBe(8);
        expect(kinds(events)).toEqual([
            "turnStarted",
            ...Array<string>(5).fill("cardDrawn"),
            "passiveTriggered",
            "guardChanged",
        ]);
        expect(triggered(end(db, state).events)).toEqual([]);
    });

    it("turnStart 在每回合抽牌之后触发，第一回合排在 battleStart 之后", () => {
        const db = library([guardOn("turnStart", 3), guardOn("battleStart", 1)]);
        const first = opening(db, { passives: ["turnStartGuard", "battleStartGuard"] });
        expect(triggered(first.events)).toEqual(["battleStartGuard", "turnStartGuard"]);

        const second = end(db, first.state);
        const order = kinds(second.events);
        expect(triggered(second.events)).toEqual(["turnStartGuard"]);
        expect(order.indexOf("passiveTriggered")).toBeGreaterThan(order.lastIndexOf("cardDrawn"));
        // 缓冲在触发之前已经清空，所以只剩这一次的 3 点。
        expect(second.state.player.guard).toBe(3);
    });

    it("enteredHighPressure 只在水压由低于高压线变为不低于时触发", () => {
        const db = library([guardOn("enteredHighPressure", 4)]);
        const cases = [
            { from: 2, expected: 0 },
            { from: 3, expected: 1 },
            { from: 4, expected: 1 },
            { from: 5, expected: 0 },
        ];
        for (const { from, expected } of cases) {
            const state = armed(db, ["rise"]);
            state.player.pressure = from;
            expect(triggered(play(db, state).events), `从 ${from} 升 2`).toHaveLength(expected);
        }
    });

    it("敌人抬高水压越过高压线同样触发，缓冲能挡住排在后面的敌人", () => {
        const db = library([guardOn("enteredHighPressure", 4)], {
            moves: [surge, hit],
            enemies: 2,
        });
        const state = armed(db, []);
        state.player.pressure = 4;
        enemy(state, 1).moveIndex = 1;
        const after = end(db, state);
        expect(triggered(after.events)).toEqual(["enteredHighPressureGuard"]);
        expect(after.state.player.hp).toBe(60 - 1);
    });

    it("burst 在爆压后触发；同一次上升先越线再爆压时，两者按先后各触发一次", () => {
        const db = library([guardOn("burst", 5), guardOn("enteredHighPressure", 1)], {
            cards: [card("leap", [], { pressure: 9 })],
        });
        const state = armed(db, ["leap"]);
        state.player.pressure = 3;
        const { events, state: after } = play(db, state);
        expect(triggered(events)).toEqual(["enteredHighPressureGuard", "burstGuard"]);
        expect(after.player).toMatchObject({ hp: 52, pressure: 4, guard: 6 });
    });

    it("enemyDefeated 每倒下一个敌人触发一次，且等整个群体伤害结算完", () => {
        const sweep = card("sweep", [
            { kind: "damage", target: "allEnemies", amount: 10 },
            { kind: "draw", count: 0 },
        ]);
        const db = library([guardOn("enemyDefeated", 2)], { cards: [sweep], enemies: 3 });
        const state = armed(db, ["sweep"]);
        enemy(state, 0).hp = 5;
        enemy(state, 1).hp = 5;
        const { events, state: after } = play(db, state);
        expect(after.player.guard).toBe(4);
        const order = kinds(events);
        expect(order.indexOf("passiveTriggered")).toBeGreaterThan(order.lastIndexOf("damaged"));
    });
});

describe("持续效果的结算规则", () => {
    it("由卡牌水压变化引发的触发，先于这张牌自己的效果结算", () => {
        const crackAll: PassiveDef = {
            id: "lens",
            on: "enteredHighPressure",
            effects: [{ kind: "status", target: "allEnemies", status: "crack", stacks: 2 }],
        };
        const db = library([crackAll], {
            cards: [
                card("dive", [{ kind: "damage", target: "chosen", amount: 10 }], { pressure: 3 }),
            ],
        });
        const state = armed(db, ["dive"]);
        state.player.pressure = 3;
        expect(enemy(play(db, state).state).hp).toBe(100 - 12);
    });

    it("limit 限制整场战斗的次数，同一个效果排队多次也不会超过", () => {
        const db = library([guardOn("enemyDefeated", 2, { limit: 2 })], {
            cards: [card("sweep", [{ kind: "damage", target: "allEnemies", amount: 100 }]), strike],
            enemies: 4,
        });
        const state = armed(db, ["sweep"]);
        enemy(state, 3).guard = 9999;
        const after = play(db, state);
        expect(triggered(after.events)).toHaveLength(2);
        expect(after.state.player.passives[0]?.timesTriggered).toBe(2);
    });

    it("条件不满足的持续效果不发事件，也不占用次数", () => {
        const effects: readonly Effect[] = [
            { kind: "guard", target: "self", amount: 4, when: "highPressure" },
        ];
        const db = library([{ id: "spout", on: "turnStart", effects, limit: 1 }]);
        const low = armed(db, []);
        const afterLow = end(db, low);
        expect(triggered(afterLow.events)).toEqual([]);

        afterLow.state.player.pressure = 8;
        const afterHigh = end(db, afterLow.state);
        expect(triggered(afterHigh.events)).toEqual(["spout"]);
        expect(afterHigh.state.player.guard).toBe(4);
    });

    it("持续效果引起的越线、爆压和击杀都不再触发其他持续效果", () => {
        const chain: PassiveDef = {
            id: "chain",
            on: "turnStart",
            effects: [
                { kind: "pressure", amount: 20 },
                { kind: "damage", target: "allEnemies", amount: 5 },
            ],
        };
        const db = library(
            [
                chain,
                guardOn("enteredHighPressure", 1),
                guardOn("burst", 1),
                guardOn("enemyDefeated", 1),
            ],
            { enemies: 2 }
        );
        const state = armed(db, []);
        enemy(state).hp = 3;
        const { events, state: after } = end(db, state);
        expect(kinds(events)).toContain("pressureBurst");
        expect(kinds(events)).toContain("enemyDefeated");
        expect(triggered(events)).toEqual(["chain"]);
        expect(after.player.guard).toBe(0);
    });

    it("战斗已经结束时不再结算排队的持续效果，battleEnded 是最后一个事件", () => {
        const db = library([guardOn("enemyDefeated", 9)], { maxHp: 10 });
        const { events, state } = play(db, armed(db, ["strike"]));
        expect(triggered(events)).toEqual([]);
        expect(state.player.guard).toBe(0);
        expect(events.at(-1)).toEqual({ type: "battleEnded", result: "won" });
    });

    it("持续效果可以结束战斗：出牌、敌人行动、回合开始、开战四条路径都以 battleEnded 收尾", () => {
        const blast = (on: TriggerPoint): PassiveDef => ({
            id: "blast",
            on,
            effects: [{ kind: "damage", target: "allEnemies", amount: 99 }],
        });
        const onEnter = library([blast("enteredHighPressure")], { moves: [surge], maxHp: 20 });
        const ready = (db: ContentDb) => {
            const state = armed(db, ["rise"]);
            state.player.pressure = 4;
            return state;
        };
        const onTurn = library([blast("turnStart")], { maxHp: 20 });
        const onStart = library([blast("battleStart"), guardOn("turnStart", 1)], { maxHp: 20 });
        const results = [
            play(onEnter, ready(onEnter)),
            end(onEnter, ready(onEnter)),
            end(onTurn, armed(onTurn, [])),
            opening(onStart, { passives: ["blast", "turnStartGuard"] }),
        ];
        for (const { state, events } of results) {
            expect(state.phase).toBe("won");
            expect(triggered(events)).toEqual(["blast"]);
            expect(events.at(-1)).toEqual({ type: "battleEnded", result: "won" });
        }
    });

    it("敌人在自己的招式中被持续效果击倒后，不再执行剩余效果", () => {
        const db = library(
            [
                {
                    id: "whistle",
                    on: "enteredHighPressure",
                    effects: [{ kind: "damage", target: "allEnemies", amount: 8 }],
                },
            ],
            { moves: [{ id: "slam", effects: [...surge.effects, ...hit.effects] }], enemies: 2 }
        );
        const state = armed(db, []);
        state.player.pressure = 4;
        enemy(state).hp = 8;
        const after = end(db, state).state;
        expect(enemy(after).hp).toBe(0);
        // 只有第二个敌人打中了玩家。
        expect(after.player.hp).toBe(55);
    });

    it("grantPassive 发出 passiveGranted，从之后的触发开始生效，重复获得各算一份", () => {
        const db = library([guardOn("turnStart", 3)], {
            cards: [card("fit", [{ kind: "grantPassive", passiveId: "turnStartGuard" }])],
        });
        const first = play(db, battle(db, ["fit", "fit"]), 0);
        expect(first.events).toContainEqual({
            type: "passiveGranted",
            passive: { uid: "passive1", defId: "turnStartGuard", timesTriggered: 0 },
        });
        const second = play(db, first.state, 1).state;
        expect(new Set(second.player.passives.map((passive) => passive.uid)).size).toBe(2);
        expect(second.player.guard).toBe(0);
        expect(end(db, second).state.player.guard).toBe(6);
    });

    it("结算不修改传入 state 里的 passives", () => {
        const db = library([guardOn("turnStart", 3)]);
        const state = armed(db, []);
        const snapshot = JSON.stringify(state);
        end(db, state);
        expect(JSON.stringify(state)).toBe(snapshot);
    });
});

describe("战斗参数", () => {
    it("firstBurstLoss 只减免第一次爆压，事件带实际数值", () => {
        const db = library([]);
        const { state } = opening(db, { firstBurstLoss: 4 });
        state.hand = ["h0", "h1"].map((uid) => ({ uid, defId: "rise" }));
        state.player.pressure = 10;
        const first = play(db, state, 0);
        expect(first.events).toContainEqual({ type: "pressureBurst", hpLost: 4 });
        expect(first.events).toContainEqual(
            expect.objectContaining({ type: "damaged", source: "burst", hpLost: 4 })
        );
        expect(first.state.player).toMatchObject({ hp: 56, nextBurstLoss: null });

        first.state.player.pressure = 10;
        const second = play(db, first.state, 1);
        expect(second.events).toContainEqual({ type: "pressureBurst", hpLost: 8 });
        expect(second.state.player.hp).toBe(48);
    });

    it("开战水压不触发越线、爆压和渗漏，也不发水压事件", () => {
        const db = library([guardOn("enteredHighPressure", 1), guardOn("burst", 1)]);
        const { state, events } = opening(db, {
            pressure: 7,
            passives: ["enteredHighPressureGuard", "burstGuard"],
        });
        expect(state.player).toMatchObject({ pressure: 7, hp: 60, guard: 0 });
        expect(kinds(events)).toEqual(["turnStarted", ...Array<string>(5).fill("cardDrawn")]);
    });

    it("高压线、上限、回合下降量都取自 pressureRules，预览与结算一致", () => {
        const heavy = card(
            "heavy",
            [{ kind: "damage", target: "chosen", amount: 10, highPressureBonus: 5 }],
            { pressure: 1 }
        );
        const echo: MoveDef = {
            id: "echo",
            effects: [{ kind: "damage", target: "player", amount: { perPressure: 2 } }],
        };
        const db = library([], { cards: [heavy, rise], moves: [echo] });
        const { state } = opening(db, { pressureRules: { limit: 6, highAt: 3, decayPerTurn: 2 } });
        state.hand = ["heavy", "rise"].map((defId, index) => ({ uid: `h${index}`, defId }));

        state.player.pressure = 2;
        expect(isHighPressure(state)).toBe(false);
        expect(previewCardDamage(db, state, "h0", "enemy1")).toEqual({ amount: 15, times: 1 });
        const struck = play(db, state, 0).state;
        expect(enemy(struck).hp).toBe(85);
        expect(isHighPressure(struck)).toBe(true);

        struck.player.pressure = 5;
        expect(previewIntent(db, struck, "enemy1").attack).toEqual({ amount: 6, times: 1 });
        expect(end(db, struck).state.player).toMatchObject({ hp: 54, pressure: 3 });
        expect(kinds(play(db, struck, 1).events)).toContain("pressureBurst");
    });

    it("缺省参数时使用 RULES 里的数值", () => {
        const { state } = opening(library([]));
        expect(state.player).toMatchObject({
            pressure: 0,
            pressureLimit: 10,
            highPressureAt: 5,
            pressureDecayPerTurn: 1,
            nextBurstLoss: null,
            passives: [],
        });
    });
});

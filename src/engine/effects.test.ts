import { describe, expect, it } from "vitest";
import { battle, card, content, end, enemy, play } from "./testkit";

const strike = card("strike", [{ kind: "damage", target: "chosen", amount: 10 }]);

describe("效果", () => {
    it("伤害先扣目标缓冲，剩余部分扣生命", () => {
        const library = content([strike]);
        const state = battle(library, ["strike"]);
        enemy(state).guard = 4;
        const after = play(library, state).state;
        expect(enemy(after)).toMatchObject({ guard: 0, hp: 94 });
    });

    it("多段伤害逐段结算，目标死亡后停止剩余段数", () => {
        const library = content(
            [card("burst", [{ kind: "damage", target: "chosen", amount: 3, times: 5 }])],
            undefined,
            2,
            5
        );
        const { events } = play(library, battle(library, ["burst"]));
        expect(events.filter((event) => event.type === "damaged")).toHaveLength(2);
        expect(events.filter((event) => event.type === "enemyDefeated")).toHaveLength(1);
    });

    it("群体伤害命中所有存活敌人，跳过阵亡者", () => {
        const library = content(
            [card("sweep", [{ kind: "damage", target: "allEnemies", amount: 6 }])],
            undefined,
            3
        );
        const state = battle(library, ["sweep"]);
        enemy(state, 1).hp = 0;
        const after = play(library, state).state;
        expect(after.enemies.map((foe) => foe.hp)).toEqual([94, 0, 94]);
    });

    it("按水压计算的伤害取结算时的水压，含本牌的水压变化", () => {
        const library = content([
            card("toll", [{ kind: "damage", target: "chosen", amount: { perPressure: 3 } }], {
                pressure: 2,
            }),
        ]);
        const state = battle(library, ["toll"]);
        state.player.pressure = 4;
        expect(enemy(play(library, state).state).hp).toBe(100 - 18);
    });

    it("缓冲、获得气、抽牌分别作用于玩家", () => {
        const library = content([
            card("kit", [
                { kind: "guard", target: "self", amount: 6 },
                { kind: "gainAir", amount: 2 },
                { kind: "draw", count: 1 },
            ]),
        ]);
        const state = battle(library, ["kit"]);
        state.drawPile = [{ uid: "d0", defId: "filler" }];
        const after = play(library, state).state;
        expect(after.player).toMatchObject({ guard: 6, air: 4 });
        expect(after.hand.map((held) => held.uid)).toEqual(["d0"]);
    });

    it("卡牌的 pressure 效果改变玩家水压且不低于 0", () => {
        const library = content([card("calm", [{ kind: "pressure", amount: -9 }])]);
        const state = battle(library, ["calm"]);
        state.player.pressure = 3;
        expect(play(library, state).state.player.pressure).toBe(0);
    });

    it("泄压把水压清零，并按下降点数给缓冲", () => {
        const library = content([card("vent", [{ kind: "ventAll", guardPerPoint: 2 }])]);
        const state = battle(library, ["vent"]);
        state.player.pressure = 7;
        const after = play(library, state).state;
        expect(after.player).toMatchObject({ pressure: 0, guard: 14 });
    });

    it("提高水压上限，带 exhaust 的牌移出本场而不进弃牌堆", () => {
        const library = content([
            card("glass", [{ kind: "raisePressureLimit", amount: 3 }], { exhaust: true }),
        ]);
        const after = play(library, battle(library, ["glass"])).state;
        expect(after.player.pressureLimit).toBe(13);
        expect(after.exhaustPile).toHaveLength(1);
        expect(after.discardPile).toHaveLength(0);
    });
});

describe("高压条款", () => {
    const heavy = card("heavy", [
        { kind: "damage", target: "chosen", amount: 14, highPressureBonus: 6 },
        { kind: "guard", target: "self", amount: 5, when: "highPressure" },
    ]);

    it("水压 4 时不触发，水压 5 时触发加成和带条件的效果", () => {
        const library = content([heavy]);
        const low = battle(library, ["heavy"]);
        low.player.pressure = 4;
        const lowAfter = play(library, low).state;
        expect([enemy(lowAfter).hp, lowAfter.player.guard]).toEqual([86, 0]);

        const high = battle(library, ["heavy"]);
        high.player.pressure = 5;
        const highAfter = play(library, high).state;
        expect([enemy(highAfter).hp, highAfter.player.guard]).toEqual([80, 5]);
    });

    it("以结算到该效果时的水压判断，而不是出牌时", () => {
        const library = content([
            card("dive", [
                { kind: "guard", target: "self", amount: 1, when: "highPressure" },
                { kind: "pressure", amount: 5 },
                { kind: "guard", target: "self", amount: 2, when: "highPressure" },
            ]),
        ]);
        expect(play(library, battle(library, ["dive"])).state.player.guard).toBe(2);
    });
});

describe("状态", () => {
    it("裂缝让每一段攻击多受层数伤害", () => {
        const library = content([
            card("burst", [{ kind: "damage", target: "chosen", amount: 3, times: 3 }]),
        ]);
        const state = battle(library, ["burst"]);
        enemy(state).statuses.crack = 2;
        expect(enemy(play(library, state).state).hp).toBe(100 - 15);
    });

    it("锈蚀让攻击方每次少造成层数伤害，最低为 0", () => {
        const library = content([strike]);
        const state = battle(library, ["strike"]);
        state.player.statuses.rust = 3;
        expect(enemy(play(library, state).state).hp).toBe(93);
        state.player.statuses.rust = 30;
        expect(enemy(play(library, state).state).hp).toBe(100);
    });

    it("渗漏在玩家水压上升时让持有者掉血并无视缓冲", () => {
        const library = content([card("rise", [], { pressure: 2 })]);
        const state = battle(library, ["rise"]);
        enemy(state).statuses.leak = 3;
        enemy(state).guard = 10;
        expect(enemy(play(library, state).state)).toMatchObject({ hp: 97, guard: 10 });
    });

    it("水压下降和不变时不触发渗漏", () => {
        const library = content([card("drop", [], { pressure: -2 }), card("still", [])]);
        const state = battle(library, ["drop", "still"]);
        state.player.pressure = 5;
        enemy(state).statuses.leak = 3;
        const after = play(library, play(library, state, 0).state, 1).state;
        expect(enemy(after).hp).toBe(100);
    });

    it("刺漏类的牌：自身水压上升先结算，不触发本次新加的层数", () => {
        const library = content([
            card("needle", [{ kind: "status", target: "chosen", status: "leak", stacks: 3 }], {
                pressure: 1,
            }),
        ]);
        const after = play(library, battle(library, ["needle"])).state;
        expect(enemy(after)).toMatchObject({ hp: 100, statuses: { leak: 3 } });
    });

    it("敌人招式抬高水压也触发渗漏，招式中途被渗漏杀死则停止后续效果", () => {
        const library = content(
            [],
            [
                {
                    id: "surge",
                    effects: [
                        { kind: "pressure", amount: 2 },
                        { kind: "damage", target: "player", amount: 9 },
                    ],
                },
            ],
            2,
            3
        );
        const state = battle(library);
        enemy(state).statuses.leak = 3;
        enemy(state, 1).moveIndex = 0;
        const after = end(library, state).state;
        expect(enemy(after).hp).toBe(0);
        // 只有第二个敌人打中了玩家
        expect(after.player.hp).toBe(60 - 9);
    });

    it("玩家状态在敌人行动前减层：1 层裂缝对随后的敌人攻击无效", () => {
        const library = content(
            [],
            [{ id: "hit", effects: [{ kind: "damage", target: "player", amount: 5 }] }]
        );
        const state = battle(library);
        state.player.statuses.crack = 2;
        state.player.statuses.rust = 1;
        const after = end(library, state).state;
        expect(after.player.hp).toBe(60 - 6);
        expect(after.player.statuses).toMatchObject({ crack: 1, rust: 0 });
    });

    it("敌人状态在该敌人行动后减层：行动时仍按原层数计算", () => {
        const library = content(
            [],
            [{ id: "hit", effects: [{ kind: "damage", target: "player", amount: 5 }] }]
        );
        const state = battle(library);
        enemy(state).statuses.rust = 2;
        const after = end(library, state).state;
        expect(after.player.hp).toBe(57);
        expect(enemy(after).statuses.rust).toBe(1);
    });

    it("敌人施加给玩家的状态在本次敌人回合不减层", () => {
        const library = content(
            [],
            [
                {
                    id: "dull",
                    effects: [{ kind: "status", target: "player", status: "rust", stacks: 1 }],
                },
            ]
        );
        expect(end(library, battle(library)).state.player.statuses.rust).toBe(1);
    });
});

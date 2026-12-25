import { describe, expect, it } from "vitest";
import { availableRooms, canUpgrade, laneInfo, restHeal, upgradeIdOf } from "./queries";
import { battleSetupFor, createRun, runStep } from "./run";
import { enter, facing, freeze, rejection, runDb } from "./testkit";
import type { DeckCard, MapRoom, RunCommand, RunEvent, RunStage, RunState } from "./types";

const db = runDb();
const act = (run: RunState, command: RunCommand) => runStep(db, run, command);
const win = (run: RunState, hp = run.hp) => act(run, { type: "finishBattle", won: true, hp });

function stageOf<Kind extends RunStage["kind"]>(run: RunState, kind: Kind) {
    if (run.stage.kind !== kind) throw new Error(`expected ${kind}, got ${run.stage.kind}`);
    return run.stage as Extract<RunStage, { kind: Kind }>;
}

const seeds = Array.from({ length: 200 }, (_, index) => index + 1);
const eventOf = <Type extends RunEvent["type"]>(events: readonly RunEvent[], type: Type) =>
    events.filter((event): event is Extract<RunEvent, { type: Type }> => event.type === type);
const cards = (count: number, defId = "strike"): DeckCard[] =>
    Array.from({ length: count }, (_, index) => ({ uid: `x${index}`, defId }));

describe("开局与随机流", () => {
    it("用职业数据建立牌组、生命和初始遗物，停在第一张地图上", () => {
        const { run, events } = createRun(db, "tester", 5);
        expect(run).toMatchObject({ hp: 60, maxHp: 60, coins: 0, relics: ["helmet"], path: [] });
        expect(run.deck.map((card) => card.defId)).toEqual(db.divers.tester?.starterDeck);
        expect(new Set(run.deck.map((card) => card.uid)).size).toBe(run.deck.length);
        expect(events).toEqual([{ type: "regionEntered", regionIndex: 0 }]);
        expect(availableRooms(run).every((room) => room.floor === 1)).toBe(true);
    });

    it("同一种子的开局完全相同，不同种子的地图不同", () => {
        expect(createRun(db, "tester", 9)).toEqual(createRun(db, "tester", 9));
        expect(createRun(db, "tester", 9).run.rooms).not.toEqual(
            createRun(db, "tester", 10).run.rooms
        );
    });

    it("进战斗只推进 battle 流，结算奖励只推进 reward 流", () => {
        const before = facing(db, "battle");
        const fighting = enter(db, before);
        expect(fighting.rng).toEqual({ ...before.rng, battle: fighting.rng.battle });
        expect(fighting.rng.battle).not.toBe(before.rng.battle);
        const rewarded = win(fighting).run;
        expect(rewarded.rng).toEqual({ ...fighting.rng, reward: rewarded.rng.reward });
        expect(rewarded.rng.reward).not.toBe(fighting.rng.reward);
    });
});

describe("进房间", () => {
    it("记录路线和统计，战斗水压取自水道", () => {
        for (const [lane, pressure] of [
            ["shallow", 0],
            ["middle", 2],
            ["deep", 4],
        ] as const) {
            const run = enter(db, facing(db, "battle", { lane, encounterId: "a1" }));
            expect(stageOf(run, "battle")).toMatchObject({ encounterId: "a1", pressure });
            expect(run).toMatchObject({ roomId: "target", path: ["target"] });
            expect(run.stats).toMatchObject({
                roomsVisited: 1,
                deepRooms: lane === "deep" ? 1 : 0,
            });
        }
    });

    it("首领战水压为 0，水道信息不带倍率", () => {
        const run = enter(
            db,
            facing(db, "boss", { floor: 1, lane: "middle", encounterId: "boss1" })
        );
        expect(stageOf(run, "battle").pressure).toBe(0);
        expect(laneInfo("middle", true)).toEqual({ pressure: 0, limitDelta: 0, coinFactor: 1 });
    });

    it("不在地图阶段时没有可进的房间", () => {
        expect(availableRooms(enter(db, facing(db, "airPocket")))).toEqual([]);
    });
});

describe("战斗参数", () => {
    it("遗物、水道和职业参数折算进 BattleSetup，厚垫圈类遗物与深道的上限增减相加", () => {
        const relics = ["helmet", "gasket", "horn"];
        const run = enter(
            db,
            facing(db, "battle", { lane: "deep", encounterId: "a1" }, { relics, hp: 33 })
        );
        expect(battleSetupFor(db, run)).toEqual({
            encounterId: "a1",
            deck: run.deck.map((card) => card.defId),
            seed: stageOf(run, "battle").seed,
            hp: 33,
            maxHp: 60,
            pressure: 4,
            pressureRules: { limit: 10, highAt: 5, decayPerTurn: 1 },
            passives: ["horn"],
            firstBurstLoss: 4,
        });
        expect(battleSetupFor(db, run)).toEqual(battleSetupFor(db, run));
    });

    it("只有深道降低水压上限，首领战即使标在深道也不降", () => {
        const limitIn = (type: "battle" | "boss", lane: MapRoom["lane"]) => {
            const room = { floor: 1, lane, encounterId: "a1" };
            const run = enter(db, facing(db, type, room, { relics: [] }));
            return battleSetupFor(db, run).pressureRules?.limit;
        };
        expect(limitIn("battle", "shallow")).toBe(10);
        expect(limitIn("battle", "middle")).toBe(10);
        expect(limitIn("battle", "deep")).toBe(8);
        expect(limitIn("boss", "deep")).toBe(10);
    });

    it("没有相关遗物时不带 firstBurstLoss", () => {
        const run = enter(db, facing(db, "battle", { encounterId: "a1" }, { relics: [] }));
        expect(battleSetupFor(db, run)).not.toHaveProperty("firstBurstLoss");
    });
});

describe("战斗结束", () => {
    const fight = (room: Partial<MapRoom>, run: Partial<RunState> = {}) =>
        enter(db, facing(db, room.type ?? "battle", { encounterId: "a1", ...room }, run));

    it("失败进入 lost，生命归零", () => {
        const { run, events } = act(fight({}), { type: "finishBattle", won: false, hp: 0 });
        expect(run).toMatchObject({ hp: 0, stage: { kind: "lost" } });
        expect(events.at(-1)).toEqual({ type: "runEnded", won: false });
    });

    it("铜币按水道倍率取整后入账，深道遗物的加成只在深道生效", () => {
        const ranges = { shallow: [14, 20], middle: [18, 25], deep: [21 + 12, 30 + 12] } as const;
        for (const [lane, [min, max]] of Object.entries(ranges)) {
            for (const reward of seeds) {
                const base = fight({ lane: lane as MapRoom["lane"] }, { relics: ["logbook"] });
                const { run } = win({ ...base, rng: { ...base.rng, reward } });
                const { coins } = stageOf(run, "reward");
                expect(run.coins).toBe(coins);
                expect(Number.isInteger(coins)).toBe(true);
                expect(coins).toBeGreaterThanOrEqual(min);
                expect(coins).toBeLessThanOrEqual(max);
            }
        }
    });

    it("战后回复不超过上限，healed 为实际回复量", () => {
        const base = fight({}, { relics: ["charm"] });
        const partial = win(base, 58).run;
        expect([partial.hp, stageOf(partial, "reward").healed]).toEqual([60, 2]);
        const full = win(base, 30).run;
        expect([full.hp, stageOf(full, "reward").healed]).toEqual([34, 4]);
    });

    it("普通战斗不给遗物；强敌给一件未拥有的，且不会是任何职业的初始遗物", () => {
        expect(stageOf(win(fight({})).run, "reward").relicId).toBeNull();
        const gained = new Set<string>();
        for (const reward of seeds) {
            const base = fight({ type: "elite" }, { relics: ["helmet", "horn"] });
            const { run } = win({ ...base, rng: { ...base.rng, reward } });
            const { relicId } = stageOf(run, "reward");
            gained.add(relicId ?? "");
            expect(run.relics).toEqual(["helmet", "horn", relicId]);
            expect(run.stats).toMatchObject({ battlesWon: 1, elitesWon: 1 });
        }
        expect([...gained].sort()).toEqual(["charm", "gasket", "heart", "logbook", "token"]);
    });

    it("遗物全部拿完后 relicId 为 null", () => {
        const relics = Object.keys(db.relics).filter((relicId) => relicId !== "fork");
        const { run } = win(fight({ type: "elite" }, { relics }));
        expect(stageOf(run, "reward").relicId).toBeNull();
        expect(run.relics).toEqual(relics);
    });

    it("获得时加最大生命的遗物同时回复相同数值", () => {
        const relics = Object.keys(db.relics).filter((id) => id !== "fork" && id !== "heart");
        const { run } = win(fight({ type: "elite" }, { relics }), 20);
        expect(stageOf(run, "reward").relicId).toBe("heart");
        // 其中 4 点来自战后回复。
        expect(run).toMatchObject({ hp: 34, maxHp: 70 });
    });
});

describe("选牌奖励", () => {
    const pool = db.divers.tester?.cardPool ?? [];
    const rarityOf = (defId: string) => db.battle.cards[defId]?.rarity;
    const choicesFor = (room: Partial<MapRoom>) =>
        seeds.map((reward) => {
            const base = enter(
                db,
                facing(db, room.type ?? "battle", { encounterId: "a1", ...room })
            );
            const { run } = win({ ...base, rng: { ...base.rng, reward } });
            return stageOf(run, "reward").cardChoices;
        });

    it("浅道和中道 3 张、深道 4 张且至少一张稀有；互不重复，都来自牌池", () => {
        for (const [lane, count] of [
            ["shallow", 3],
            ["middle", 3],
            ["deep", 4],
        ] as const) {
            for (const choices of choicesFor({ lane })) {
                expect(choices).toHaveLength(count);
                expect(new Set(choices).size).toBe(count);
                expect(choices.every((defId) => pool.includes(defId))).toBe(true);
                if (lane === "deep") expect(choices.map(rarityOf)).toContain("rare");
            }
        }
    });

    it("稀有度按权重分布：普通最多，稀有最少但会出现", () => {
        const all = choicesFor({ lane: "shallow" }).flat().map(rarityOf);
        const count = (rarity: string) => all.filter((value) => value === rarity).length;
        expect(count("common")).toBeGreaterThan(count("uncommon"));
        expect(count("uncommon")).toBeGreaterThan(count("rare"));
        expect(count("rare")).toBeGreaterThan(0);
    });

    it("首领奖励全部为稀有", () => {
        for (const choices of choicesFor({ type: "boss", encounterId: "boss1" })) {
            expect(choices.map(rarityOf)).toEqual(["rare", "rare", "rare"]);
        }
    });

    it("选中的牌以新 uid 加入牌组并回到地图；不拿则牌组不变", () => {
        const { run } = win(enter(db, facing(db, "battle", { encounterId: "a1" })));
        const [cardId = ""] = stageOf(run, "reward").cardChoices;
        const taken = act(run, { type: "chooseReward", cardId });
        expect(taken.run.stage).toEqual({ kind: "map" });
        expect(taken.run.deck.at(-1)).toEqual({ uid: "c9", defId: cardId });
        expect(taken.run.nextCardUid).toBe(10);
        expect(act(run, { type: "chooseReward", cardId: null }).run.deck).toEqual(run.deck);
    });
});

describe("首领与区域切换", () => {
    const beforeBoss = (regionIndex: number, hp: number) => {
        const room = { encounterId: `boss${regionIndex + 1}` };
        return enter(db, facing(db, "boss", room, { regionIndex, hp }));
    };

    it("前两个首领胜利后回复一半已损失生命、给遗物，选牌后进入下一区域的新地图", () => {
        for (const regionIndex of [0, 1]) {
            const { run } = win(beforeBoss(regionIndex, 40), 20);
            const reward = stageOf(run, "reward");
            expect(reward).toMatchObject({ coins: 60, healed: 20 });
            expect(run.relics).toContain(reward.relicId);

            const next = act(run, { type: "chooseReward", cardId: null });
            expect(next.run).toMatchObject({
                regionIndex: regionIndex + 1,
                roomId: null,
                path: [],
                stage: { kind: "map" },
            });
            expect(next.run.rooms.at(-1)?.encounterId).toBe(`boss${regionIndex + 2}`);
            expect(eventOf(next.events, "regionEntered")).toEqual([
                { type: "regionEntered", regionIndex: regionIndex + 1 },
            ]);
        }
    });

    it("第三个首领胜利直接通关，之后任何指令都是阶段错误", () => {
        const { run, events } = win(beforeBoss(2, 40), 20);
        expect(run).toMatchObject({ hp: 20, stage: { kind: "won" } });
        expect(events.at(-1)).toEqual({ type: "runEnded", won: true });
        expect(rejection(db, run, { type: "leaveRoom" })).toBe("errors.wrongStage");
    });

    it("下一区域优先安排没去过的遗迹", () => {
        const visited = "vault";
        const room: MapRoom = {
            id: "ruinRoom",
            floor: 1,
            lane: "middle",
            type: "ruin",
            next: ["bossRoom"],
            ruinId: visited,
        };
        const boss: MapRoom = { ...room, id: "bossRoom", floor: 2, type: "boss", next: [] };
        for (const seed of seeds.slice(0, 30)) {
            const run: RunState = {
                ...createRun(db, "tester", seed).run,
                rooms: [room, { ...boss, ruinId: undefined, encounterId: "boss1" }],
                roomId: "bossRoom",
                path: ["ruinRoom", "bossRoom"],
                stage: { kind: "reward", coins: 0, relicId: null, healed: 0, cardChoices: [] },
            };
            const next = act(run, { type: "chooseReward", cardId: null }).run;
            const ruins = next.rooms.flatMap((other) => other.ruinId ?? []);
            expect(new Set(ruins.slice(0, 2)).has(visited), `种子 ${seed}`).toBe(false);
        }
    });
});

describe("商贩", () => {
    const visit = (run: Partial<RunState> = {}) =>
        enter(db, facing(db, "merchant", {}, { coins: 500, ...run }));

    it("摆 5 张不重复的牌和 2 件未拥有的遗物，价格在基准上下一成内", () => {
        const base = { common: 40, uncommon: 60, rare: 90, starter: 0 };
        for (const reward of seeds) {
            const run = facing(db, "merchant", {}, { coins: 0 });
            const stage = stageOf(enter(db, { ...run, rng: { ...run.rng, reward } }), "merchant");
            expect(new Set(stage.cards.map((item) => item.id)).size).toBe(5);
            expect(new Set(stage.relics.map((item) => item.id)).size).toBe(2);
            for (const item of stage.cards) {
                const price = base[db.battle.cards[item.id]?.rarity ?? "starter"];
                expect(Math.abs(item.price - price)).toBeLessThanOrEqual(price * 0.1 + 0.5);
            }
            for (const item of stage.relics) {
                expect(["helmet", "fork"]).not.toContain(item.id);
                expect(Math.abs(item.price - 110)).toBeLessThanOrEqual(11.5);
            }
        }
    });

    it("买牌和买遗物：扣款、标记已售出，仍留在商贩处", () => {
        const start = visit();
        const { cards: shelf, relics } = stageOf(start, "merchant");
        const card = act(start, { type: "buyCard", index: 1 }).run;
        expect(card.coins).toBe(500 - (shelf[1]?.price ?? 0));
        expect(card.deck.at(-1)?.defId).toBe(shelf[1]?.id);
        const relic = act(card, { type: "buyRelic", index: 0 }).run;
        expect(relic.coins).toBe(card.coins - (relics[0]?.price ?? 0));
        expect(relic.relics.at(-1)).toBe(relics[0]?.id);
        const after = stageOf(relic, "merchant");
        expect(after.cards.map((item) => item.sold)).toEqual([false, true, false, false, false]);
        expect(after.relics.map((item) => item.sold)).toEqual([true, false]);
    });

    it("移除牌每次来访限一次，之后来访涨价；折扣遗物影响所有价格", () => {
        const start = visit();
        expect(stageOf(start, "merchant").removalPrice).toBe(50);
        const removed = act(start, { type: "buyRemoval", cardUid: "c1" }).run;
        expect(removed.deck.some((card) => card.uid === "c1")).toBe(false);
        expect(removed).toMatchObject({ coins: 450, removalsBought: 1 });
        expect(rejection(db, removed, { type: "buyRemoval", cardUid: "c2" })).toBe(
            "errors.alreadySold"
        );
        expect(stageOf(visit({ removalsBought: 1 }), "merchant").removalPrice).toBe(70);

        const cheap = stageOf(visit({ relics: ["token"] }), "merchant");
        expect(cheap.removalPrice).toBe(25);
        expect(Math.max(...cheap.relics.map((item) => item.price))).toBeLessThanOrEqual(61);
    });

    it("没有未拥有的遗物时货架为空，离开后回到地图", () => {
        const run = visit({ relics: Object.keys(db.relics) });
        expect(stageOf(run, "merchant").relics).toEqual([]);
        expect(act(run, { type: "leaveRoom" }).run.stage).toEqual({ kind: "map" });
    });
});

describe("气穴与强化", () => {
    const pocket = (run: Partial<RunState> = {}) => enter(db, facing(db, "airPocket", {}, run));

    it("休息回复 30% 最大生命且不超过上限，然后回到地图", () => {
        const low = pocket({ hp: 20 });
        expect(restHeal(low)).toBe(18);
        expect(act(low, { type: "rest" }).run).toMatchObject({ hp: 38, stage: { kind: "map" } });
        expect(act(pocket({ hp: 55 }), { type: "rest" }).run.hp).toBe(60);
        expect(act(pocket(), { type: "rest" }).events).toEqual([]);
    });

    it("强化保留 uid 和位置、换成强化版 id，然后回到地图", () => {
        const { run, events } = act(pocket(), { type: "upgradeCard", cardUid: "c2" });
        expect(run.deck[1]).toEqual({ uid: "c2", defId: "strikePlus" });
        expect(run.stage).toEqual({ kind: "map" });
        expect(eventOf(events, "cardUpgraded")).toEqual([
            {
                type: "cardUpgraded",
                from: { uid: "c2", defId: "strike" },
                to: { uid: "c2", defId: "strikePlus" },
            },
        ]);
    });

    it("强化版和没有强化条目的牌都不能再强化", () => {
        expect(upgradeIdOf(db, "strike")).toBe("strikePlus");
        for (const defId of ["strikePlus", "plain", "nope"]) {
            expect(canUpgrade(db, defId), defId).toBe(false);
        }
    });
});

describe("遗迹", () => {
    const explore = (ruinId: string, run: Partial<RunState> = {}) =>
        enter(db, facing(db, "ruin", { ruinId }, run));
    const choose = (run: RunState, optionId: string) =>
        act(run, { type: "chooseRuinOption", optionId });

    it("扣血最低留 1 点，铜币入账；结算后停在原地等离开", () => {
        const { run } = choose(explore("vault", { hp: 3 }), "pry");
        expect(run).toMatchObject({ hp: 1, coins: 60 });
        expect(run.stage).toEqual({ kind: "ruin", ruinId: "vault", chosen: "pry", picking: null });
        expect(act(run, { type: "leaveRoom" }).run.stage).toEqual({ kind: "map" });
    });

    it("先扣费用再结算，之后等待选牌；选完可以离开", () => {
        const { run } = choose(explore("forge", { coins: 10 }), "remove");
        expect(run).toMatchObject({ coins: 0, hp: 55 });
        expect(stageOf(run, "ruin").picking).toBe("remove");
        expect(rejection(db, run, { type: "leaveRoom" })).toBe("errors.wrongStage");
        const removed = act(run, { type: "pickDeckCard", cardUid: "c3" }).run;
        expect(removed.deck).toHaveLength(7);
        expect(stageOf(removed, "ruin").picking).toBeNull();
        expect(act(removed, { type: "leaveRoom" }).run.stage).toEqual({ kind: "map" });
    });

    it("强化选牌把选中的牌换成强化版", () => {
        const { run } = choose(explore("forge"), "upgrade");
        const upgraded = act(run, { type: "pickDeckCard", cardUid: "c6" }).run;
        expect(upgraded.deck.find((card) => card.uid === "c6")?.defId).toBe("guardPlus");
    });

    it("没有可强化的牌，或牌组只剩 5 张时，跳过选牌而不卡住", () => {
        const maxed = choose(explore("forge", { deck: cards(6, "strikePlus") }), "upgrade").run;
        const small = choose(explore("forge", { deck: cards(5), coins: 10 }), "remove").run;
        for (const run of [maxed, small]) {
            expect(stageOf(run, "ruin").picking).toBeNull();
            expect(act(run, { type: "leaveRoom" }).run.stage).toEqual({ kind: "map" });
        }
    });

    it("随机强化不重复选同一张，可强化的不够时有几张算几张", () => {
        const { run, events } = choose(explore("forge"), "random");
        expect(new Set(eventOf(events, "cardUpgraded").map((event) => event.to.uid)).size).toBe(2);
        expect(run.deck.filter((card) => card.defId.endsWith("Plus"))).toHaveLength(2);
        const deck = [...cards(5, "plain"), { uid: "only", defId: "strike" }];
        expect(
            eventOf(choose(explore("forge", { deck }), "random").events, "cardUpgraded")
        ).toHaveLength(1);
    });

    it("减最大生命时当前生命不超过上限，加最大生命时当前生命不变", () => {
        // 先拥有 heart，免得随机到它又把上限加回来。
        const relics = ["heart"];
        const full = choose(explore("grave", { relics }), "take").run;
        expect(full).toMatchObject({ maxHp: 54, hp: 54 });
        const hurt = choose(explore("grave", { relics, hp: 30 }), "take").run;
        expect(hurt).toMatchObject({ maxHp: 54, hp: 30 });
        expect(choose(explore("grave", { hp: 30 }), "mend").run).toMatchObject({
            maxHp: 64,
            hp: 30,
        });
    });

    it("给指定稀有度的牌和未拥有的遗物；遗物拿完时不给", () => {
        const { run } = choose(explore("grave"), "trunk");
        expect(db.battle.cards[run.deck.at(-1)?.defId ?? ""]?.rarity).toBe("uncommon");
        const all = Object.keys(db.relics);
        expect(choose(explore("grave", { relics: all }), "take").run.relics).toEqual(all);
    });
});

describe("非法指令抛出固定的 message key，原 run 不变", () => {
    const map = facing(db, "battle", { encounterId: "a1" });
    const fighting = enter(db, map);
    const reward = win(fighting).run;
    const poor = enter(db, facing(db, "merchant"));
    const rich = enter(db, facing(db, "merchant", {}, { coins: 999 }));
    const small = enter(db, facing(db, "merchant", {}, { coins: 999, deck: cards(5) }));
    const soldOut = act(act(rich, { type: "buyCard", index: 0 }).run, {
        type: "buyRelic",
        index: 0,
    }).run;
    const pocket = enter(db, facing(db, "airPocket"));
    const ruin = enter(db, facing(db, "ruin", { ruinId: "forge" }, { coins: 5 }));
    const picking = act(ruin, { type: "chooseRuinOption", optionId: "upgrade" }).run;
    const lost = act(fighting, { type: "finishBattle", won: false, hp: 0 }).run;

    const cases: readonly [string, RunState, RunCommand, string][] = [
        ["战斗中进房间", fighting, { type: "enterRoom", roomId: "after" }, "errors.wrongStage"],
        ["在地图上结算战斗", map, { type: "finishBattle", won: true, hp: 9 }, "errors.wrongStage"],
        ["在地图上选奖励", map, { type: "chooseReward", cardId: null }, "errors.wrongStage"],
        ["在地图上买牌", map, { type: "buyCard", index: 0 }, "errors.wrongStage"],
        ["在地图上买遗物", map, { type: "buyRelic", index: 0 }, "errors.wrongStage"],
        ["在地图上移除牌", map, { type: "buyRemoval", cardUid: "c1" }, "errors.wrongStage"],
        ["在地图上休息", map, { type: "rest" }, "errors.wrongStage"],
        ["在商贩处强化", rich, { type: "upgradeCard", cardUid: "c1" }, "errors.wrongStage"],
        ["在气穴选遗迹", pocket, { type: "chooseRuinOption", optionId: "x" }, "errors.wrongStage"],
        ["遗迹还没选就选牌", ruin, { type: "pickDeckCard", cardUid: "c1" }, "errors.wrongStage"],
        [
            "遗迹选过再选",
            picking,
            { type: "chooseRuinOption", optionId: "random" },
            "errors.wrongStage",
        ],
        ["遗迹还没选就离开", ruin, { type: "leaveRoom" }, "errors.wrongStage"],
        ["离开气穴", pocket, { type: "leaveRoom" }, "errors.wrongStage"],
        ["失败后继续", lost, { type: "enterRoom", roomId: "after" }, "errors.wrongStage"],
        ["去不相连的房间", map, { type: "enterRoom", roomId: "after" }, "errors.roomUnreachable"],
        ["去不存在的房间", map, { type: "enterRoom", roomId: "nope" }, "errors.roomUnreachable"],
        ["钱不够买牌", poor, { type: "buyCard", index: 0 }, "errors.notEnoughCoins"],
        ["钱不够买遗物", poor, { type: "buyRelic", index: 0 }, "errors.notEnoughCoins"],
        ["钱不够移除", poor, { type: "buyRemoval", cardUid: "c1" }, "errors.notEnoughCoins"],
        [
            "钱不够付遗迹费用",
            ruin,
            { type: "chooseRuinOption", optionId: "remove" },
            "errors.notEnoughCoins",
        ],
        ["重复买同一张牌", soldOut, { type: "buyCard", index: 0 }, "errors.alreadySold"],
        ["重复买同一件遗物", soldOut, { type: "buyRelic", index: 0 }, "errors.alreadySold"],
        [
            "强化没有强化版的牌",
            pocket,
            { type: "upgradeCard", cardUid: "c8" },
            "errors.cannotUpgrade",
        ],
        [
            "遗迹里强化没有强化版的牌",
            picking,
            { type: "pickDeckCard", cardUid: "c8" },
            "errors.cannotUpgrade",
        ],
        [
            "牌组只剩 5 张时移除",
            small,
            { type: "buyRemoval", cardUid: "x0" },
            "errors.cannotRemove",
        ],
        ["移除不在牌组里的牌", rich, { type: "buyRemoval", cardUid: "zz" }, "errors.cardNotInDeck"],
        [
            "强化不在牌组里的牌",
            pocket,
            { type: "upgradeCard", cardUid: "zz" },
            "errors.cardNotInDeck",
        ],
        [
            "遗迹里选不在牌组里的牌",
            picking,
            { type: "pickDeckCard", cardUid: "zz" },
            "errors.cardNotInDeck",
        ],
        [
            "选奖励里没有的牌",
            reward,
            { type: "chooseReward", cardId: "strike" },
            "errors.invalidOption",
        ],
        ["买不存在的货位", rich, { type: "buyCard", index: 9 }, "errors.invalidOption"],
        [
            "遗迹里没有的选项",
            ruin,
            { type: "chooseRuinOption", optionId: "zz" },
            "errors.invalidOption",
        ],
        [
            "胜利却没有剩余生命",
            fighting,
            { type: "finishBattle", won: true, hp: 0 },
            "errors.invalidOption",
        ],
    ];

    it.each(cases)("%s", (_, run, command, key) => {
        expect(rejection(db, freeze(run), command)).toBe(key);
    });

    it("不在战斗阶段时不能取战斗参数", () => {
        expect(() => battleSetupFor(db, map)).toThrow("errors.wrongStage");
    });
});

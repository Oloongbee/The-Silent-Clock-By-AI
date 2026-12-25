import { describe, expect, it } from "vitest";
import { runStep } from "./run";
import { migrateRun, parseRun, SAVE_VERSION, serializeRun } from "./save";
import { enter, facing, runDb } from "./testkit";
import type { RunState } from "./types";

const db = runDb();
const map = facing(db, "battle", { encounterId: "a1" });
const fighting = enter(db, map);
const reward = runStep(db, fighting, { type: "finishBattle", won: true, hp: 30 }).run;
const ruin = enter(db, facing(db, "ruin", { ruinId: "forge" }));

const stages: Record<string, RunState> = {
    地图: map,
    战斗: fighting,
    奖励: reward,
    商贩: enter(db, facing(db, "merchant")),
    气穴: enter(db, facing(db, "airPocket")),
    遗迹: ruin,
    遗迹选牌: runStep(db, ruin, { type: "chooseRuinOption", optionId: "upgrade" }).run,
    失败: runStep(db, fighting, { type: "finishBattle", won: false, hp: 0 }).run,
};

interface RawRun {
    deck: [object];
    rooms: [object];
    stage: object;
}

/** 改动存档里的 run 之后重新读取。 */
function tampered(run: RunState, change: (raw: RawRun) => void) {
    const save = JSON.parse(serializeRun(run)) as { run: RawRun };
    change(save.run);
    return parseRun(db, JSON.stringify(save));
}

describe("存档", () => {
    it.each(Object.entries(stages))("%s 阶段往返后深度相等", (_, run) => {
        expect(parseRun(db, serializeRun(run))).toEqual(run);
    });

    it("格式为 { version, run }", () => {
        expect(JSON.parse(serializeRun(map))).toEqual({
            version: SAVE_VERSION,
            run: JSON.parse(JSON.stringify(map)),
        });
    });

    it("不是合法 JSON、缺少字段或版本更新时返回 null", () => {
        const run = JSON.parse(serializeRun(map)).run;
        const broken = [
            "",
            "{",
            "null",
            "[]",
            "42",
            JSON.stringify({ run }),
            JSON.stringify({ version: SAVE_VERSION }),
            JSON.stringify({ version: SAVE_VERSION + 1, run }),
            JSON.stringify({ version: 0, run }),
            JSON.stringify({ version: "1", run }),
            serializeRun(map).slice(0, -20),
        ];
        for (const text of broken) expect(parseRun(db, text), text.slice(0, 40)).toBeNull();
    });

    it("引用不存在的 id 时返回 null", () => {
        const cases: [string, RunState, (raw: RawRun) => void][] = [
            ["职业", map, (raw) => Object.assign(raw, { diverId: "nobody" })],
            ["原型链上的键", map, (raw) => Object.assign(raw, { diverId: "constructor" })],
            ["卡牌", map, (raw) => Object.assign(raw.deck[0], { defId: "nope" })],
            ["遗物", map, (raw) => Object.assign(raw, { relics: ["nope"] })],
            ["区域", map, (raw) => Object.assign(raw, { regionIndex: 3 })],
            ["房间里的遭遇", map, (raw) => Object.assign(raw.rooms[0], { encounterId: "nope" })],
            ["连线目标", map, (raw) => Object.assign(raw.rooms[0], { next: ["nope"] })],
            ["当前房间", fighting, (raw) => Object.assign(raw, { roomId: "nope" })],
            ["阶段里的遭遇", fighting, (raw) => Object.assign(raw.stage, { encounterId: "x" })],
            ["奖励里的牌", reward, (raw) => Object.assign(raw.stage, { cardChoices: ["x"] })],
            ["遗迹", ruin, (raw) => Object.assign(raw.stage, { ruinId: "constructor" })],
            ["遗迹选项", ruin, (raw) => Object.assign(raw.stage, { chosen: "x" })],
        ];
        for (const [label, run, change] of cases) expect(tampered(run, change), label).toBeNull();
    });

    it("数值越界或互相矛盾时返回 null", () => {
        const cases: [string, RunState, object][] = [
            ["生命超过上限", map, { hp: 61 }],
            ["活着但生命为 0", map, { hp: 0 }],
            ["铜币为负", map, { coins: -1 }],
            ["铜币不是整数", map, { coins: 1.5 }],
            ["随机流缺一条", map, { rng: { battle: 1, map: 1 } }],
            ["牌组为空", map, { deck: [] }],
            ["uid 重复", map, { deck: [map.deck[0], map.deck[0]] }],
            ["下一个 uid 已被占用", map, { nextCardUid: 3 }],
            ["遗物重复", map, { relics: ["horn", "horn"] }],
            ["阶段与房间类型不符", fighting, { stage: { kind: "airPocket" } }],
            ["不认识的阶段", map, { stage: { kind: "dream" } }],
            ["不在房间里却在战斗", fighting, { roomId: null, path: [] }],
            ["路线没有从第 1 层开始", fighting, { roomId: "after", path: ["after"] }],
            ["地图为空", map, { rooms: [] }],
        ];
        for (const [label, run, change] of cases) {
            expect(
                tampered(run, (raw) => Object.assign(raw, change)),
                label
            ).toBeNull();
        }
    });

    it("按版本逐级迁移，缺少某一级时放弃", () => {
        const migrations = {
            1: (run: unknown) => `${String(run)}→2`,
            2: (run: unknown) => `${String(run)}→3`,
        };
        expect(migrateRun("1", 1, 3, migrations)).toBe("1→2→3");
        expect(migrateRun("2", 2, 3, migrations)).toBe("2→3");
        expect(migrateRun("3", 3, 3, migrations)).toBe("3");
        expect(migrateRun("1", 1, 4, migrations)).toBeUndefined();
        expect(migrateRun("9", 9, 3, migrations)).toBeUndefined();
    });
});

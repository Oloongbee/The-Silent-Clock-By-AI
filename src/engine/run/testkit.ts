/** 整局单测用的最小假内容，以及直接走到某类房间的辅助函数。 */
import { isGameError } from "../errors";
import { card } from "../testkit";
import type { CardRarity, EncounterDef } from "../types";
import { createRun, runStep } from "./run";
import type { MapRoom, RoomType, RunCommand, RunDb, RunState } from "./types";

const REGIONS = [1, 2, 3];
const COMMON = ["c1", "c2", "c3", "c4", "c5", "c6"];
const UNCOMMON = ["u1", "u2", "u3"];
const RARE = ["r1", "r2", "r3", "r4"];

function cards() {
    const base = (ids: readonly string[], rarity: CardRarity) =>
        ids.map((defId) => card(defId, [], { rarity }));
    const all = [
        ...base(["strike", "guard", "plain"], "starter"),
        ...base(COMMON, "common"),
        ...base(UNCOMMON, "uncommon"),
        ...base(RARE, "rare"),
    ];
    const upgraded = all
        .filter((def) => def.id !== "plain")
        .map((def) => ({ ...def, id: `${def.id}Plus`, upgradeOf: def.id }));
    return Object.fromEntries([...all, ...upgraded].map((def) => [def.id, def]));
}

function encounters(): Record<string, EncounterDef> {
    const ids = REGIONS.flatMap((region) => [
        ...["a", "b", "c", "d"].map((name) => `${name}${region}`),
        `elite${region}`,
        `boss${region}`,
    ]);
    return Object.fromEntries(ids.map((id) => [id, { id, enemies: ["dummy"] }]));
}

/** plain 没有强化版。 */
export function runDb(): RunDb {
    return {
        battle: {
            passives: {
                horn: { id: "horn", on: "battleStart", effects: [{ kind: "gainAir", amount: 1 }] },
            },
            cards: cards(),
            enemies: { dummy: { id: "dummy", maxHp: 10, moves: [{ id: "wait", effects: [] }] } },
            encounters: encounters(),
        },
        divers: {
            tester: {
                id: "tester",
                maxHp: 60,
                pressure: { limit: 10, highAt: 5, decayPerTurn: 1 },
                starterDeck: [...Array<string>(5).fill("strike"), "guard", "guard", "plain"],
                cardPool: [...COMMON, ...UNCOMMON, ...RARE],
                starterRelic: "helmet",
            },
            other: {
                id: "other",
                maxHp: 50,
                pressure: { limit: 8, highAt: 4, decayPerTurn: 1 },
                starterDeck: ["strike"],
                cardPool: COMMON,
                starterRelic: "fork",
            },
        },
        regions: REGIONS.map((region) => ({
            id: `region${region}`,
            encounters: ["a", "b", "c", "d"].map((name) => `${name}${region}`),
            elites: [`elite${region}`],
            boss: `boss${region}`,
        })),
        relics: {
            helmet: { id: "helmet", firstBurstLoss: 4 },
            fork: { id: "fork" },
            horn: { id: "horn", passives: ["horn"] },
            gasket: { id: "gasket", pressureLimit: 2 },
            charm: { id: "charm", healAfterBattle: 4 },
            token: { id: "token", priceFactor: 0.5 },
            logbook: { id: "logbook", deepLaneCoins: 12 },
            heart: { id: "heart", maxHpOnGain: 10 },
        },
        ruins: {
            vault: {
                id: "vault",
                options: [
                    {
                        id: "pry",
                        outcomes: [
                            { kind: "hp", amount: -8 },
                            { kind: "coins", amount: 60 },
                        ],
                    },
                    { id: "leave", outcomes: [] },
                ],
            },
            forge: {
                id: "forge",
                options: [
                    { id: "upgrade", outcomes: [{ kind: "pickCard", purpose: "upgrade" }] },
                    {
                        id: "remove",
                        cost: 10,
                        outcomes: [
                            { kind: "hp", amount: -5 },
                            { kind: "pickCard", purpose: "remove" },
                        ],
                    },
                    { id: "random", outcomes: [{ kind: "upgradeRandom", count: 2 }] },
                ],
            },
            grave: {
                id: "grave",
                options: [
                    {
                        id: "take",
                        outcomes: [{ kind: "maxHp", amount: -6 }, { kind: "gainRelic" }],
                    },
                    { id: "mend", outcomes: [{ kind: "maxHp", amount: 4 }] },
                    { id: "trunk", outcomes: [{ kind: "gainCard", rarity: "uncommon" }] },
                ],
            },
        },
    };
}

/** 停在某类房间门口的整局状态：地图只剩这一个可进的房间。 */
export function facing(
    db: RunDb,
    type: RoomType,
    room: Partial<MapRoom> = {},
    run: Partial<RunState> = {}
): RunState {
    const base = createRun(db, "tester", 1).run;
    const lane = room.lane ?? "middle";
    const target: MapRoom = { id: "target", floor: 1, lane, type, next: ["after"], ...room };
    const after: MapRoom = {
        id: "after",
        floor: 2,
        lane: "middle",
        type: "boss",
        next: [],
        encounterId: "boss1",
    };
    return { ...base, rooms: [target, after], ...run };
}

export function enter(db: RunDb, run: RunState, roomId = "target"): RunState {
    return runStep(db, run, { type: "enterRoom", roomId }).run;
}

/** 返回抛出的 message key；没有抛出 GameError 时返回 null。 */
export function rejection(db: RunDb, run: RunState, command: RunCommand): string | null {
    try {
        runStep(db, run, command);
        return null;
    } catch (error) {
        if (isGameError(error)) return error.messageKey;
        throw error;
    }
}

export function freeze<Value>(value: Value): Value {
    if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
        Object.values(value).forEach(freeze);
        Object.freeze(value);
    }
    return value;
}

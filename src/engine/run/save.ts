/** 存档的读写。读取时不信任任何字段：结构或引用有问题就整份放弃。 */
import type { ContentDb } from "../types";
import { LANES } from "./types";
import type { RoomType, RunDb, RunStage, RunState } from "./types";

export const SAVE_VERSION = 1;

/** 键是旧版本号，函数把该版本的 run 升到下一版。改动 RunState 时在这里加一项并提高 SAVE_VERSION。 */
export type Migrations = Readonly<Record<number, (run: unknown) => unknown>>;
const MIGRATIONS: Migrations = {};

export function serializeRun(run: RunState): string {
    return JSON.stringify({ version: SAVE_VERSION, run });
}

/** 逐级升级；版本不认识或缺少某一级时返回 undefined。 */
export function migrateRun(
    run: unknown,
    version: number,
    target: number = SAVE_VERSION,
    migrations: Migrations = MIGRATIONS
): unknown {
    if (version > target) return undefined;
    let current = run;
    for (let i = version; i < target; i++) {
        const migrate = migrations[i];
        if (!migrate) return undefined;
        current = migrate(current);
    }
    return current;
}

type Fields = Record<string, unknown>;
type Check = (value: unknown) => boolean;

function isFields(value: unknown): value is Fields {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
    return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isSeed(value: unknown): boolean {
    return isCount(value) && value <= 0xffffffff;
}

function isListOf(value: unknown, check: Check): value is unknown[] {
    return Array.isArray(value) && value.every(check);
}

function hasShape(value: unknown, shape: Readonly<Record<string, Check>>): value is Fields {
    return isFields(value) && Object.entries(shape).every(([field, check]) => check(value[field]));
}

/** 用 hasOwn，避免 "constructor" 之类的键被当成存在的内容。 */
function keyOf(table: object): Check {
    return (value) => typeof value === "string" && Object.hasOwn(table, value);
}

function isUnique(values: readonly unknown[]): boolean {
    return new Set(values).size === values.length;
}

const isText: Check = (value) => typeof value === "string";
const isFlag: Check = (value) => typeof value === "boolean";
const orNull =
    (check: Check): Check =>
    (value) =>
        value === null || check(value);

const FIGHT_ROOMS: readonly RoomType[] = ["battle", "elite", "boss"];
const ROOM_TYPES: readonly RoomType[] = [...FIGHT_ROOMS, "airPocket", "merchant", "ruin"];

/** 每个阶段只能出现在这些房间里；地图阶段不限。 */
const STAGE_ROOMS: Readonly<Record<RunStage["kind"], readonly RoomType[] | null>> = {
    map: null,
    battle: FIGHT_ROOMS,
    reward: FIGHT_ROOMS,
    merchant: ["merchant"],
    airPocket: ["airPocket"],
    ruin: ["ruin"],
    won: ["boss"],
    lost: FIGHT_ROOMS,
};

function isDeck(value: unknown, content: ContentDb, nextCardUid: unknown): boolean {
    const isCard: Check = (card) =>
        hasShape(card, { uid: isText, defId: keyOf(content.cards) }) &&
        !isReservedUid(card.uid as string, nextCardUid as number);
    return (
        isListOf(value, isCard) &&
        value.length > 0 &&
        isUnique(value.map((card) => (card as Fields).uid))
    );
}

/** 以后还会发出去的 uid 不能已经被占用。 */
function isReservedUid(uid: string, nextCardUid: number): boolean {
    const match = /^c(\d+)$/.exec(uid);
    return match !== null && Number(match[1]) >= nextCardUid;
}

function isRoom(value: unknown, db: RunDb): boolean {
    const known = hasShape(value, {
        id: isText,
        floor: (floor) => isCount(floor) && floor >= 1,
        lane: (lane) => LANES.some((known) => known === lane),
        type: (type) => ROOM_TYPES.some((known) => known === type),
        next: (next) => isListOf(next, isText),
    });
    if (!known) return false;
    const { type, encounterId, ruinId } = value;
    if (FIGHT_ROOMS.some((fight) => fight === type)) {
        return keyOf(db.battle.encounters)(encounterId);
    }
    return type !== "ruin" || keyOf(db.ruins)(ruinId);
}

/** 连线只能指向下一层，走过的路必须首尾相连，否则读档后会卡在地图上。 */
function isMap(run: Fields, db: RunDb): boolean {
    const { rooms, path, roomId } = run;
    if (!isListOf(rooms, (room) => isRoom(room, db)) || rooms.length === 0) return false;
    const byId = new Map((rooms as RunState["rooms"]).map((room) => [room.id, room]));
    if (byId.size !== rooms.length) return false;
    for (const room of byId.values()) {
        if (room.type !== "boss" && room.next.length === 0) return false;
        if (room.next.some((target) => byId.get(target)?.floor !== room.floor + 1)) return false;
    }
    if (!isListOf(path, (visited) => typeof visited === "string" && byId.has(visited))) {
        return false;
    }
    const linked = (path as string[]).every((visited, index) => {
        const previous = byId.get((path as string[])[index - 1] ?? "");
        return previous ? previous.next.includes(visited) : byId.get(visited)?.floor === 1;
    });
    return linked && roomId === (path.at(-1) ?? null);
}

function isStage(stage: unknown, db: RunDb): boolean {
    if (!isFields(stage)) return false;
    const isShelf =
        (table: object): Check =>
        (value) =>
            isListOf(value, (item) =>
                hasShape(item, { id: keyOf(table), price: isCount, sold: isFlag })
            );

    switch (stage.kind) {
        case "map":
        case "airPocket":
        case "won":
        case "lost":
            return true;
        case "battle":
            return hasShape(stage, {
                encounterId: keyOf(db.battle.encounters),
                pressure: isCount,
                seed: isSeed,
            });
        case "reward":
            return hasShape(stage, {
                coins: isCount,
                relicId: orNull(keyOf(db.relics)),
                healed: isCount,
                cardChoices: (choices) => isListOf(choices, keyOf(db.battle.cards)),
            });
        case "merchant":
            return hasShape(stage, {
                cards: isShelf(db.battle.cards),
                relics: isShelf(db.relics),
                removalPrice: isCount,
                removalUsed: isFlag,
            });
        case "ruin": {
            const ruin = typeof stage.ruinId === "string" ? db.ruins[stage.ruinId] : undefined;
            const isOption: Check = (chosen) =>
                ruin?.options.some((option) => option.id === chosen) ?? false;
            const isPurpose: Check = (purpose) => purpose === "remove" || purpose === "upgrade";
            return (
                hasShape(stage, {
                    ruinId: keyOf(db.ruins),
                    chosen: orNull(isOption),
                    picking: orNull(isPurpose),
                }) &&
                (stage.picking === null || stage.chosen !== null)
            );
        }
        default:
            return false;
    }
}

function isRunState(value: unknown, db: RunDb): value is RunState {
    const known = hasShape(value, {
        seed: isSeed,
        diverId: keyOf(db.divers),
        rng: (rng) => hasShape(rng, { battle: isSeed, map: isSeed, reward: isSeed }),
        hp: isCount,
        maxHp: (maxHp) => isCount(maxHp) && maxHp >= 1,
        coins: isCount,
        nextCardUid: isCount,
        relics: (relics) => isListOf(relics, keyOf(db.relics)) && isUnique(relics),
        regionIndex: (index) => isCount(index) && index < db.regions.length,
        removalsBought: isCount,
        stage: (stage) => isStage(stage, db),
        stats: (stats) =>
            hasShape(stats, {
                roomsVisited: isCount,
                battlesWon: isCount,
                elitesWon: isCount,
                deepRooms: isCount,
            }),
    });
    if (!known) return false;
    if (!isDeck(value.deck, db.battle, value.nextCardUid) || !isMap(value, db)) return false;

    const run = value as unknown as RunState;
    if (run.hp > run.maxHp || (run.hp === 0) !== (run.stage.kind === "lost")) return false;
    const allowed = STAGE_ROOMS[run.stage.kind];
    const room = run.rooms.find((candidate) => candidate.id === run.roomId);
    return allowed === null || (room !== undefined && allowed.includes(room.type));
}

/** 无法读取时返回 null，由调用方提示并放弃旧档。 */
export function parseRun(db: RunDb, text: string): RunState | null {
    try {
        const save: unknown = JSON.parse(text);
        if (!isFields(save) || !isCount(save.version)) return null;
        const run = migrateRun(save.run, save.version);
        return isRunState(run, db) ? run : null;
    } catch {
        return null;
    }
}

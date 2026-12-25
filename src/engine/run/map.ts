import { Dice } from "./dice";
import { RUN_RULES } from "./rules";
import { LANES } from "./types";
import type { Lane, MapRoom, RegionDef, RoomType } from "./types";

interface DraftRoom {
    id: string;
    floor: number;
    lane: Lane;
    type: RoomType | null;
    next: DraftRoom[];
    previous: DraftRoom[];
}

export interface MapRequest {
    regionIndex: number;
    region: RegionDef;
    /** 按优先级排好的遗迹 id，靠前的先放。 */
    ruins: readonly string[];
}

const LAST_FLOOR = RUN_RULES.floorsPerRegion;

function laneIndex(room: DraftRoom): number {
    return LANES.indexOf(room.lane);
}

function pickLanes(dice: Dice, floor: number): readonly Lane[] {
    if (dice.chance(RUN_RULES.map.fullFloorChance)) return LANES;
    // 首领前一层的气穴固定在中道，这样上一层的每条水道都连得到。
    const removable = floor === LAST_FLOOR ? LANES.filter((lane) => lane !== "middle") : LANES;
    const removed = dice.pick(removable);
    return LANES.filter((lane) => lane !== removed);
}

function layFloors(dice: Dice, regionIndex: number): DraftRoom[][] {
    return Array.from({ length: LAST_FLOOR }, (_, index) => {
        const floor = index + 1;
        return pickLanes(dice, floor).map((lane) => ({
            id: `r${regionIndex + 1}f${floor}-${lane}`,
            floor,
            lane,
            type: null,
            next: [],
            previous: [],
        }));
    });
}

function connect(from: DraftRoom, to: DraftRoom): void {
    if (from.next.includes(to)) return;
    from.next.push(to);
    to.previous.push(from);
}

function isNear(from: DraftRoom, to: DraftRoom): boolean {
    return Math.abs(laneIndex(from) - laneIndex(to)) <= 1;
}

/** 两条斜线交叉时画面难以辨认，所以随机添加的斜线不与已有的交叉。 */
function crosses(upper: readonly DraftRoom[], from: DraftRoom, to: DraftRoom): boolean {
    return upper.some(
        (other) => other.lane === to.lane && other.next.some((target) => target.lane === from.lane)
    );
}

function linkFloors(dice: Dice, upper: DraftRoom[], lower: DraftRoom[]): void {
    for (const room of upper) {
        const straight = lower.find((target) => target.lane === room.lane);
        if (straight) connect(room, straight);
    }
    // 每层至少两条水道，所以任何房间在相邻层都有同一或相邻水道的房间可连。
    for (const room of upper) {
        const target = dice.pick(lower.filter((other) => isNear(room, other)));
        if (room.next.length === 0 && target) connect(room, target);
    }
    for (const room of lower) {
        const source = dice.pick(upper.filter((other) => isNear(other, room)));
        if (room.previous.length === 0 && source) connect(source, room);
    }
}

function addDiagonals(dice: Dice, upper: DraftRoom[], lower: DraftRoom[]): void {
    for (const room of upper) {
        for (const target of lower) {
            const wanted = dice.chance(RUN_RULES.map.diagonalChance);
            if (!wanted || !isNear(room, target) || room.lane === target.lane) continue;
            if (!crosses(upper, room, target)) connect(room, target);
        }
    }
}

function hasRouteWithoutElite(floors: readonly DraftRoom[][]): boolean {
    let reachable = new Set((floors[0] ?? []).filter((room) => room.type !== "elite"));
    for (let i = 1; i < floors.length; i++) {
        reachable = new Set(
            [...reachable].flatMap((room) => room.next).filter((room) => room.type !== "elite")
        );
    }
    return reachable.size > 0;
}

/** 逐个尝试候选房间，放不下就跳过，因此一定会结束。 */
function place(
    dice: Dice,
    floors: readonly DraftRoom[][],
    type: RoomType,
    count: number,
    floorRange: readonly [number, number],
    allows: (room: DraftRoom) => boolean = () => true
): void {
    const [firstFloor, lastFloor] = floorRange;
    const candidates = floors
        .flat()
        .filter((room) => room.floor >= firstFloor && room.floor <= lastFloor);
    let left = count;
    for (const room of dice.shuffled(candidates)) {
        if (left === 0) return;
        if (room.type !== null) continue;
        room.type = type;
        if (allows(room)) left -= 1;
        else room.type = null;
    }
}

function assignTypes(dice: Dice, floors: readonly DraftRoom[][]): void {
    const rooms = floors.flat();
    const { ratios, merchants } = RUN_RULES.map;
    const share = (ratio: number) => Math.round(rooms.length * ratio);
    const isolated = (room: DraftRoom) =>
        [...room.next, ...room.previous].every((other) => other.type !== room.type);

    for (const room of rooms) {
        if (room.floor === 1) room.type = "battle";
        if (room.floor === LAST_FLOOR && room.lane === "middle") room.type = "airPocket";
    }
    place(dice, floors, "merchant", merchants, [3, LAST_FLOOR - 1], isolated);
    place(
        dice,
        floors,
        "elite",
        share(ratios.elite),
        [RUN_RULES.firstEliteFloor, LAST_FLOOR - 1],
        (room) => isolated(room) && hasRouteWithoutElite(floors)
    );
    // 最后一层已有一个气穴，所以倒数第二层不再放。
    place(dice, floors, "airPocket", share(ratios.airPocket) - 1, [3, LAST_FLOOR - 2], isolated);
    place(dice, floors, "ruin", share(ratios.ruin), [2, LAST_FLOOR]);
    for (const room of rooms) room.type ??= "battle";
}

/** 轮流发完一整轮才重复；换轮时避免首尾相同。 */
function dealer(dice: Dice, ids: readonly string[]): () => string | undefined {
    let bag: string[] = [];
    let last: string | undefined;
    return () => {
        if (bag.length === 0) {
            bag = dice.shuffled(ids);
            if (bag.length > 1 && bag.at(-1) === last) bag.unshift(bag.pop() as string);
        }
        last = bag.pop();
        return last;
    };
}

/** 首领在普通楼层之后单独一层。 */
export function generateMap(dice: Dice, request: MapRequest): MapRoom[] {
    const { region, regionIndex, ruins } = request;
    const floors = layFloors(dice, regionIndex);
    for (let i = 1; i < floors.length; i++) {
        const upper = floors[i - 1] ?? [];
        const lower = floors[i] ?? [];
        linkFloors(dice, upper, lower);
        if (i === floors.length - 1) {
            const pocket = lower.find((room) => room.lane === "middle");
            for (const room of upper) if (pocket) connect(room, pocket);
        }
        addDiagonals(dice, upper, lower);
    }
    assignTypes(dice, floors);

    const nextEncounter = dealer(dice, region.encounters);
    const nextElite = dealer(dice, region.elites);
    const boss: MapRoom = {
        id: `r${regionIndex + 1}-boss`,
        floor: LAST_FLOOR + 1,
        lane: "middle",
        type: "boss",
        next: [],
        encounterId: region.boss,
    };
    let ruinsPlaced = 0;
    const rooms = floors.flat().map((room): MapRoom => {
        const type = room.type ?? "battle";
        const targets = LANES.flatMap((lane) => room.next.filter((other) => other.lane === lane));
        const next = room.floor === LAST_FLOOR ? [boss.id] : targets.map((other) => other.id);
        const base = { id: room.id, floor: room.floor, lane: room.lane, type, next };
        if (type === "battle") return { ...base, encounterId: nextEncounter() };
        if (type === "elite") return { ...base, encounterId: nextElite() };
        if (type === "ruin") return { ...base, ruinId: ruins[ruinsPlaced++ % ruins.length] };
        return base;
    });
    return [...rooms, boss];
}

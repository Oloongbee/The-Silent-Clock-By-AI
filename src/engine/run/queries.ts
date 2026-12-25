import { RUN_RULES } from "./rules";
import type { Lane, MapRoom, RunDb, RunState } from "./types";

export function currentRoom(run: RunState): MapRoom | null {
    return run.rooms.find((room) => room.id === run.roomId) ?? null;
}

/** 现在可以进入的房间；不在 map 阶段时为空。 */
export function availableRooms(run: RunState): readonly MapRoom[] {
    if (run.stage.kind !== "map") return [];
    const room = currentRoom(run);
    if (!room) return run.rooms.filter((candidate) => candidate.floor === 1);
    return run.rooms.filter((candidate) => room.next.includes(candidate.id));
}

export function upgradeIdOf(db: RunDb, cardId: string): string | null {
    const upgraded = db.battle.cards[`${cardId}Plus`];
    return upgraded?.upgradeOf === cardId ? upgraded.id : null;
}

export function canUpgrade(db: RunDb, cardId: string): boolean {
    return upgradeIdOf(db, cardId) !== null;
}

/** 首领的 lane 只用于摆放位置，不带水压也不带倍率。 */
export function laneInfo(
    lane: Lane,
    isBoss: boolean
): { pressure: number; limitDelta: number; coinFactor: number } {
    if (isBoss) return { pressure: 0, limitDelta: 0, coinFactor: 1 };
    const { pressure, limitDelta, coinFactor } = RUN_RULES.lanes[lane];
    return { pressure, limitDelta, coinFactor };
}

/** 在气穴休息能回复的生命，已计入生命上限。 */
export function restHeal(run: RunState): number {
    return Math.min(run.maxHp - run.hp, Math.floor(run.maxHp * RUN_RULES.restHealRatio));
}

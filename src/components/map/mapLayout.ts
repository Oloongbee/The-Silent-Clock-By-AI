import type { Lane, MapRoom } from "../../engine/run/types";

/** 纵向用像素、横向用百分比：地图随窗口变宽，但每层高度固定。 */
export const ROW = 112;
export const TOP = 74;
const BOTTOM = 46;
const BOSS_DROP = 24;

export const LANE_CENTER: Readonly<Record<Lane, number>> = { shallow: 17, middle: 50, deep: 83 };

export const mapHeight = (floors: number): number => TOP + floors * ROW + BOSS_DROP + BOTTOM;
export const floorTop = (floor: number): number => TOP + (floor - 1) * ROW;

export interface Spot {
    /** 百分比。 */
    x: number;
    /** 像素。 */
    y: number;
}

/** 按 id 固定地左右错开一点，房间不会排成死板的网格。 */
function sway(roomId: string): number {
    let hash = 7;
    for (const char of roomId) hash = (hash * 31 + char.charCodeAt(0)) % 9973;
    return (hash % 9) - 4;
}

export function spotOf(room: MapRoom): Spot {
    const y = floorTop(room.floor) + ROW / 2;
    if (room.type === "boss") return { x: LANE_CENTER.middle, y: y + BOSS_DROP };
    return { x: LANE_CENTER[room.lane] + sway(room.id), y };
}

import type { RoomType } from "../../engine/run/types";
import { ring, type Glyph } from "./glyph";

/** 房间图标：坐标系 64 × 64。frame 是房间本身的轮廓，每种类型外形都不同。 */
export const ROOM_ART: Readonly<Record<RoomType, { frame: string; shapes: readonly Glyph[] }>> = {
    // 被撞瘪的方形舱门，里面两把交叉的钩镐
    battle: {
        frame: "M10 8 34 5l20 4 5 22-3 23-23 5-24-4-4-24Z",
        shapes: [
            { d: "M18 48 42 20M46 48 22 20", tone: "ink", line: 8 },
            { d: "M18 48 42 20M46 48 22 20", tone: "bone", line: 4 },
            { d: "M34 16q12-4 16 8M30 16q-12-4-16 8", tone: "danger", line: 5 },
        ],
    },
    // 八角形的铆接重门，里面是锚与一只眼
    elite: {
        frame: "M32 1 42 8l12 0 1 12 8 12-8 12-1 12-12 0-10 7-10-7-12 0-1-12-8-12 8-12 1-12 12 0Z",
        shapes: [
            { d: "M32 14v36M22 22h20M16 36q2 16 16 16t16-16", tone: "ink", line: 9 },
            { d: "M32 14v36M22 22h20M16 36q2 16 16 16t16-16", tone: "danger", line: 5 },
            { d: ring(32, 13, 4), tone: "danger", line: 3 },
            { d: "M24 32q8-7 16 0-8 7-16 0Z", tone: "glow" },
            { d: ring(32, 32, 2.6), tone: "ink" },
        ],
    },
    // 倒扣在水里的半圆气穹
    airPocket: {
        frame: "M4 46Q4 8 32 8t28 38q-7 6-14 0-7 6-14 0-7 6-14 0-7 6-14 0Z",
        shapes: [
            { d: "M12 32q6-5 13 0t13 0 14 0", tone: "water", line: 3 },
            { d: ring(24, 22, 4) + ring(38, 18, 5) + ring(46, 26, 3), tone: "water", line: 2.5 },
            { d: "M32 58V40M26 46l6-7 6 7", tone: "bone", line: 4 },
        ],
    },
    // 潜水钟：上窄下宽，底部敞口，挂着灯
    merchant: {
        frame: "M26 4h12v6q12 4 14 20l5 24H7l5-24Q14 14 26 10Z",
        shapes: [
            { d: "M7 54h50", tone: "brass", line: 6 },
            { d: ring(32, 26, 9), tone: "ink" },
            { d: ring(32, 26, 6), tone: "lamp" },
            { d: ring(20, 45, 4) + ring(32, 43, 4) + ring(44, 45, 4), tone: "glow" },
            { d: "M20 43v4M32 41v4M44 43v4", tone: "ink", line: 1.5 },
        ],
    },
    // 塌了一角的拱窗，里面有台阶和还亮着的灯
    ruin: {
        frame: "M10 59V30Q10 6 32 4l6 10 6-7q10 7 10 23v29H40l-3-6-6 6Z",
        shapes: [
            { d: "M20 54V32q0-14 12-15M44 52V30", tone: "bone", line: 4 },
            { d: "M22 53h7v-7h7v-7h7", tone: "rope", line: 4.5 },
            { d: "M32 17v7", tone: "bone", line: 2 },
            { d: "M28 24h8l1 9H27Z", tone: "glow" },
        ],
    },
    // 首领：整口裂钟
    boss: {
        frame: "M27 3h10v6q13 3 14 22 1 14 9 22v7H4v-7q8-8 9-22Q14 12 27 9Z",
        shapes: [
            { d: "M5 52h54", tone: "brass", line: 5 },
            { d: "M16 34q16-15 32 0-16 14-32 0Z", tone: "ink" },
            { d: ring(32, 34, 6), tone: "danger" },
            { d: ring(32, 34, 2.4), tone: "glow" },
            { d: "M33 10l-4 8 5 6M31 43l4 6", tone: "ink", line: 3 },
        ],
    },
};

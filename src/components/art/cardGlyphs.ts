/** 卡牌小插画：坐标系 100 × 64。 */
export interface Glyph {
    d: string;
    tone: "brass" | "glow" | "water" | "iron" | "danger";
    /** 有值时按描边绘制，值为线宽。 */
    line?: number;
}

const ring = (centerX: number, centerY: number, radius: number) =>
    `M${centerX - radius} ${centerY}a${radius} ${radius} 0 1 0 ${radius * 2} 0a${radius} ${radius} 0 1 0 ${-radius * 2} 0Z`;

export const CARD_GLYPHS: Readonly<Record<string, readonly Glyph[]>> = {
    hook: [
        { d: "M52 2v34c0 24-30 24-30 2l10 8", tone: "brass", line: 6 },
        { d: ring(52, 6, 5), tone: "glow", line: 3 },
        { d: "M18 34l8 2 2 12Z", tone: "glow" },
    ],
    brace: [
        { d: "M50 8C22 10 16 34 30 56l20-14 20 14C84 34 78 10 50 8Z", tone: "water" },
        { d: "M50 10v32M34 18l10 24M66 18 56 42M24 34l18 10M76 34 58 44", tone: "brass", line: 3 },
    ],
    exhale: [
        { d: ring(30, 48, 7), tone: "water", line: 3 },
        { d: ring(52, 32, 12), tone: "glow", line: 3 },
        { d: ring(72, 14, 8), tone: "water", line: 3 },
        { d: ring(70, 50, 4), tone: "water" },
    ],
    anchorDrop: [
        { d: "M50 16v40M34 24h32M24 38c2 26 50 26 52 0", tone: "iron", line: 6 },
        { d: ring(50, 10, 6), tone: "brass", line: 4 },
        { d: "M18 4v22M82 4v22M10 12v12M90 12v12", tone: "glow", line: 2 },
    ],
    prySeam: [
        { d: "M58 0 48 18l10 12-14 16 6 18", tone: "danger", line: 4 },
        { d: "M10 56 46 30q4-10 14-6", tone: "brass", line: 6 },
        { d: "M62 18l12-8M66 30h16M62 40l12 10", tone: "glow", line: 2 },
    ],
    rivetBurst: [
        { d: "M6 16h34M14 32h40M6 48h34", tone: "water", line: 3 },
        { d: ring(52, 16, 7) + ring(72, 32, 8) + ring(52, 48, 7), tone: "brass" },
        { d: ring(50, 14, 2) + ring(70, 30, 2) + ring(50, 46, 2), tone: "glow" },
    ],
    dragnet: [
        { d: "M8 8q42 14 84 0L76 52q-26 12-52 0Z", tone: "water", line: 3 },
        {
            d: "M20 12l34 46M38 14l30 42M58 14 34 56M80 12 46 58M14 24h72M20 38h60",
            tone: "water",
            line: 2,
        },
        { d: ring(24, 54, 5) + ring(50, 59, 5) + ring(76, 54, 5), tone: "brass" },
    ],
    sealPlate: [
        { d: "M20 8h60l8 10v28l-8 10H20l-8-10V18Z", tone: "iron" },
        { d: "M24 16h52v32H24Z M24 32h52", tone: "brass", line: 3 },
        { d: ring(19, 15, 3) + ring(81, 15, 3) + ring(19, 49, 3) + ring(81, 49, 3), tone: "glow" },
    ],
    puncture: [
        { d: "M6 24h88v18H6Z", tone: "brass" },
        { d: "M70 2 48 34l10-2-4 12 22-36-10 2Z", tone: "iron" },
        { d: "M46 46q8 12 0 14t0-14ZM60 50q6 10 0 11t0-11ZM32 48q6 9 0 10t0-10Z", tone: "water" },
    ],
    ballast: [
        { d: "M50 0v20", tone: "brass", line: 3 },
        { d: "M38 20h24l4 12H34Z", tone: "iron" },
        { d: "M30 34h40l4 12H26Z M20 48h60l6 14H14Z", tone: "iron" },
        { d: "M38 26h24M30 40h40M20 55h60", tone: "brass", line: 2 },
    ],
    ventValve: [
        { d: ring(50, 34, 22), tone: "brass", line: 7 },
        { d: "M50 12v44M28 34h44", tone: "brass", line: 4 },
        { d: ring(50, 34, 6), tone: "glow" },
        { d: "M80 16q12-4 8-14M84 34q14 2 14-8M20 16Q8 12 12 2", tone: "water", line: 3 },
    ],
    brine: [
        {
            d: "M20 58 28 24l10 14 2 20Z M42 58l8-50 12 24-2 26Z M64 58l8-28 12 10-4 18Z",
            tone: "water",
        },
        { d: "M50 14v40M28 28v26M74 34v20", tone: "glow", line: 1.5 },
        { d: "M12 60h76", tone: "danger", line: 4 },
    ],
    deepBreath: [
        { d: "M22 14h40L54 32l8 18H22l8-18Z", tone: "iron" },
        { d: "M20 12h44M20 52h44M30 24h24M30 40h24", tone: "brass", line: 4 },
        { d: "M62 32h14q14 0 14-16", tone: "brass", line: 5 },
        { d: ring(90, 8, 4) + ring(8, 32, 5), tone: "water", line: 2 },
    ],
    implode: [
        { d: "M50 18 60 26 70 30 60 36 62 46 50 40 38 48 40 36 30 30 42 26Z", tone: "danger" },
        { d: "M8 8l22 14M92 8 70 22M8 58l22-12M92 58 70 46", tone: "glow", line: 4 },
        { d: "M30 12v10H18M70 12v10h12M30 56V46H18M70 56V46h12", tone: "glow", line: 3 },
    ],
    thickGlass: [
        { d: ring(50, 32, 27), tone: "brass", line: 8 },
        { d: ring(50, 32, 19), tone: "water" },
        { d: "M38 30q2-10 14-12M42 40l22-20", tone: "glow", line: 3 },
        { d: ring(50, 5, 2) + ring(77, 32, 2) + ring(50, 59, 2) + ring(23, 32, 2), tone: "glow" },
    ],
    bellToll: [
        { d: "M32 48q6-8 6-24 2-18 12-18t12 18q0 16 6 24Z", tone: "brass" },
        { d: "M28 50h44", tone: "iron", line: 5 },
        { d: ring(50, 57, 5), tone: "glow" },
        {
            d: "M20 16q-10 14 0 30M80 16q10 14 0 30M8 8q-14 24 2 46M92 8q14 24-2 46",
            tone: "water",
            line: 3,
        },
    ],
};

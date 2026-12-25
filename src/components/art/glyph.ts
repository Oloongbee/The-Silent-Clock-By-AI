/** 卡牌插画、遗物图标和房间图标共用的简单图形。 */
export interface Glyph {
    d: string;
    tone: Tone;
    /** 有值时按描边绘制，值为线宽。 */
    line?: number;
}

export const TONES = {
    brass: "#c99c58",
    glow: "#ffd58a",
    lamp: "#f6b965",
    water: "#7dc0ad",
    iron: "#98a296",
    danger: "#ff8a63",
    verdigris: "#5f8f78",
    rope: "#b8a078",
    rust: "#a4593c",
    bone: "#e9dfc0",
    ink: "#101a18",
} as const;
export type Tone = keyof typeof TONES;

export const ring = (centerX: number, centerY: number, radius: number): string =>
    `M${centerX - radius} ${centerY}a${radius} ${radius} 0 1 0 ${radius * 2} 0a${radius} ${radius} 0 1 0 ${-radius * 2} 0Z`;

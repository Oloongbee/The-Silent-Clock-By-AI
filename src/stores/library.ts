/** 内容表和引擎的只读查询。界面层不直接依赖它们的实现，都从 stores 走。 */
import { CONTENT, RUN_CONTENT } from "../content";
import { canUpgrade, laneInfo, RUN_RULES, upgradeIdOf } from "../engine/run";
import type { DeckPickPurpose, Lane, RelicDef, RuinDef, RuinOption } from "../engine/run/types";
import type { CardDef, EncounterDef } from "../engine/types";
import { cardParams, passiveParams, relicParams, ruinOptionParams } from "./textParams";
import type { TextParams } from "./textParams";

export const cardDef = (cardId: string): CardDef | undefined => CONTENT.cards[cardId];
export const encounterDef = (encounterId: string): EncounterDef | undefined =>
    CONTENT.encounters[encounterId];
export const relicDef = (relicId: string): RelicDef | undefined => RUN_CONTENT.relics[relicId];
export const ruinDef = (ruinId: string): RuinDef | undefined => RUN_CONTENT.ruins[ruinId];
export const regionId = (regionIndex: number): string => RUN_CONTENT.regions[regionIndex]?.id ?? "";
export const regionCount = (): number => RUN_CONTENT.regions.length;
/** 首领遭遇只有一个敌人。 */
export const bossOf = (regionIndex: number): string => {
    const boss = RUN_CONTENT.regions[regionIndex]?.boss ?? "";
    return encounterDef(boss)?.enemies[0] ?? "";
};

/** 打败首领后回复已损失生命的百分比。 */
export const bossHealPercent = (): number => Math.round(RUN_RULES.bossHealRatio * 100);

export const cardIds = (): string[] =>
    Object.values(CONTENT.cards).flatMap((def) => (def.upgradeOf ? [] : [def.id]));
export const encounterIds = (): string[] => Object.keys(CONTENT.encounters);

/** 强化版的名称和插画都来自原版。 */
export const baseCardId = (cardId: string): string => cardDef(cardId)?.upgradeOf ?? cardId;
export const upgradedCardId = (cardId: string): string | null => upgradeIdOf(RUN_CONTENT, cardId);

/** 不能选这张牌时返回原因的 message key。 */
export function pickBlocker(cardId: string, purpose: DeckPickPurpose): string | null {
    if (purpose === "remove") return null;
    return canUpgrade(RUN_CONTENT, cardId) ? null : "errors.cannotUpgrade";
}

/** 由哪张牌赋予，用来借它的插画当图标。 */
export function passiveCardId(passiveId: string): string {
    const source = Object.values(CONTENT.cards).find((def) =>
        def.effects.some(
            (effect) => effect.kind === "grantPassive" && effect.passiveId === passiveId
        )
    );
    return source?.id ?? passiveId;
}

export interface LaneSummary {
    pressure: number;
    /** 本场水压上限的增减，0 表示不变。 */
    limitDelta: number;
    coinFactor: number;
    choices: number;
    guaranteesRare: boolean;
}

export function laneSummary(lane: Lane, isBoss = false): LaneSummary {
    const { extraChoices, guaranteesRare } = RUN_RULES.lanes[lane];
    return {
        ...laneInfo(lane, isBoss),
        choices: RUN_RULES.rewardChoices + (isBoss ? 0 : extraChoices),
        guaranteesRare: isBoss || guaranteesRare,
    };
}

export const cardTextParams = (cardId: string): TextParams => {
    const def = cardDef(cardId);
    return def ? cardParams(CONTENT, def) : {};
};
export const passiveTextParams = (passiveId: string): TextParams => {
    const def = CONTENT.passives[passiveId];
    return def ? passiveParams(CONTENT, def) : {};
};
export const relicTextParams = (relicId: string): TextParams => {
    const def = relicDef(relicId);
    return def ? relicParams(CONTENT, def) : {};
};
export const optionTextParams = (option: RuinOption): TextParams => ruinOptionParams(option);

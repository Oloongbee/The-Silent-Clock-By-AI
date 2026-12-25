import { useI18n } from "vue-i18n";
import type { RuinOption } from "../../engine/run/types";
import {
    baseCardId,
    cardTextParams,
    optionTextParams,
    passiveTextParams,
    regionId,
    relicTextParams,
} from "../../stores/library";

/** 内容 id 到显示文案，数字由内容数据填入。 */
export function useGameText() {
    const { t: translate } = useI18n();

    function cardName(cardId: string): string {
        const base = baseCardId(cardId);
        const name = translate(`cards.${base}.name`);
        return base === cardId ? name : `${name}+`;
    }

    function optionText(
        ruinId: string,
        option: RuinOption,
        part: "label" | "detail" | "result"
    ): string {
        const params = optionTextParams(option);
        if (params.rarity !== undefined) params.rarity = translate(`rarity.${params.rarity}`);
        return translate(`ruins.${ruinId}.options.${option.id}.${part}`, params);
    }

    /** 水道改变水压上限时的说明，不变时为空。 */
    function limitText(delta: number): string {
        if (delta === 0) return "";
        const signed = delta > 0 ? `+${delta}` : `−${-delta}`;
        return translate("map.limit", { delta: signed });
    }

    return {
        limitText,
        cardName,
        optionText,
        cardText: (cardId: string) => translate(`cards.${cardId}.text`, cardTextParams(cardId)),
        relicName: (relicId: string) => translate(`relics.${relicId}.name`),
        relicText: (relicId: string) =>
            translate(`relics.${relicId}.text`, relicTextParams(relicId)),
        passiveName: (passiveId: string) => translate(`passives.${passiveId}.name`),
        passiveText: (passiveId: string) =>
            translate(`passives.${passiveId}.text`, passiveTextParams(passiveId)),
        regionName: (regionIndex: number) => translate(`regions.${regionId(regionIndex)}.name`),
    };
}

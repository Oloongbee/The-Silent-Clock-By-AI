import type { Lane } from "./types";

export const RUN_RULES = {
    floorsPerRegion: 8,
    rewardChoices: 3,
    lanes: {
        shallow: {
            pressure: 0,
            limitDelta: 0,
            coinFactor: 1,
            extraChoices: 0,
            guaranteesRare: false,
        },
        middle: {
            pressure: 2,
            limitDelta: 0,
            coinFactor: 1.25,
            extraChoices: 0,
            guaranteesRare: false,
        },
        deep: {
            pressure: 4,
            limitDelta: -2,
            coinFactor: 1.5,
            extraChoices: 1,
            guaranteesRare: true,
        },
    } satisfies Record<
        Lane,
        {
            pressure: number;
            limitDelta: number;
            coinFactor: number;
            extraChoices: number;
            guaranteesRare: boolean;
        }
    >,
    rarityWeights: { common: 62, uncommon: 30, rare: 8 },
    coins: { battle: [14, 20], elite: [30, 38], boss: [60, 60] },
    prices: { common: 40, uncommon: 60, rare: 90, relic: 110, spread: 0.1 },
    removal: { base: 50, step: 20 },
    minDeckSize: 5,
    shop: { cards: 5, relics: 2 },
    restHealRatio: 0.3,
    bossHealRatio: 0.5,
    firstEliteFloor: 4,
    map: {
        /** 一层有 3 个房间的概率，否则为 2 个。 */
        fullFloorChance: 0.6,
        /** 斜向连线出现的概率。 */
        diagonalChance: 0.45,
        merchants: 2,
        /** 占全部普通房间的比例；没分到的房间都是战斗。 */
        ratios: { elite: 0.1, airPocket: 0.13, ruin: 0.2 },
    },
} as const;

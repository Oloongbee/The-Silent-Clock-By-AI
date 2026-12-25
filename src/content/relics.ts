import type { RelicDef } from "../engine/run";

const DEFINITIONS: readonly RelicDef[] = [
    { id: "oldHelmet", firstBurstLoss: 4 },
    { id: "brassCompass", passives: ["brassCompass"] },
    { id: "tarredRope", passives: ["tarredRope"] },
    { id: "spareTank", passives: ["spareTank"] },
    { id: "reliefSpout", passives: ["reliefSpout"] },
    { id: "steamWhistle", passives: ["steamWhistle"] },
    { id: "crackedLens", passives: ["crackedLens"] },
    { id: "thickGasket", pressureLimit: 2 },
    { id: "barnacleCharm", healAfterBattle: 4 },
    { id: "tradeToken", priceFactor: 0.8 },
    { id: "deepLogbook", deepLaneCoins: 12 },
    { id: "coralHeart", maxHpOnGain: 10 },
];

export const RELICS: Readonly<Record<string, RelicDef>> = Object.fromEntries(
    DEFINITIONS.map((relic) => [relic.id, relic])
);

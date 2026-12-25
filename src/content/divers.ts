import type { DiverDef } from "../engine/run";
import { STARTER_DECK } from "./decks";

const DEFINITIONS: readonly DiverDef[] = [
    {
        id: "salvager",
        maxHp: 60,
        pressure: { limit: 10, highAt: 5, decayPerTurn: 1 },
        starterDeck: STARTER_DECK,
        cardPool: [
            "exhale",
            "prySeam",
            "dragnet",
            "puncture",
            "sealPlate",
            "brine",
            "ventValve",
            "rivetBurst",
            "weldTorch",
            "redLine",
            "deepBreath",
            "ballast",
            "anchorDrop",
            "thickGlass",
            "winch",
            "fullHold",
            "bellToll",
            "implode",
            "cutCable",
            "splitBoiler",
        ],
        starterRelic: "oldHelmet",
    },
];

export const DIVERS: Readonly<Record<string, DiverDef>> = Object.fromEntries(
    DEFINITIONS.map((diver) => [diver.id, diver])
);

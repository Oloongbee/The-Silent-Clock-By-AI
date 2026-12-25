import type { RuinDef } from "../engine/run";

const DEFINITIONS: readonly RuinDef[] = [
    {
        id: "floodedVault",
        options: [
            {
                id: "pry",
                outcomes: [
                    { kind: "hp", amount: -8 },
                    { kind: "coins", amount: 60 },
                ],
            },
            { id: "leave", outcomes: [] },
        ],
    },
    {
        id: "bellMoss",
        options: [
            {
                id: "scrape",
                outcomes: [
                    { kind: "hp", amount: -5 },
                    { kind: "pickCard", purpose: "remove" },
                ],
            },
            { id: "leave", outcomes: [] },
        ],
    },
    {
        id: "driftingTrunk",
        options: [
            { id: "open", outcomes: [{ kind: "gainCard", rarity: "uncommon" }] },
            { id: "searchLining", cost: 45, outcomes: [{ kind: "gainRelic" }] },
            { id: "letGo", outcomes: [] },
        ],
    },
    {
        id: "silentChapel",
        options: [
            { id: "sit", outcomes: [{ kind: "hp", amount: 12 }] },
            {
                id: "ring",
                outcomes: [
                    { kind: "hp", amount: -6 },
                    { kind: "upgradeRandom", count: 2 },
                ],
            },
        ],
    },
    {
        id: "rustedWorkshop",
        options: [
            { id: "fireUp", outcomes: [{ kind: "pickCard", purpose: "upgrade" }] },
            { id: "salvageParts", outcomes: [{ kind: "coins", amount: 35 }] },
        ],
    },
    {
        id: "diversGrave",
        options: [
            {
                id: "takeGear",
                outcomes: [{ kind: "maxHp", amount: -6 }, { kind: "gainRelic" }],
            },
            { id: "mend", outcomes: [{ kind: "maxHp", amount: 4 }] },
        ],
    },
];

export const RUINS: Readonly<Record<string, RuinDef>> = Object.fromEntries(
    DEFINITIONS.map((ruin) => [ruin.id, ruin])
);

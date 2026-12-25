import type { PassiveDef } from "../engine";

const DEFINITIONS: readonly PassiveDef[] = [
    { id: "brassCompass", on: "battleStart", effects: [{ kind: "draw", count: 2 }] },
    {
        id: "tarredRope",
        on: "battleStart",
        effects: [{ kind: "guard", target: "self", amount: 8 }],
    },
    { id: "spareTank", on: "battleStart", effects: [{ kind: "gainAir", amount: 1 }] },
    {
        id: "crackedLens",
        on: "battleStart",
        effects: [{ kind: "status", target: "allEnemies", status: "crack", stacks: 2 }],
    },
    {
        id: "reliefSpout",
        on: "turnStart",
        effects: [{ kind: "guard", target: "self", amount: 4, when: "highPressure" }],
    },
    {
        id: "steamWhistle",
        on: "enteredHighPressure",
        effects: [{ kind: "damage", target: "allEnemies", amount: 8 }],
        limit: 1,
    },
    {
        id: "splitBoiler",
        on: "burst",
        effects: [{ kind: "damage", target: "allEnemies", amount: 15 }],
    },
    {
        id: "splitBoilerPlus",
        on: "burst",
        effects: [{ kind: "damage", target: "allEnemies", amount: 20 }],
    },
];

export const PASSIVES: Readonly<Record<string, PassiveDef>> = Object.fromEntries(
    DEFINITIONS.map((passive) => [passive.id, passive])
);

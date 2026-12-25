import type { EnemyDef } from "../engine";

const DEFINITIONS: readonly EnemyDef[] = [
    {
        id: "lanternEel",
        maxHp: 30,
        moves: [
            { id: "bite", effects: [{ kind: "damage", target: "player", amount: 9 }] },
            {
                id: "dazzle",
                effects: [
                    { kind: "status", target: "player", status: "rust", stacks: 2 },
                    { kind: "damage", target: "player", amount: 6 },
                ],
            },
            { id: "frenzy", effects: [{ kind: "damage", target: "player", amount: 3, times: 3 }] },
        ],
    },
    {
        id: "shellwright",
        maxHp: 54,
        moves: [
            {
                id: "layShell",
                effects: [
                    { kind: "guard", target: "self", amount: 14 },
                    { kind: "pressure", amount: 2 },
                ],
            },
            { id: "hammer", effects: [{ kind: "damage", target: "player", amount: 16 }] },
            {
                id: "guardedStrike",
                effects: [
                    { kind: "damage", target: "player", amount: 10 },
                    { kind: "guard", target: "self", amount: 8 },
                ],
            },
        ],
    },
    {
        id: "rustBellMonk",
        maxHp: 112,
        moves: [
            {
                id: "tollBell",
                effects: [
                    { kind: "pressure", amount: 4 },
                    { kind: "status", target: "player", status: "crack", stacks: 3 },
                ],
            },
            { id: "staffBlow", effects: [{ kind: "damage", target: "player", amount: 18 }] },
            {
                id: "doubleStrike",
                effects: [{ kind: "damage", target: "player", amount: 9, times: 2 }],
            },
            {
                id: "chant",
                effects: [
                    { kind: "guard", target: "self", amount: 12 },
                    { kind: "pressure", amount: 3 },
                    { kind: "damage", target: "player", amount: 6 },
                ],
            },
        ],
    },
    {
        id: "siltLeech",
        maxHp: 16,
        moves: [
            {
                id: "latch",
                effects: [
                    { kind: "damage", target: "player", amount: 4 },
                    { kind: "status", target: "player", status: "leak", stacks: 2 },
                ],
            },
            { id: "swell", effects: [{ kind: "guard", target: "self", amount: 5 }] },
            { id: "tear", effects: [{ kind: "damage", target: "player", amount: 7 }] },
        ],
    },
    {
        id: "wireUrchin",
        maxHp: 22,
        moves: [
            {
                id: "tenseWire",
                effects: [
                    { kind: "guard", target: "self", amount: 6 },
                    { kind: "status", target: "player", status: "crack", stacks: 2 },
                ],
            },
            {
                id: "springSpines",
                effects: [{ kind: "damage", target: "player", amount: 3, times: 3 }],
            },
            { id: "snare", effects: [{ kind: "damage", target: "player", amount: 6 }] },
        ],
    },
    {
        id: "pumpTrooper",
        maxHp: 48,
        moves: [
            {
                id: "pressurize",
                effects: [
                    { kind: "pressure", amount: 3 },
                    { kind: "guard", target: "self", amount: 8 },
                ],
            },
            { id: "piston", effects: [{ kind: "damage", target: "player", amount: 13 }] },
            { id: "ventSteam", effects: [{ kind: "damage", target: "player", amount: 8 }] },
        ],
    },
    {
        id: "drownedChorister",
        maxHp: 42,
        moves: [
            {
                id: "bassNote",
                effects: [
                    { kind: "pressure", amount: 2 },
                    { kind: "status", target: "player", status: "rust", stacks: 2 },
                ],
            },
            { id: "harmony", effects: [{ kind: "damage", target: "player", amount: 12 }] },
            {
                id: "heldNote",
                effects: [{ kind: "damage", target: "player", amount: 5, times: 3 }],
            },
        ],
    },
    {
        id: "anchorWarden",
        maxHp: 80,
        moves: [
            { id: "anchorSwing", effects: [{ kind: "damage", target: "player", amount: 14 }] },
            {
                id: "dragChain",
                effects: [
                    { kind: "damage", target: "player", amount: 5 },
                    { kind: "status", target: "player", status: "crack", stacks: 3 },
                ],
            },
            { id: "digIn", effects: [{ kind: "guard", target: "self", amount: 14 }] },
            { id: "anchorSlam", effects: [{ kind: "damage", target: "player", amount: 18 }] },
        ],
    },
    {
        id: "sluiceCrab",
        maxHp: 140,
        moves: [
            { id: "dropGate", effects: [{ kind: "guard", target: "self", amount: 18 }] },
            { id: "pincer", effects: [{ kind: "damage", target: "player", amount: 10, times: 2 }] },
            {
                id: "openSluice",
                effects: [
                    { kind: "pressure", amount: 4 },
                    { kind: "damage", target: "player", amount: 8 },
                ],
            },
            { id: "sweepClaw", effects: [{ kind: "damage", target: "player", amount: 20 }] },
        ],
    },
    {
        id: "tideDispatcher",
        maxHp: 120,
        moves: [
            { id: "setClock", effects: [{ kind: "pressure", amount: 3 }] },
            { id: "floodTide", effects: [{ kind: "damage", target: "player", amount: 18 }] },
            {
                id: "ebbTide",
                effects: [
                    { kind: "guard", target: "self", amount: 12 },
                    { kind: "status", target: "player", status: "rust", stacks: 2 },
                ],
            },
            {
                id: "springTide",
                effects: [{ kind: "damage", target: "player", amount: 7, times: 3 }],
            },
        ],
    },
    {
        id: "boilerMother",
        maxHp: 160,
        moves: [
            {
                id: "stoke",
                effects: [
                    { kind: "pressure", amount: 3 },
                    { kind: "guard", target: "self", amount: 10 },
                ],
            },
            {
                id: "steamJet",
                effects: [
                    { kind: "damage", target: "player", amount: 12 },
                    { kind: "status", target: "player", status: "crack", stacks: 2 },
                ],
            },
            { id: "rivetHammer", effects: [{ kind: "damage", target: "player", amount: 20 }] },
            {
                id: "overheat",
                effects: [
                    { kind: "pressure", amount: 2 },
                    { kind: "damage", target: "player", amount: 6, times: 3 },
                ],
            },
        ],
    },
    {
        id: "sunkenBell",
        maxHp: 250,
        moves: [
            { id: "firstToll", effects: [{ kind: "pressure", amount: 4 }] },
            {
                id: "resonance",
                effects: [{ kind: "damage", target: "player", amount: { perPressure: 3 } }],
            },
            {
                id: "fissure",
                effects: [
                    { kind: "damage", target: "player", amount: 10 },
                    { kind: "status", target: "player", status: "crack", stacks: 3 },
                ],
            },
            {
                id: "hush",
                effects: [
                    { kind: "guard", target: "self", amount: 16 },
                    { kind: "status", target: "player", status: "rust", stacks: 2 },
                ],
            },
            {
                id: "finalToll",
                effects: [{ kind: "damage", target: "player", amount: 14, times: 2 }],
            },
        ],
    },
];

export const ENEMIES: Readonly<Record<string, EnemyDef>> = Object.fromEntries(
    DEFINITIONS.map((enemy) => [enemy.id, enemy])
);

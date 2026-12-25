import type { EnemyDef } from "../engine";

const DEFINITIONS: readonly EnemyDef[] = [
    {
        id: "lanternEel",
        maxHp: 32,
        moves: [
            { id: "bite", effects: [{ kind: "damage", target: "player", amount: 9 }] },
            {
                id: "dazzle",
                effects: [
                    { kind: "status", target: "player", status: "rust", stacks: 2 },
                    { kind: "damage", target: "player", amount: 6 },
                ],
            },
            { id: "frenzy", effects: [{ kind: "damage", target: "player", amount: 4, times: 3 }] },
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
        maxHp: 120,
        moves: [
            {
                id: "tollBell",
                effects: [
                    { kind: "pressure", amount: 4 },
                    { kind: "status", target: "player", status: "crack", stacks: 3 },
                ],
            },
            { id: "staffBlow", effects: [{ kind: "damage", target: "player", amount: 20 }] },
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
];

export const ENEMIES: Readonly<Record<string, EnemyDef>> = Object.fromEntries(
    DEFINITIONS.map((enemy) => [enemy.id, enemy])
);

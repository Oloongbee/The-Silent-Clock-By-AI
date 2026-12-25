import type { CardDef } from "../engine";

type Changes = Partial<Pick<CardDef, "cost" | "effects">>;

/** 键是原版 id，只写与原版不同的字段。 */
const CHANGES: Readonly<Record<string, Changes>> = {
    hook: { effects: [{ kind: "damage", target: "chosen", amount: 10 }] },
    brace: { effects: [{ kind: "guard", target: "self", amount: 8 }] },
    exhale: { effects: [{ kind: "draw", count: 2 }] },
    anchorDrop: {
        effects: [{ kind: "damage", target: "chosen", amount: 19, highPressureBonus: 8 }],
    },
    prySeam: {
        effects: [
            { kind: "damage", target: "chosen", amount: 5 },
            { kind: "status", target: "chosen", status: "crack", stacks: 3 },
        ],
    },
    rivetBurst: { effects: [{ kind: "damage", target: "chosen", amount: 4, times: 3 }] },
    dragnet: { effects: [{ kind: "damage", target: "allEnemies", amount: 8 }] },
    sealPlate: {
        effects: [
            { kind: "guard", target: "self", amount: 16 },
            { kind: "draw", count: 1, when: "highPressure" },
        ],
    },
    puncture: { effects: [{ kind: "status", target: "chosen", status: "leak", stacks: 4 }] },
    ballast: {
        effects: [
            { kind: "gainAir", amount: 1 },
            { kind: "draw", count: 2 },
        ],
    },
    ventValve: { effects: [{ kind: "ventAll", guardPerPoint: 3 }] },
    brine: { effects: [{ kind: "status", target: "allEnemies", status: "rust", stacks: 3 }] },
    deepBreath: { effects: [{ kind: "draw", count: 4 }] },
    implode: {
        effects: [{ kind: "damage", target: "allEnemies", amount: 12, highPressureBonus: 10 }],
    },
    thickGlass: { effects: [{ kind: "raisePressureLimit", amount: 4 }] },
    bellToll: { effects: [{ kind: "damage", target: "chosen", amount: { perPressure: 5 } }] },
    weldTorch: {
        effects: [
            { kind: "damage", target: "chosen", amount: 8 },
            { kind: "status", target: "chosen", status: "crack", stacks: 3, when: "highPressure" },
        ],
    },
    redLine: {
        effects: [
            { kind: "damage", target: "chosen", amount: 5 },
            { kind: "damage", target: "chosen", amount: 6, when: "highPressure" },
        ],
    },
    winch: {
        effects: [
            { kind: "draw", count: 3 },
            { kind: "gainAir", amount: 1, when: "highPressure" },
        ],
    },
    fullHold: {
        effects: [
            { kind: "guard", target: "self", amount: 12 },
            { kind: "guard", target: "self", amount: 8, when: "highPressure" },
        ],
    },
    cutCable: {
        effects: [
            { kind: "damage", target: "chosen", amount: 40 },
            { kind: "draw", count: 1, when: "highPressure" },
        ],
    },
    splitBoiler: { effects: [{ kind: "grantPassive", passiveId: "splitBoilerPlus" }] },
};

export function upgradesOf(cards: readonly CardDef[]): CardDef[] {
    return cards.map((card) => {
        const changes = CHANGES[card.id];
        if (!changes) throw new Error(`missing upgrade: ${card.id}`);
        return { ...card, ...changes, id: `${card.id}Plus`, upgradeOf: card.id };
    });
}

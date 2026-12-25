/** 整局的启发式玩家：选路线、选牌、花钱、处理气穴和遗迹。 */
import { availableRooms, canUpgrade, RUN_RULES } from "../src/engine/run";
import type { Lane, MapRoom, RuinOption, RunCommand, RunDb, RunState } from "../src/engine/run";
import type { Dice } from "../src/engine/run/dice";

export const ROUTES = ["shallow", "balanced", "deep"] as const;
export type Route = (typeof ROUTES)[number];

/** 只扣分不加分，否则偏好某条水道的策略会为了多打架而绕开遗迹和商贩。 */
const LANE_TASTE: Readonly<Record<Route, Readonly<Record<Lane, number>>>> = {
    shallow: { shallow: 0, middle: -2, deep: -5 },
    balanced: { shallow: 0, middle: 0, deep: 0 },
    deep: { shallow: -5, middle: -2, deep: 0 },
};
const REMOVABLE = ["hook", "brace"];

/**
 * 往起始牌组加入这张牌后，后两个区域平均每场少掉的血；第二个数是强化后再少掉的。
 * 改了卡牌数值就要重新测量。只看一步的 bot 用不好抽牌，这类牌的实测值更低，统一按 -2 计以保留样本。
 */
const CARD_RATINGS: Readonly<Record<string, readonly [base: number, upgrade: number]>> = {
    hook: [-3, 3],
    brace: [-1.4, 5],
    exhale: [-1.5, 2],
    prySeam: [0, 5.5],
    dragnet: [-1, 3],
    puncture: [4.3, 2.5],
    sealPlate: [-1.3, 6],
    brine: [1.5, 11],
    ventValve: [0, 4.5],
    rivetBurst: [0, 3],
    weldTorch: [0, 5],
    redLine: [6.5, 2.5],
    deepBreath: [-2, 0],
    ballast: [9, 5],
    anchorDrop: [-1, 5.5],
    thickGlass: [-2, 0],
    winch: [-2, 0],
    fullHold: [1, 5.5],
    bellToll: [-0.5, 5.5],
    implode: [1.5, 5],
    cutCable: [0, 5],
    splitBoiler: [-2, 0],
};
/** 每多一张同名牌扣的分。 */
const COPY_COST = 1;
/** 给评分加的随机浮动。没有它，评分低的牌永远不会被选，报表里就看不出它们的强弱。 */
const PICK_NOISE = 3;

function hpRatio(run: RunState): number {
    return run.hp / run.maxHp;
}

function roomValue(run: RunState, room: MapRoom, route: Route): number {
    const missing = 1 - hpRatio(run);
    // 血越少，越不该带着水压开战。
    const danger = { shallow: 0, middle: 3, deep: 8 }[room.lane] * Math.max(0, missing - 0.35);
    const taste = LANE_TASTE[route][room.lane] - danger * 2;
    switch (room.type) {
        case "battle":
            return 4 + taste - missing * 4;
        case "elite":
            return (missing < 0.3 ? 6 : -8) + taste - missing * 6;
        case "airPocket":
            return 4 + missing * 10;
        case "merchant":
            return run.coins >= 90 ? 7 : 3;
        case "ruin":
            return 5;
        case "boss":
            return 0;
    }
}

function chooseRoom(run: RunState, route: Route): RunCommand {
    const known = new Map<string, number>();
    const routeValue = (room: MapRoom): number => {
        const cached = known.get(room.id);
        if (cached !== undefined) return cached;
        const next = run.rooms.filter((other) => room.next.includes(other.id)).map(routeValue);
        const value = roomValue(run, room, route) + (next.length > 0 ? Math.max(...next) : 0);
        known.set(room.id, value);
        return value;
    };
    const [best] = [...availableRooms(run)].sort(
        (left, right) => routeValue(right) - routeValue(left)
    );
    if (!best) throw new Error("no reachable room");
    return { type: "enterRoom", roomId: best.id };
}

function baseIdOf(db: RunDb, defId: string): string {
    return db.battle.cards[defId]?.upgradeOf ?? defId;
}

function pickScore(db: RunDb, run: RunState, defId: string, dice: Dice): number {
    const copies = run.deck.filter((card) => baseIdOf(db, card.defId) === defId).length;
    const bloat = Math.max(0, run.deck.length - 20) * 0.3;
    const noise = (dice.next() * 2 - 1) * PICK_NOISE;
    return (CARD_RATINGS[defId]?.[0] ?? 0) + noise - copies * COPY_COST - bloat;
}

function chooseCard(
    db: RunDb,
    run: RunState,
    choices: readonly string[],
    dice: Dice
): string | null {
    let best: string | null = null;
    let bestScore = 0;
    for (const defId of choices) {
        const value = pickScore(db, run, defId, dice);
        if (value > bestScore) {
            best = defId;
            bestScore = value;
        }
    }
    return best;
}

function bestUpgrade(db: RunDb, run: RunState): string | null {
    let best: string | null = null;
    let bestGain = -Infinity;
    for (const { uid, defId } of run.deck) {
        if (!canUpgrade(db, defId)) continue;
        const gain = CARD_RATINGS[defId]?.[1] ?? 0;
        if (gain > bestGain) {
            best = uid;
            bestGain = gain;
        }
    }
    return best;
}

function worstCard(run: RunState): string | null {
    if (run.deck.length <= RUN_RULES.minDeckSize) return null;
    for (const defId of REMOVABLE) {
        const found = run.deck.find((card) => card.defId === defId);
        if (found) return found.uid;
    }
    return null;
}

function shop(db: RunDb, run: RunState, dice: Dice): RunCommand {
    const { stage } = run;
    if (stage.kind !== "merchant") throw new Error("not at a merchant");
    const affordable = (price: number) => price <= run.coins;

    const relicIndex = stage.relics.findIndex((item) => !item.sold && affordable(item.price));
    if (relicIndex >= 0) return { type: "buyRelic", index: relicIndex };

    const worst = worstCard(run);
    if (!stage.removalUsed && worst !== null && affordable(stage.removalPrice)) {
        return { type: "buyRemoval", cardUid: worst };
    }
    let bestIndex = -1;
    let bestScore = 2;
    stage.cards.forEach((item, index) => {
        const value = pickScore(db, run, item.id, dice);
        if (item.sold || !affordable(item.price) || value <= bestScore) return;
        bestIndex = index;
        bestScore = value;
    });
    return bestIndex >= 0 ? { type: "buyCard", index: bestIndex } : { type: "leaveRoom" };
}

function optionValue(run: RunState, option: RuinOption): number {
    if ((option.cost ?? 0) > run.coins) return -Infinity;
    let total = -(option.cost ?? 0) * 0.1;
    for (const outcome of option.outcomes) {
        switch (outcome.kind) {
            case "coins":
                total += outcome.amount * 0.1;
                break;
            case "hp": {
                const missing = run.maxHp - run.hp;
                // 血少时每点生命更贵。
                const weight = 0.4 + (1 - hpRatio(run)) * 0.8;
                total += Math.min(outcome.amount, missing) * weight;
                break;
            }
            case "maxHp":
                total += outcome.amount * 0.5;
                break;
            case "gainCard":
                total += 3;
                break;
            case "gainRelic":
                total += 11;
                break;
            case "upgradeRandom":
                total += outcome.count * 3;
                break;
            case "pickCard":
                if (outcome.purpose === "upgrade") total += 4;
                else if (worstCard(run) !== null) total += 5;
                break;
        }
    }
    return total;
}

function exploreRuin(db: RunDb, run: RunState): RunCommand {
    const { stage } = run;
    if (stage.kind !== "ruin") throw new Error("not in a ruin");
    if (stage.picking === "upgrade") {
        return { type: "pickDeckCard", cardUid: bestUpgrade(db, run) ?? "" };
    }
    if (stage.picking === "remove") {
        return { type: "pickDeckCard", cardUid: worstCard(run) ?? run.deck[0]?.uid ?? "" };
    }
    if (stage.chosen !== null) return { type: "leaveRoom" };
    const options = db.ruins[stage.ruinId]?.options ?? [];
    const [best] = [...options].sort(
        (left, right) => optionValue(run, right) - optionValue(run, left)
    );
    return { type: "chooseRuinOption", optionId: best?.id ?? "" };
}

/** 战斗阶段不归这里管，由调用方打完后提交 finishBattle。 */
export function chooseRunCommand(db: RunDb, run: RunState, route: Route, dice: Dice): RunCommand {
    const { stage } = run;
    switch (stage.kind) {
        case "map":
            return chooseRoom(run, route);
        case "reward":
            return { type: "chooseReward", cardId: chooseCard(db, run, stage.cardChoices, dice) };
        case "merchant":
            return shop(db, run, dice);
        case "airPocket": {
            const upgrade = bestUpgrade(db, run);
            // 首领门前按更高的血线休息。
            const nextIsBoss = run.rooms.some(
                (room) => room.id === run.roomId && room.floor === RUN_RULES.floorsPerRegion
            );
            const restBelow = nextIsBoss ? 0.8 : 0.65;
            if (upgrade === null || hpRatio(run) < restBelow) return { type: "rest" };
            return { type: "upgradeCard", cardUid: upgrade };
        }
        case "ruin":
            return exploreRuin(db, run);
        case "battle":
        case "won":
        case "lost":
            throw new Error(`no run command at stage ${stage.kind}`);
    }
}

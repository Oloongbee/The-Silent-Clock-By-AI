/** 只向前看一步的启发式玩家：逐个试打手牌，按打完后的局面打分。 */
import { canPlayCard, previewIntent, RULES, step } from "../src/engine";
import type { BattleState, Command, ContentDb, PlayerState, StepResult } from "../src/engine";

/** 1 分约等于对敌人造成 1 点伤害。 */
export const BOT_WEIGHTS = {
    /** 少挨 1 点伤害。 */
    threat: 2.2,
    burstPerHp: 5.5,
    draw: 2.8,
    enemyGuard: 0.2,
    crack: 4,
    leak: 9,
    rust: 1.1,
    air: 1.1,
    pressureLimit: 1.5,
    /** 水压贴近上限时后续的牌会打不出手。 */
    crowded: 3,
    crowdedWithin: 3,
    /** 新获得的持续效果按预计触发几次折算。 */
    passiveUses: 0.25,
};
export type BotWeights = typeof BOT_WEIGHTS;

function burstLoss(player: PlayerState): number {
    return player.nextBurstLoss ?? RULES.burstHpLoss;
}

function incoming(content: ContentDb, state: BattleState): { damage: number; pressure: number } {
    let damage = 0;
    let pressure = 0;
    for (const enemy of state.enemies) {
        if (enemy.hp <= 0) continue;
        const intent = previewIntent(content, state, enemy.uid);
        damage += (intent.attack?.amount ?? 0) * (intent.attack?.times ?? 0);
        pressure += intent.pressure ?? 0;
    }
    return { damage, pressure };
}

/** 现在结束回合预计要付出的生命（缓冲挡不住的攻击，加上敌人抬压引发的爆压）。 */
function threat(content: ContentDb, state: BattleState): number {
    const { damage, pressure } = incoming(content, state);
    const { player } = state;
    const settled = Math.max(0, player.pressure - player.pressureDecayPerTurn);
    const bursts = pressure > 0 && settled + pressure > player.pressureLimit;
    return Math.max(0, damage - player.guard) + (bursts ? burstLoss(player) : 0);
}

/** 只给这一步新获得的持续效果计分，否则敌人掉血会让已有的贬值，bot 反而不敢进攻。 */
function passiveValue(content: ContentDb, state: BattleState, passiveId: string): number {
    const alive = state.enemies.filter((enemy) => enemy.hp > 0);
    const enemyHp = alive.reduce((sum, enemy) => sum + enemy.hp, 0);
    let total = 0;
    for (const effect of content.passives[passiveId]?.effects ?? []) {
        if (effect.kind !== "damage" || typeof effect.amount !== "number") continue;
        total += Math.min(effect.amount * alive.length, enemyHp * 0.25);
    }
    return total;
}

function score(
    content: ContentDb,
    before: BattleState,
    result: StepResult,
    weights: BotWeights
): number {
    const after = result.state;
    if (after.phase === "won") return 10000;
    if (after.phase === "lost") return -10000;

    let total = (threat(content, before) - threat(content, after)) * weights.threat;
    for (const event of result.events) {
        if (event.type === "enemyDefeated") total += 100;
        // 快死时爆压等于自杀。
        if (event.type === "pressureBurst") {
            total -= event.hpLost * weights.burstPerHp * (after.player.hp <= 10 ? 2 : 1);
        }
        // 没气了，抽到的牌多半打不出去。
        if (event.type === "cardDrawn") total += weights.draw * Math.min(1, after.player.air / 2);
        if (event.type === "passiveGranted") {
            total += passiveValue(content, after, event.passive.defId) * weights.passiveUses;
        }
    }
    before.enemies.forEach((enemy, index) => {
        const next = after.enemies[index];
        if (!next || enemy.hp <= 0) return;
        total += enemy.hp - next.hp + (enemy.guard - next.guard) * weights.enemyGuard;
        if (next.hp <= 0) return;
        for (const status of ["crack", "leak", "rust"] as const) {
            total += (next.statuses[status] - enemy.statuses[status]) * weights[status];
        }
    });
    const crowded = ({ pressure, pressureLimit }: PlayerState) =>
        Math.max(0, pressure - pressureLimit + weights.crowdedWithin);
    total += (after.player.air - before.player.air) * weights.air;
    total += (after.player.pressureLimit - before.player.pressureLimit) * weights.pressureLimit;
    total -= (crowded(after.player) - crowded(before.player)) * weights.crowded;
    return total;
}

export function chooseCommand(
    content: ContentDb,
    state: BattleState,
    weights: BotWeights = BOT_WEIGHTS
): Command {
    let best: Command = { type: "endTurn" };
    let bestValue = 0;
    const tried = new Set<string>();

    for (const card of state.hand) {
        if (tried.has(card.defId) || canPlayCard(content, state, card.uid)) continue;
        tried.add(card.defId);
        const def = content.cards[card.defId];
        if (!def) continue;
        const targets =
            def.targeting === "chosen"
                ? state.enemies.filter((enemy) => enemy.hp > 0).map((enemy) => enemy.uid)
                : [undefined];

        for (const targetUid of targets) {
            const command: Command = { type: "playCard", cardUid: card.uid, targetUid };
            const result = step(content, state, command);
            const value = score(content, state, result, weights);
            // 击杀和胜利不按费用折算。
            const weighted = value >= 100 ? value * 10 : value / (def.cost + 0.5);
            if (weighted > bestValue) {
                best = command;
                bestValue = weighted;
            }
        }
    }
    return best;
}

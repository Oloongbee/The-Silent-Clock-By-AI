/** 只向前看一步的启发式玩家：逐个试打手牌，按打完后的局面打分。 */
import { canPlayCard, previewIntent, RULES, step } from "../src/engine";
import type { BattleState, Command, ContentDb, StepResult } from "../src/engine";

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
    const settled = Math.max(0, state.player.pressure - RULES.pressureDecayPerTurn);
    const bursts = pressure > 0 && settled + pressure > state.player.pressureLimit;
    return Math.max(0, damage - state.player.guard) + (bursts ? RULES.burstHpLoss : 0);
}

function score(content: ContentDb, before: BattleState, result: StepResult): number {
    const after = result.state;
    if (after.phase === "won") return 10000;
    if (after.phase === "lost") return -10000;

    let total = (threat(content, before) - threat(content, after)) * 1.6;
    for (const event of result.events) {
        if (event.type === "enemyDefeated") total += 100;
        if (event.type === "pressureBurst") total -= 60;
        if (event.type === "cardDrawn") total += 2;
    }
    before.enemies.forEach((enemy, index) => {
        const next = after.enemies[index];
        if (!next || enemy.hp <= 0) return;
        total += enemy.hp - next.hp + (enemy.guard - next.guard) * 0.5;
        if (next.hp <= 0) return;
        total += (next.statuses.crack - enemy.statuses.crack) * 2;
        total += (next.statuses.leak - enemy.statuses.leak) * 3;
        total += (next.statuses.rust - enemy.statuses.rust) * 0.5;
    });
    total += (after.player.air - before.player.air) * 0.5;
    total += (after.player.pressureLimit - before.player.pressureLimit) * 1.5;
    // 水压贴近上限时后续的牌会打不出手。
    const crowded = (pressure: number) => Math.max(0, pressure - RULES.highPressureAt - 2);
    total -= (crowded(after.player.pressure) - crowded(before.player.pressure)) * 1.5;
    return total;
}

export function chooseCommand(content: ContentDb, state: BattleState): Command {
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
            const value = score(content, state, result);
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

import {
    attackBase,
    attackDamage,
    isEffectActive,
    isHighPressureValue,
    shiftPressure,
} from "./damage";
import { cardDef, enemyDef } from "./state";
import type { BattleState, ContentDb, EnemyState, IntentPreview, MoveDef } from "./types";

export function isHighPressure(state: BattleState): boolean {
    return isHighPressureValue(state.player.pressure, state.player.highPressureAt);
}

/** 不能打出时返回原因的 message key，可以打出时返回 null。 */
export function canPlayCard(
    content: ContentDb,
    state: BattleState,
    cardUid: string
): string | null {
    if (state.phase !== "player") return "errors.battleOver";
    const card = state.hand.find((held) => held.uid === cardUid);
    if (!card) return "errors.cardNotInHand";
    if (cardDef(content, card.defId).cost > state.player.air) return "errors.notEnoughAir";
    return null;
}

interface Hits {
    amount: number;
    times: number;
}

/** 多段数值不一致时合并成一个总数。 */
function combineHits(hits: readonly Hits[]): Hits | null {
    const first = hits[0];
    if (!first) return null;
    if (hits.every((hit) => hit.amount === first.amount)) {
        return { amount: first.amount, times: hits.reduce((sum, hit) => sum + hit.times, 0) };
    }
    return { amount: hits.reduce((sum, hit) => sum + hit.amount * hit.times, 0), times: 1 };
}

/** 计入打出后的水压、锈蚀和目标裂缝；没有伤害效果时返回 null。缺省 targetUid 时不计裂缝。 */
export function previewCardDamage(
    content: ContentDb,
    state: BattleState,
    cardUid: string,
    targetUid?: string
): { amount: number; times: number } | null {
    const card = state.hand.find((held) => held.uid === cardUid);
    if (!card) return null;
    const def = cardDef(content, card.defId);
    const target = state.enemies.find((enemy) => enemy.uid === targetUid);

    const highAt = state.player.highPressureAt;
    let limit = state.player.pressureLimit;
    let pressure = shiftPressure(state.player.pressure, def.pressure, limit).final;
    let rust = state.player.statuses.rust;
    let crack = target?.statuses.crack ?? 0;
    const hits: Hits[] = [];

    for (const effect of def.effects) {
        if (!isEffectActive(effect, pressure, highAt)) continue;
        const onEnemy =
            "target" in effect && (effect.target === "chosen" || effect.target === "allEnemies");
        if (effect.kind === "damage" && onEnemy) {
            const amount = attackDamage(attackBase(effect, pressure, highAt), rust, crack);
            hits.push({ amount, times: effect.times ?? 1 });
        } else if (effect.kind === "status") {
            if (onEnemy && effect.status === "crack" && target) crack += effect.stacks;
            if (!onEnemy && effect.status === "rust") rust += effect.stacks;
        } else if (effect.kind === "pressure") {
            pressure = shiftPressure(pressure, effect.amount, limit).final;
        } else if (effect.kind === "ventAll") {
            pressure = 0;
        } else if (effect.kind === "raisePressureLimit") {
            limit += effect.amount;
        }
    }
    return combineHits(hits);
}

function currentMove(content: ContentDb, enemy: EnemyState): MoveDef {
    const move = enemyDef(content, enemy.defId).moves[enemy.moveIndex];
    if (!move) throw new Error(`invalid move index: ${enemy.moveIndex}`);
    return move;
}

export function previewIntent(
    content: ContentDb,
    state: BattleState,
    enemyUid: string
): IntentPreview {
    const index = state.enemies.findIndex((enemy) => enemy.uid === enemyUid);
    const acting = state.enemies[index];
    if (!acting) throw new Error(`unknown enemy uid: ${enemyUid}`);

    // 按敌人实际行动时的局面推算：水压已回落、玩家已减层，排在前面的敌人已经出手。
    const { pressureLimit: limit, highPressureAt: highAt } = state.player;
    let pressure = Math.max(0, state.player.pressure - state.player.pressureDecayPerTurn);
    let crack = Math.max(0, state.player.statuses.crack - 1);
    for (const earlier of state.enemies.slice(0, index)) {
        if (earlier.hp <= 0) continue;
        for (const effect of currentMove(content, earlier).effects) {
            if (!isEffectActive(effect, pressure, highAt)) continue;
            if (effect.kind === "pressure") {
                pressure = shiftPressure(pressure, effect.amount, limit).final;
            } else if (effect.kind === "status" && effect.target === "player") {
                if (effect.status === "crack") crack += effect.stacks;
            }
        }
    }

    const move = currentMove(content, acting);
    const preview: IntentPreview = { enemyUid, moveId: move.id, statuses: [] };
    const hits: Hits[] = [];
    let rust = acting.statuses.rust;
    for (const effect of move.effects) {
        if (!isEffectActive(effect, pressure, highAt)) continue;
        if (effect.kind === "damage" && effect.target === "player") {
            const amount = attackDamage(attackBase(effect, pressure, highAt), rust, crack);
            hits.push({ amount, times: effect.times ?? 1 });
        } else if (effect.kind === "guard" && effect.target === "self") {
            preview.guard = (preview.guard ?? 0) + effect.amount;
        } else if (effect.kind === "pressure") {
            preview.pressure = (preview.pressure ?? 0) + effect.amount;
            pressure = shiftPressure(pressure, effect.amount, limit).final;
        } else if (effect.kind === "status" && effect.target === "player") {
            preview.statuses.push({ status: effect.status, stacks: effect.stacks });
            if (effect.status === "crack") crack += effect.stacks;
        } else if (effect.kind === "status" && effect.target === "self") {
            if (effect.status === "rust") rust += effect.stacks;
        }
    }
    const attack = combineHits(hits);
    if (attack) preview.attack = attack;
    return preview;
}

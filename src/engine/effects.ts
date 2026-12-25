/** 对一份可变的状态副本做结算，并记录事件。 */
import { attackBase, attackDamage, isEffectActive, shiftPressure } from "./damage";
import type { DamageEffect } from "./damage";
import { shuffle } from "./rng";
import { RULES } from "./rules";
import { PLAYER_UID, STATUS_IDS } from "./types";
import type {
    BattleEvent,
    BattleState,
    ContentDb,
    DamageSource,
    Effect,
    EffectTarget,
    EnemyState,
    PlayerState,
    Statuses,
} from "./types";

export interface Resolution {
    content: ContentDb;
    state: BattleState;
    events: BattleEvent[];
}

/** 效果的发起者和玩家指定的目标；source 为 null 表示玩家出的牌。 */
export interface EffectContext {
    source: EnemyState | null;
    chosen?: EnemyState;
}

type Unit = PlayerState | EnemyState;

export function isOver(run: Resolution): boolean {
    return run.state.phase !== "player";
}

/** 同时发生判败，所以先看玩家。battleEnded 事件由调用方在收尾时发出。 */
function settleOutcome(run: Resolution): void {
    if (isOver(run)) return;
    if (run.state.player.hp <= 0) run.state.phase = "lost";
    else if (run.state.enemies.every((enemy) => enemy.hp <= 0)) run.state.phase = "won";
}

function uidOf(unit: Unit): string {
    return "uid" in unit ? unit.uid : PLAYER_UID;
}

function hurt(
    run: Resolution,
    unit: Unit,
    amount: number,
    source: DamageSource,
    blocked: number
): number {
    const wasAlive = unit.hp > 0;
    const hpLost = Math.min(unit.hp, amount);
    unit.hp -= hpLost;
    const targetUid = uidOf(unit);
    run.events.push({
        type: "damaged",
        targetUid,
        source,
        blocked,
        hpLost,
        hp: unit.hp,
        guard: unit.guard,
    });
    if (wasAlive && unit.hp <= 0 && targetUid !== PLAYER_UID) {
        run.events.push({ type: "enemyDefeated", enemyUid: targetUid });
    }
    return hpLost;
}

function attack(run: Resolution, attacker: Statuses, target: Unit, base: number): void {
    const amount = attackDamage(base, attacker.rust, target.statuses.crack);
    const blocked = Math.min(target.guard, amount);
    target.guard -= blocked;
    hurt(run, target, amount - blocked, "attack", blocked);
}

export function changePressure(run: Resolution, delta: number): void {
    const { player, enemies } = run.state;
    const from = player.pressure;
    const limit = player.pressureLimit;
    const { raised, burst, final } = shiftPressure(from, delta, limit);
    if (raised === from) return;

    player.pressure = raised;
    run.events.push({ type: "pressureChanged", from, to: raised, limit });
    if (burst) {
        run.events.push({
            type: "pressureBurst",
            hpLost: Math.min(player.hp, RULES.burstHpLoss),
        });
        hurt(run, player, RULES.burstHpLoss, "burst", 0);
        player.pressure = final;
        run.events.push({ type: "pressureChanged", from: raised, to: final, limit });
    }
    // 爆压前的这次上升同样触发渗漏；回落不触发。
    if (raised > from) {
        for (const unit of [player, ...enemies]) {
            if (unit.hp > 0 && unit.statuses.leak > 0) {
                hurt(run, unit, unit.statuses.leak, "leak", 0);
            }
        }
    }
    // 爆压和渗漏都结完才判胜负，双方同时倒下时判败。
    settleOutcome(run);
}

export function drawCards(run: Resolution, count: number): void {
    const { state, events } = run;
    for (let i = 0; i < count; i++) {
        if (state.hand.length >= RULES.handLimit) return;
        if (state.drawPile.length === 0) {
            if (state.discardPile.length === 0) return;
            const shuffled = shuffle(state.discardPile, state.rngState);
            state.drawPile = shuffled.items;
            state.rngState = shuffled.state;
            state.discardPile = [];
            events.push({ type: "pileShuffled", count: state.drawPile.length });
        }
        const card = state.drawPile.pop();
        if (!card) return;
        state.hand.push(card);
        events.push({ type: "cardDrawn", card });
    }
}

function targetsOf(run: Resolution, target: EffectTarget, context: EffectContext): Unit[] {
    const { player, enemies } = run.state;
    const pick = (): Unit[] => {
        switch (target) {
            case "chosen":
                if (!context.chosen) throw new Error("effect needs a chosen target");
                return [context.chosen];
            case "allEnemies":
                return enemies;
            case "player":
                return [player];
            case "self":
                return [context.source ?? player];
            default: {
                const unreachable: never = target;
                throw new Error(`unknown target: ${String(unreachable)}`);
            }
        }
    };
    return pick().filter((unit) => unit.hp > 0);
}

function applyDamage(run: Resolution, effect: DamageEffect, context: EffectContext): void {
    const attacker = (context.source ?? run.state.player).statuses;
    const base = attackBase(effect, run.state.player.pressure);
    const targets = targetsOf(run, effect.target, context);
    for (let i = 0; i < (effect.times ?? 1); i++) {
        for (const target of targets) {
            if (isOver(run)) return;
            if (target.hp <= 0) continue;
            attack(run, attacker, target, base);
            settleOutcome(run);
        }
    }
}

function addGuard(run: Resolution, unit: Unit, amount: number): void {
    unit.guard += amount;
    run.events.push({ type: "guardChanged", targetUid: uidOf(unit), guard: unit.guard });
}

function applyEffect(run: Resolution, effect: Effect, context: EffectContext): void {
    const { player } = run.state;
    if (!isEffectActive(effect, player.pressure)) return;

    switch (effect.kind) {
        case "damage":
            applyDamage(run, effect, context);
            return;
        case "guard":
            for (const unit of targetsOf(run, effect.target, context)) {
                addGuard(run, unit, effect.amount);
            }
            return;
        case "status":
            for (const unit of targetsOf(run, effect.target, context)) {
                unit.statuses[effect.status] += effect.stacks;
                run.events.push({
                    type: "statusChanged",
                    targetUid: uidOf(unit),
                    status: effect.status,
                    stacks: unit.statuses[effect.status],
                });
            }
            return;
        case "draw":
            drawCards(run, effect.count);
            return;
        case "gainAir":
            player.air += effect.amount;
            run.events.push({ type: "airChanged", air: player.air });
            return;
        case "pressure":
            changePressure(run, effect.amount);
            return;
        case "ventAll": {
            const points = player.pressure;
            if (points === 0) return;
            changePressure(run, -points);
            addGuard(run, player, points * effect.guardPerPoint);
            return;
        }
        case "raisePressureLimit":
            player.pressureLimit += effect.amount;
            run.events.push({
                type: "pressureChanged",
                from: player.pressure,
                to: player.pressure,
                limit: player.pressureLimit,
            });
            return;
        default: {
            const unreachable: never = effect;
            throw new Error(`unknown effect: ${JSON.stringify(unreachable)}`);
        }
    }
}

export function resolveEffects(
    run: Resolution,
    effects: readonly Effect[],
    context: EffectContext
): void {
    for (const effect of effects) {
        // 敌人可能被自己抬高水压触发的渗漏杀死，死后不再继续这一招。
        if (isOver(run) || (context.source && context.source.hp <= 0)) return;
        applyEffect(run, effect, context);
    }
}

/** 持有者回合结束时减层，并为变化过的状态发事件。 */
export function reportStatusDecay(run: Resolution, unit: Unit, before: Statuses): void {
    for (const status of STATUS_IDS) {
        if (unit.statuses[status] === before[status]) continue;
        run.events.push({
            type: "statusChanged",
            targetUid: uidOf(unit),
            status,
            stacks: unit.statuses[status],
        });
    }
}

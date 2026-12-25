/** 对一份可变的状态副本做结算，并记录事件。 */
import {
    attackBase,
    attackDamage,
    isEffectActive,
    isHighPressureValue,
    nextBurstDamage,
    shiftPressure,
} from "./damage";
import type { DamageEffect } from "./damage";
import { shuffle } from "./rng";
import { RULES } from "./rules";
import { passiveDef } from "./state";
import { PLAYER_UID, STATUS_IDS } from "./types";
import type {
    BattleEvent,
    BattleState,
    ContentDb,
    DamageSource,
    Effect,
    EffectTarget,
    EnemyState,
    PassiveInstance,
    PlayerState,
    Statuses,
    TriggerPoint,
} from "./types";

export interface Resolution {
    content: ContentDb;
    state: BattleState;
    events: BattleEvent[];
    /** 已触发、等当前效果结算完再处理的持续效果。 */
    queue: PassiveInstance[];
    /** 正在结算持续效果；期间的变化不再触发其他持续效果。 */
    insidePassive: boolean;
}

export function startResolution(content: ContentDb, state: BattleState): Resolution {
    return { content, state, events: [], queue: [], insidePassive: false };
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

export function trigger(run: Resolution, point: TriggerPoint): void {
    if (run.insidePassive) return;
    for (const passive of run.state.player.passives) {
        if (passiveDef(run.content, passive.defId).on === point) run.queue.push(passive);
    }
}

/** 在引发触发的效果结算完之后调用。 */
export function settleTriggers(run: Resolution): void {
    if (run.insidePassive) return;
    run.insidePassive = true;
    for (const passive of run.queue.splice(0)) {
        if (isOver(run)) break;
        const def = passiveDef(run.content, passive.defId);
        // 同一个效果可能让它排队多次，所以次数在结算时才检查。
        if (def.limit !== undefined && passive.timesTriggered >= def.limit) continue;
        const { pressure, highPressureAt } = run.state.player;
        // 条件都不满足时等于没发生：不发事件，也不占用次数。
        if (!def.effects.some((effect) => isEffectActive(effect, pressure, highPressureAt))) {
            continue;
        }
        passive.timesTriggered += 1;
        run.events.push({ type: "passiveTriggered", passive: { ...passive } });
        resolveEffects(run, def.effects, { source: null });
    }
    run.insidePassive = false;
}

/** 持续效果在战斗中不会被移除，所以按个数编号不会重复。 */
export function addPassive(player: PlayerState, defId: string): PassiveInstance {
    const passive = { uid: `passive${player.passives.length + 1}`, defId, timesTriggered: 0 };
    player.passives.push(passive);
    return passive;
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
        trigger(run, "enemyDefeated");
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
    const { pressure: from, pressureLimit: limit, highPressureAt: highAt } = player;
    const { raised, burst, final } = shiftPressure(from, delta, limit);
    if (raised === from) return;

    player.pressure = raised;
    run.events.push({ type: "pressureChanged", from, to: raised, limit });
    if (!isHighPressureValue(from, highAt) && isHighPressureValue(raised, highAt)) {
        trigger(run, "enteredHighPressure");
    }
    if (burst) {
        const loss = nextBurstDamage(player);
        player.nextBurstLoss = null;
        run.events.push({ type: "pressureBurst", hpLost: Math.min(player.hp, loss) });
        hurt(run, player, loss, "burst", 0);
        trigger(run, "burst");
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
    const { player } = run.state;
    const attacker = (context.source ?? player).statuses;
    const base = attackBase(effect, player.pressure, player.highPressureAt);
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
    if (!isEffectActive(effect, player.pressure, player.highPressureAt)) return;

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
        case "grantPassive": {
            const passive = addPassive(player, passiveDef(run.content, effect.passiveId).id);
            run.events.push({ type: "passiveGranted", passive: { ...passive } });
            return;
        }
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
        settleTriggers(run);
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

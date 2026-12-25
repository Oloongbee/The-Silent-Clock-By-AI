/** 结算和预览共用的计算，改这里会同时影响两边。 */
import { RULES } from "./rules";
import type { Amount, Effect, PlayerState } from "./types";

export type DamageEffect = Extract<Effect, { kind: "damage" }>;

export function isHighPressureValue(pressure: number, highAt: number): boolean {
    return pressure >= highAt;
}

export function isEffectActive(effect: Effect, pressure: number, highAt: number): boolean {
    return effect.when !== "highPressure" || isHighPressureValue(pressure, highAt);
}

function resolveAmount(amount: Amount, pressure: number): number {
    return typeof amount === "number" ? amount : amount.perPressure * pressure;
}

/** 单次攻击在状态修正前的数值。 */
export function attackBase(effect: DamageEffect, pressure: number, highAt: number): number {
    const bonus = isHighPressureValue(pressure, highAt) ? (effect.highPressureBonus ?? 0) : 0;
    return resolveAmount(effect.amount, pressure) + bonus;
}

export function attackDamage(base: number, attackerRust: number, targetCrack: number): number {
    return Math.max(0, base - attackerRust + targetCrack);
}

/** raised 是爆压回落之前的水压。 */
export function shiftPressure(
    current: number,
    delta: number,
    limit: number
): { raised: number; burst: boolean; final: number } {
    const raised = Math.max(0, current + delta);
    const burst = raised > current && raised > limit;
    return { raised, burst, final: burst ? RULES.pressureAfterBurst : raised };
}

/** 下一次爆压会失去的生命，已计入首次爆压减伤。 */
export function nextBurstDamage(player: PlayerState): number {
    return player.nextBurstLoss ?? RULES.burstHpLoss;
}

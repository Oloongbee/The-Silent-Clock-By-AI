import type { BattleEvent } from "../engine/types";

/** 每条事件播放后停顿的毫秒数。 */
export const EVENT_PAUSE: Readonly<Record<BattleEvent["type"], number>> = {
    turnStarted: 220,
    cardPlayed: 220,
    cardDrawn: 70,
    cardDiscarded: 45,
    cardExhausted: 140,
    pileShuffled: 180,
    airChanged: 40,
    pressureChanged: 150,
    pressureBurst: 520,
    damaged: 240,
    guardChanged: 130,
    statusChanged: 140,
    enemyActed: 280,
    enemyDefeated: 480,
    passiveGranted: 300,
    passiveTriggered: 260,
    battleEnded: 320,
};

export const REDUCED_MOTION_FACTOR = 0.2;
export const NOTICE_DURATION = 1800;
export const RUN_NOTICE_DURATION = 3200;
export const OVERSHOOT_PAUSE = 380;

export function pauseFor(event: BattleEvent): number {
    const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    // 水压冲过上限的那一下要让人看清指针。
    const overshoot = event.type === "pressureChanged" && event.to > event.limit;
    const pause = overshoot ? OVERSHOOT_PAUSE : EVENT_PAUSE[event.type];
    return Math.round(pause * (reduced ? REDUCED_MOTION_FACTOR : 1));
}

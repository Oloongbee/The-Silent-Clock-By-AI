/** 用真实引擎对局：只靠事件推演出的显示状态，应当和权威状态一致。 */
import { describe, expect, it } from "vitest";
import { CONTENT, RUN_CONTENT } from "../content";
import { canPlayCard, createBattle, step } from "../engine";
import type { BattleState, CardInstance, Command, StepResult } from "../engine/types";
import { applyEvent, openingView } from "./playback";

const RELIC_PASSIVES = Object.values(RUN_CONTENT.relics).flatMap((relic) => relic.passives ?? []);

const uids = (pile: CardInstance[]) => pile.map((card) => card.uid).sort();

/** 去掉事件里不携带的信息（随机状态、牌堆顺序）。 */
function comparable(state: BattleState) {
    return {
        ...state,
        rngState: 0,
        drawPile: uids(state.drawPile),
        discardPile: uids(state.discardPile),
        exhaustPile: uids(state.exhaustPile),
    };
}

function replay(start: BattleState, result: StepResult): void {
    const view = result.events.reduce(
        (current, event) => applyEvent(current, event, result.state),
        start
    );
    expect(comparable(view)).toEqual(comparable(result.state));
}

function nextCommand(state: BattleState, pick: number): Command {
    const playable = state.hand.filter((card) => canPlayCard(CONTENT, state, card.uid) === null);
    const card = playable[pick % Math.max(playable.length, 1)];
    const target = state.enemies.find((enemy) => enemy.hp > 0);
    if (!card || pick % 7 === 0) return { type: "endTurn" };
    return { type: "playCard", cardUid: card.uid, targetUid: target?.uid };
}

describe("事件回放", () => {
    it.each(Object.keys(CONTENT.encounters))("%s 的每一步都能对齐", (encounterId) => {
        const deck = Object.keys(CONTENT.cards);
        for (let seed = 1; seed <= 40; seed += 1) {
            // 一半的局带上全部遗物效果，让触发和首次爆压减伤也走到回放里。
            const relics = seed % 2 ? { passives: RELIC_PASSIVES, firstBurstLoss: 4 } : {};
            const opening = createBattle(CONTENT, { encounterId, deck, seed, ...relics });
            replay(openingView(opening.state, opening.events), opening);
            let state = opening.state;
            for (let move = 0; state.phase === "player" && move < 300; move += 1) {
                const result = step(CONTENT, state, nextCommand(state, seed * 31 + move * 13));
                replay(state, result);
                state = result.state;
            }
        }
    });
});

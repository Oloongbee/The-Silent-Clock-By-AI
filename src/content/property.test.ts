import { describe, expect, it } from "vitest";
import { canPlayCard, createBattle, step } from "../engine";
import type { BattleSetup, BattleState, Command } from "../engine";
import { nextRandom } from "../engine/rng";
import { CONTENT } from "./index";

function deepFreeze<Value>(value: Value): Value {
    if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
        Object.values(value).forEach(deepFreeze);
        Object.freeze(value);
    }
    return value;
}

function legalCommands(state: BattleState): Command[] {
    const commands: Command[] = [{ type: "endTurn" }];
    for (const card of state.hand) {
        if (canPlayCard(CONTENT, state, card.uid)) continue;
        if (CONTENT.cards[card.defId]?.targeting !== "chosen") {
            commands.push({ type: "playCard", cardUid: card.uid });
            continue;
        }
        for (const enemy of state.enemies) {
            if (enemy.hp > 0) {
                commands.push({ type: "playCard", cardUid: card.uid, targetUid: enemy.uid });
            }
        }
    }
    return commands;
}

function assertInvariants(state: BattleState, deckSize: number): void {
    const piles = [state.drawPile, state.hand, state.discardPile, state.exhaustPile];
    const uids = piles.flat().map((card) => card.uid);
    expect(uids).toHaveLength(deckSize);
    expect(new Set(uids).size).toBe(deckSize);
    expect(state.hand.length).toBeLessThanOrEqual(10);
    const { player } = state;
    const numbers = [player.hp, player.guard, player.air, player.pressure];
    for (const unit of [player, ...state.enemies]) {
        numbers.push(unit.hp, unit.guard, ...Object.values(unit.statuses));
    }
    expect(Math.min(...numbers)).toBeGreaterThanOrEqual(0);
    expect(player.pressure).toBeLessThanOrEqual(player.pressureLimit);
}

describe("随机对局性质", () => {
    it("随机打 500 局：卡牌总数守恒、数值不为负、同种子同指令结果深度相等", () => {
        const cardIds = Object.keys(CONTENT.cards);
        const encounterIds = Object.keys(CONTENT.encounters);
        let finished = 0;

        for (let game = 0; game < 500; game++) {
            let random = game;
            const pick = <Item>(items: readonly Item[]): Item => {
                const next = nextRandom(random);
                random = next.state;
                return items[Math.floor(next.value * items.length)] as Item;
            };
            const setup: BattleSetup = {
                encounterId: pick(encounterIds),
                deck: Array.from({ length: 16 }, () => pick(cardIds)),
                seed: game,
            };

            let state = deepFreeze(createBattle(CONTENT, setup).state);
            const commands: Command[] = [];
            while (state.phase === "player" && commands.length < 300) {
                const command = pick(legalCommands(state));
                commands.push(command);
                state = deepFreeze(step(CONTENT, state, command).state);
                assertInvariants(state, setup.deck.length);
            }
            if (state.phase !== "player") finished += 1;

            let replay = createBattle(CONTENT, setup).state;
            for (const command of commands) replay = step(CONTENT, replay, command).state;
            expect(replay).toEqual(state);
        }
        expect(finished).toBeGreaterThan(450);
    }, 60000);
});

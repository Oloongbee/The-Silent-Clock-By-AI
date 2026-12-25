import { describe, expect, it } from "vitest";
import { createBattle } from "../src/engine";
import { CONTENT, STARTER_DECK } from "../src/content";
import { chooseCommand } from "./bot";
import { playGame } from "./simulate";

function opening(hand: readonly string[]) {
    const { state } = createBattle(CONTENT, {
        encounterId: "twinEels",
        deck: STARTER_DECK,
        seed: 1,
    });
    state.hand = hand.map((defId, index) => ({ uid: `h${index}`, defId }));
    return state;
}

describe("自动对战", () => {
    it("有能击杀的攻击时优先击杀", () => {
        const state = opening(["brace", "hook"]);
        const second = state.enemies[1];
        if (second) second.hp = 6;
        expect(chooseCommand(CONTENT, state)).toEqual({
            type: "playCard",
            cardUid: "h1",
            targetUid: "enemy2",
        });
    });

    it("出牌会爆压且收益很低时选择结束回合", () => {
        const state = opening(["hook"]);
        state.player.pressure = 10;
        expect(chooseCommand(CONTENT, state)).toEqual({ type: "endTurn" });
    });

    it("同一种子的对局结果可复现", () => {
        const first = playGame(CONTENT, "shellAndEel", STARTER_DECK, 42);
        expect(playGame(CONTENT, "shellAndEel", STARTER_DECK, 42)).toEqual(first);
    });
});

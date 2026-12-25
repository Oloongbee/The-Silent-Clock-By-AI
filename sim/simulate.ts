import { createBattle, step } from "../src/engine";
import type { BattleState, ContentDb } from "../src/engine";
import { chooseCommand } from "./bot";

const TURN_CAP = 100;

export interface GameResult {
    won: boolean;
    turns: number;
    hp: number;
    bursts: number;
}

export interface Summary {
    games: number;
    winRate: number;
    averageTurns: number;
    averageWinHp: number;
    burstsPerGame: number;
}

/** 超过回合上限按失败计。 */
export function playGame(
    content: ContentDb,
    encounterId: string,
    deck: readonly string[],
    seed: number
): GameResult {
    let state: BattleState = createBattle(content, { encounterId, deck, seed }).state;
    let bursts = 0;
    while (state.phase === "player" && state.turn <= TURN_CAP) {
        const result = step(content, state, chooseCommand(content, state));
        bursts += result.events.filter((event) => event.type === "pressureBurst").length;
        state = result.state;
    }
    return { won: state.phase === "won", turns: state.turn, hp: state.player.hp, bursts };
}

export function summarize(results: readonly GameResult[]): Summary {
    const wins = results.filter((result) => result.won);
    const average = (values: readonly number[]) =>
        values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length;
    return {
        games: results.length,
        winRate: results.length === 0 ? 0 : wins.length / results.length,
        averageTurns: average(results.map((result) => result.turns)),
        averageWinHp: average(wins.map((result) => result.hp)),
        burstsPerGame: average(results.map((result) => result.bursts)),
    };
}

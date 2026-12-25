/** 用法：pnpm sim [每个遭遇的局数] */
import { CONTENT, STARTER_DECK } from "../src/content";
import { playGame, summarize } from "./simulate";

const games = Number(process.argv[2] ?? 500);
if (!Number.isInteger(games) || games <= 0) {
    throw new Error(`局数必须是正整数：${process.argv[2]}`);
}

const rows = Object.keys(CONTENT.encounters).map((encounterId) => {
    const results = Array.from({ length: games }, (_, index) =>
        playGame(CONTENT, encounterId, STARTER_DECK, index + 1)
    );
    const summary = summarize(results);
    return {
        遭遇: encounterId,
        局数: summary.games,
        胜率: `${(summary.winRate * 100).toFixed(1)}%`,
        平均回合: Number(summary.averageTurns.toFixed(2)),
        胜局剩余生命: Number(summary.averageWinHp.toFixed(1)),
        每局爆压: Number(summary.burstsPerGame.toFixed(3)),
    };
});

console.table(rows);

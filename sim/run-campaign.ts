/** 用法：corepack pnpm sim:campaign [每种策略的局数] */
import { availableParallelism } from "node:os";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { RUN_CONTENT } from "../src/content";
import { playRun } from "./campaign";
import type { RunRecord } from "./campaign";
import { cardTable, deaths, encounterTable, overview, regionLosses, relicTable } from "./report";
import { ROUTES } from "./runBot";

const DIVER_ID = "salvager";
const MAX_THREADS = 4;
/** 局数少时开线程的开销比省下的时间多。 */
const GAMES_PER_THREAD = 200;

interface Slice {
    first: number;
    last: number;
}

function playSlice({ first, last }: Slice): RunRecord[] {
    return ROUTES.flatMap((route) =>
        Array.from({ length: last - first + 1 }, (_, offset) =>
            playRun(RUN_CONTENT, DIVER_ID, first + offset, route)
        )
    );
}

function runInWorker(slice: Slice): Promise<RunRecord[]> {
    return new Promise((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: slice });
        worker.once("message", resolve);
        worker.once("error", reject);
    });
}

async function playAll(games: number): Promise<RunRecord[]> {
    const threads = Math.min(
        MAX_THREADS,
        availableParallelism(),
        Math.ceil(games / GAMES_PER_THREAD)
    );
    if (threads <= 1) return playSlice({ first: 1, last: games });
    const size = Math.ceil(games / threads);
    const slices = Array.from({ length: threads }, (_, index) => ({
        first: index * size + 1,
        last: Math.min(games, (index + 1) * size),
    }));
    return (await Promise.all(slices.map(runInWorker))).flat();
}

async function main(): Promise<void> {
    const games = Number(process.argv[2] ?? 2000);
    if (!Number.isInteger(games) || games <= 0) {
        throw new Error(`局数必须是正整数：${process.argv[2]}`);
    }
    const startedAt = performance.now();
    const records = await playAll(games);
    const pool = RUN_CONTENT.divers[DIVER_ID]?.cardPool ?? [];

    console.table(overview(records, RUN_CONTENT.regions.length));
    console.table(deaths(records));
    console.table(regionLosses(records, RUN_CONTENT));
    console.table(encounterTable(records, RUN_CONTENT));
    console.table(cardTable(records, pool));
    console.table(relicTable(records, Object.keys(RUN_CONTENT.relics)));
    console.log(`用时 ${((performance.now() - startedAt) / 1000).toFixed(1)} 秒`);
}

if (isMainThread) await main();
else parentPort?.postMessage(playSlice(workerData as Slice));

import { GameError } from "../errors";
import { Dice } from "./dice";
import { draftOf, gainCard, roll, setHp, upgradeCard } from "./draft";
import type { RunDraft } from "./draft";
import { finishBattle, resolveEncounter } from "./fights";
import { diverDef, expectStage, regionDef, relicDef, roomHere } from "./lookup";
import { generateMap } from "./map";
import { availableRooms, laneInfo, restHeal } from "./queries";
import { chooseRuinOption, pickDeckCard } from "./ruins";
import { buyCard, buyRelic, buyRemoval, openShop } from "./shop";
import type {
    MapRoom,
    RunCommand,
    RunDb,
    RunRng,
    RunStage,
    RunState,
    RunStepResult,
} from "./types";

function splitStreams(seed: number): RunRng {
    const dice = new Dice(seed);
    return { battle: dice.seed(), map: dice.seed(), reward: dice.seed() };
}

/** 状态里只有当前区域的路线，所以先用“在上张图里但没走到”的，再用不在图里的，最后才重复刚去过的。 */
function rankRuins(run: RunState, shuffled: readonly string[]): string[] {
    const visited = new Set(run.path);
    const rank = new Map<string, number>();
    for (const room of run.rooms) {
        if (room.ruinId === undefined) continue;
        rank.set(room.ruinId, Math.max(rank.get(room.ruinId) ?? 0, visited.has(room.id) ? 2 : 0));
    }
    const rankOf = (ruinId: string) => rank.get(ruinId) ?? 1;
    return [...shuffled].sort((left, right) => rankOf(left) - rankOf(right));
}

function enterRegion(draft: RunDraft, regionIndex: number): void {
    const { db, run, events } = draft;
    const region = regionDef(db, regionIndex);
    run.rooms = roll(draft, "map", (dice) => {
        const ruins = rankRuins(run, dice.shuffled(Object.keys(db.ruins)));
        return generateMap(dice, { regionIndex, region, ruins });
    });
    run.regionIndex = regionIndex;
    run.roomId = null;
    run.path = [];
    run.stage = { kind: "map" };
    events.push({ type: "regionEntered", regionIndex });
}

export function createRun(db: RunDb, diverId: string, seed: number): RunStepResult {
    const diver = diverDef(db, diverId);
    const draft = draftOf(db, {
        seed: seed >>> 0,
        diverId,
        rng: splitStreams(seed >>> 0),
        hp: diver.maxHp,
        maxHp: diver.maxHp,
        coins: 0,
        deck: diver.starterDeck.map((defId, index) => ({ uid: `c${index + 1}`, defId })),
        nextCardUid: diver.starterDeck.length + 1,
        relics: [relicDef(db, diver.starterRelic).id],
        regionIndex: 0,
        rooms: [],
        roomId: null,
        path: [],
        removalsBought: 0,
        stage: { kind: "map" },
        stats: { roomsVisited: 0, battlesWon: 0, elitesWon: 0, deepRooms: 0 },
    });
    enterRegion(draft, 0);
    return { run: draft.run, events: draft.events };
}

function enterRoom(draft: RunDraft, roomId: string): void {
    const { db, run, events } = draft;
    expectStage(run, "map");
    const target = availableRooms(run).find((candidate) => candidate.id === roomId);
    if (!target) throw new GameError("errors.roomUnreachable");

    let room = target;
    if (target.encounterId !== undefined) {
        const encounterId = resolveEncounter(db, run, target);
        if (encounterId !== target.encounterId) {
            room = { ...target, encounterId };
            run.rooms = run.rooms.map((other) => (other.id === roomId ? room : other));
        }
    }
    run.roomId = room.id;
    run.path = [...run.path, room.id];
    run.stats.roomsVisited += 1;
    if (room.lane === "deep") run.stats.deepRooms += 1;
    events.push({ type: "roomEntered", room });
    run.stage = openRoom(draft, room);
}

function openRoom(draft: RunDraft, room: MapRoom): RunStage {
    switch (room.type) {
        case "battle":
        case "elite":
        case "boss":
            return {
                kind: "battle",
                encounterId: room.encounterId ?? "",
                pressure: laneInfo(room.lane, room.type === "boss").pressure,
                seed: roll(draft, "battle", (dice) => dice.seed()),
            };
        case "merchant":
            return openShop(draft);
        case "airPocket":
            return { kind: "airPocket" };
        case "ruin":
            return { kind: "ruin", ruinId: room.ruinId ?? "", chosen: null, picking: null };
        default: {
            const unreachable: never = room.type;
            throw new Error(`unknown room type: ${String(unreachable)}`);
        }
    }
}

function chooseReward(draft: RunDraft, cardId: string | null): void {
    const { run } = draft;
    const stage = expectStage(run, "reward");
    if (cardId !== null) {
        if (!stage.cardChoices.includes(cardId)) throw new GameError("errors.invalidOption");
        gainCard(draft, cardId);
    }
    if (roomHere(run).type === "boss") enterRegion(draft, run.regionIndex + 1);
    else run.stage = { kind: "map" };
}

function leaveRoom({ run }: RunDraft): void {
    const { stage } = run;
    const settledRuin = stage.kind === "ruin" && stage.chosen !== null && stage.picking === null;
    if (stage.kind !== "merchant" && !settledRuin) throw new GameError("errors.wrongStage");
    run.stage = { kind: "map" };
}

function execute(draft: RunDraft, command: RunCommand): void {
    const { run } = draft;
    switch (command.type) {
        case "enterRoom":
            return enterRoom(draft, command.roomId);
        case "finishBattle":
            return finishBattle(draft, command.won, command.hp);
        case "chooseReward":
            return chooseReward(draft, command.cardId);
        case "buyCard":
            return buyCard(draft, expectStage(run, "merchant"), command.index);
        case "buyRelic":
            return buyRelic(draft, expectStage(run, "merchant"), command.index);
        case "buyRemoval":
            return buyRemoval(draft, expectStage(run, "merchant"), command.cardUid);
        case "rest":
            expectStage(run, "airPocket");
            setHp(draft, run.hp + restHeal(run));
            run.stage = { kind: "map" };
            return;
        case "upgradeCard":
            expectStage(run, "airPocket");
            upgradeCard(draft, command.cardUid);
            run.stage = { kind: "map" };
            return;
        case "chooseRuinOption": {
            const stage = expectStage(run, "ruin");
            if (stage.chosen !== null) throw new GameError("errors.wrongStage");
            return chooseRuinOption(draft, stage, command.optionId);
        }
        case "pickDeckCard": {
            const stage = expectStage(run, "ruin");
            if (stage.picking === null) throw new GameError("errors.wrongStage");
            return pickDeckCard(draft, stage, command.cardUid);
        }
        case "leaveRoom":
            return leaveRoom(draft);
        default: {
            const unreachable: never = command;
            throw new Error(`unknown command: ${JSON.stringify(unreachable)}`);
        }
    }
}

/** 不修改传入的 run；非法指令抛 GameError。 */
export function runStep(db: RunDb, run: RunState, command: RunCommand): RunStepResult {
    const draft = draftOf(db, run);
    execute(draft, command);
    return { run: draft.run, events: draft.events };
}

export { battleSetupFor } from "./fights";

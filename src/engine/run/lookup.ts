import { GameError } from "../errors";
import { currentRoom } from "./queries";
import type { DiverDef, MapRoom, RegionDef, RelicDef, RunDb, RunStage, RunState } from "./types";

export function diverDef(db: RunDb, diverId: string): DiverDef {
    const def = db.divers[diverId];
    if (!def) throw new Error(`unknown diver: ${diverId}`);
    return def;
}

export function regionDef(db: RunDb, regionIndex: number): RegionDef {
    const def = db.regions[regionIndex];
    if (!def) throw new Error(`unknown region: ${regionIndex}`);
    return def;
}

export function relicDef(db: RunDb, relicId: string): RelicDef {
    const def = db.relics[relicId];
    if (!def) throw new Error(`unknown relic: ${relicId}`);
    return def;
}

export function expectStage<Kind extends RunStage["kind"]>(
    run: RunState,
    kind: Kind
): Extract<RunStage, { kind: Kind }> {
    if (run.stage.kind !== kind) throw new GameError("errors.wrongStage");
    return run.stage as Extract<RunStage, { kind: Kind }>;
}

export function roomHere(run: RunState): MapRoom {
    const room = currentRoom(run);
    if (!room) throw new Error("not inside a room");
    return room;
}

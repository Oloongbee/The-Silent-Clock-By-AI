import type { EncounterDef } from "../engine";

const DEFINITIONS: readonly EncounterDef[] = [
    { id: "eelAndLeech", enemies: ["lanternEel", "siltLeech"] },
    { id: "twinUrchins", enemies: ["wireUrchin", "wireUrchin"], startMoves: [0, 1] },
    { id: "leechTrio", enemies: ["siltLeech", "siltLeech", "siltLeech"], startMoves: [0, 1, 2] },
    { id: "loneShell", enemies: ["shellwright"] },
    { id: "anchorWarden", enemies: ["anchorWarden"] },
    { id: "tideDispatcher", enemies: ["tideDispatcher"] },

    { id: "twinEels", enemies: ["lanternEel", "lanternEel"], startMoves: [0, 1] },
    { id: "shellAndEel", enemies: ["shellwright", "lanternEel"] },
    { id: "pumpAndUrchin", enemies: ["pumpTrooper", "wireUrchin"] },
    { id: "choristerAndLeech", enemies: ["drownedChorister", "siltLeech"] },
    { id: "rustBellMonk", enemies: ["rustBellMonk"] },
    { id: "boilerMother", enemies: ["boilerMother"] },

    { id: "twinPumps", enemies: ["pumpTrooper", "pumpTrooper"], startMoves: [0, 1] },
    { id: "choristerDuo", enemies: ["drownedChorister", "drownedChorister"], startMoves: [0, 1] },
    { id: "shellAndPump", enemies: ["shellwright", "pumpTrooper"], startMoves: [0, 1] },
    { id: "eelTrio", enemies: ["lanternEel", "lanternEel", "lanternEel"], startMoves: [0, 1, 2] },
    { id: "sluiceCrab", enemies: ["sluiceCrab"] },
    { id: "sunkenBell", enemies: ["sunkenBell"] },
];

export const ENCOUNTERS: Readonly<Record<string, EncounterDef>> = Object.fromEntries(
    DEFINITIONS.map((encounter) => [encounter.id, encounter])
);

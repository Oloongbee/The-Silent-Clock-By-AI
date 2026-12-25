import type { EncounterDef } from "../engine";

const DEFINITIONS: readonly EncounterDef[] = [
    { id: "twinEels", enemies: ["lanternEel", "lanternEel"], startMoves: [0, 1] },
    { id: "shellAndEel", enemies: ["shellwright", "lanternEel"] },
    { id: "rustBellMonk", enemies: ["rustBellMonk"] },
];

export const ENCOUNTERS: Readonly<Record<string, EncounterDef>> = Object.fromEntries(
    DEFINITIONS.map((encounter) => [encounter.id, encounter])
);

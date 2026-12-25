import type { RegionDef } from "../engine/run";

export const REGIONS: readonly RegionDef[] = [
    {
        id: "drownedStreet",
        encounters: ["eelAndLeech", "twinUrchins", "leechTrio", "loneShell"],
        elites: ["anchorWarden"],
        boss: "tideDispatcher",
    },
    {
        id: "boilerHall",
        encounters: ["twinEels", "shellAndEel", "pumpAndUrchin", "choristerAndLeech"],
        elites: ["rustBellMonk"],
        boss: "boilerMother",
    },
    {
        id: "bellTower",
        encounters: ["twinPumps", "choristerDuo", "shellAndPump", "eelTrio"],
        elites: ["sluiceCrab"],
        boss: "sunkenBell",
    },
];

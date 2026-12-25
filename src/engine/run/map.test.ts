import { describe, expect, it } from "vitest";
import { Dice } from "./dice";
import { generateMap } from "./map";
import { createRun } from "./run";
import { enter, runDb } from "./testkit";
import { LANES } from "./types";
import type { MapRoom } from "./types";

const SEEDS = 700;
const db = runDb();
const RUINS = Object.keys(db.ruins);

interface Sample {
    label: string;
    rooms: MapRoom[];
    byId: Map<string, MapRoom>;
    nextOf: (room: MapRoom) => MapRoom[];
}

const samples: Sample[] = Array.from({ length: SEEDS }, (_, index) => {
    const regionIndex = index % db.regions.length;
    const region = db.regions[regionIndex];
    if (!region) throw new Error("no region");
    const rooms = generateMap(new Dice(index * 7919), { regionIndex, region, ruins: RUINS });
    const byId = new Map(rooms.map((room) => [room.id, room]));
    return {
        label: `种子 ${index}`,
        rooms,
        byId,
        nextOf: (room) => room.next.flatMap((roomId) => byId.get(roomId) ?? []),
    };
});

/** 从第 1 层出发能走到的房间；blocked 为真的房间不能进。 */
function reachable(sample: Sample, blocked: (room: MapRoom) => boolean = () => false) {
    const seen = new Set<string>();
    const queue = sample.rooms.filter((room) => room.floor === 1 && !blocked(room));
    for (const room of queue) {
        if (seen.has(room.id)) continue;
        seen.add(room.id);
        queue.push(...sample.nextOf(room).filter((next) => !blocked(next)));
    }
    return seen;
}

describe(`地图规则：${SEEDS} 个种子`, () => {
    it("共 8 层普通房间，每层 2 到 3 个且水道不重复，第 9 层只有首领", () => {
        for (const { label, rooms, byId } of samples) {
            expect(byId.size, label).toBe(rooms.length);
            for (let floor = 1; floor <= 8; floor++) {
                const lanes = rooms.filter((room) => room.floor === floor).map((room) => room.lane);
                expect(lanes.length, label).toBeGreaterThanOrEqual(2);
                expect(new Set(lanes).size, label).toBe(lanes.length);
            }
            const top = rooms.filter((room) => room.floor >= 9);
            expect(top, label).toEqual([
                expect.objectContaining({ floor: 9, type: "boss", lane: "middle", next: [] }),
            ]);
        }
    });

    it("连线只到下一层的同一或相邻水道，第 8 层全部连到首领", () => {
        for (const sample of samples) {
            for (const room of sample.rooms) {
                const targets = sample.nextOf(room);
                expect(targets, sample.label).toHaveLength(room.next.length);
                for (const target of targets) {
                    expect(target.floor, sample.label).toBe(room.floor + 1);
                    if (target.type === "boss") continue;
                    const distance = LANES.indexOf(target.lane) - LANES.indexOf(room.lane);
                    expect(Math.abs(distance), sample.label).toBeLessThanOrEqual(1);
                }
                if (room.floor === 8) expect(targets.map((next) => next.type)).toEqual(["boss"]);
            }
        }
    });

    it("每个房间都能从第 1 层走到，也都能通向首领", () => {
        for (const sample of samples) {
            expect(reachable(sample).size, sample.label).toBe(sample.rooms.length);
            // 每个普通房间都有下一层可去，层数有限，因此必然走到首领。
            const stuck = sample.rooms.filter((room) => !room.next.length && room.type !== "boss");
            expect(stuck, sample.label).toEqual([]);
        }
    });

    it("第 1 层全是战斗；第 8 层有气穴，且第 7 层的每个房间都直接连到气穴", () => {
        for (const sample of samples) {
            for (const room of sample.rooms) {
                if (room.floor === 1) expect(room.type, sample.label).toBe("battle");
                if (room.floor !== 7) continue;
                const types = sample.nextOf(room).map((next) => next.type);
                expect(types, sample.label).toContain("airPocket");
            }
        }
    });

    it("前 3 层没有强敌，连线两端不会同为强敌或同为商贩", () => {
        for (const sample of samples) {
            for (const room of sample.rooms) {
                if (room.type === "elite") expect(room.floor, sample.label).toBeGreaterThan(3);
                if (room.type !== "elite" && room.type !== "merchant") continue;
                const types = sample.nextOf(room).map((next) => next.type);
                expect(types, sample.label).not.toContain(room.type);
            }
        }
    });

    it("至少有一个商贩、一个强敌，以及一条不经过强敌的路线", () => {
        for (const sample of samples) {
            const types = sample.rooms.map((room) => room.type);
            expect(types, sample.label).toContain("merchant");
            expect(types, sample.label).toContain("elite");
            const safe = reachable(sample, (room) => room.type === "elite");
            const boss = sample.rooms.find((room) => room.type === "boss");
            expect(safe.has(boss?.id ?? ""), sample.label).toBe(true);
        }
    });

    it("整体比例：战斗约一半，遗迹约两成", () => {
        const all = samples.flatMap((sample) => sample.rooms.filter((room) => room.floor < 9));
        const share = (type: string) =>
            all.filter((room) => room.type === type).length / all.length;
        expect(share("battle")).toBeGreaterThan(0.42);
        expect(share("battle")).toBeLessThan(0.58);
        expect(share("ruin")).toBeGreaterThan(0.15);
        expect(share("ruin")).toBeLessThan(0.25);
    });

    it("战斗房间带遭遇、遗迹房间带遗迹；遭遇轮流发放，一轮用完之前不重复", () => {
        for (const { label, rooms } of samples) {
            const battles = rooms.filter((room) => room.type === "battle");
            for (let i = 0; i + 4 <= battles.length; i += 4) {
                const round = battles.slice(i, i + 4).map((room) => room.encounterId);
                expect(new Set(round).size, label).toBe(4);
            }
            for (const room of rooms) {
                const fights = ["battle", "elite", "boss"].includes(room.type);
                expect(room.encounterId !== undefined, label).toBe(fights);
                expect(room.ruinId !== undefined, label).toBe(room.type === "ruin");
            }
        }
    });
});

describe("沿路线进房间", () => {
    /** 每层随机选一个能去的房间，不打战斗，只看进门时安排的内容。 */
    function walk(seed: number): MapRoom[] {
        const dice = new Dice(seed);
        let { run } = createRun(db, "tester", seed);
        for (let floor = 1; floor <= 8; floor++) {
            const here = run.rooms.find((room) => room.id === run.roomId);
            const options = here?.next ?? run.rooms.filter((r) => r.floor === 1).map((r) => r.id);
            run = { ...enter(db, run, dice.pick(options)), stage: { kind: "map" } };
        }
        return run.path.flatMap((roomId) => run.rooms.find((room) => room.id === roomId) ?? []);
    }

    it("无论走哪条路线，四种普通遭遇都打过之前不会重复，也不会连续两场相同", () => {
        for (let seed = 0; seed < 500; seed++) {
            const fought = walk(seed)
                .filter((room) => room.type === "battle")
                .map((room) => room.encounterId);
            for (let i = 0; i < fought.length; i += 4) {
                const round = fought.slice(i, i + 4);
                expect(new Set(round).size, `种子 ${seed}`).toBe(round.length);
            }
            fought.forEach((encounterId, index) => {
                expect(encounterId, `种子 ${seed}`).not.toBe(fought[index + 1]);
            });
        }
    });
});

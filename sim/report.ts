/** 把整局记录汇总成可以直接打印的表。 */
import type { RunDb } from "../src/engine/run";
import type { FightRecord, RunRecord } from "./campaign";
import { ROUTES } from "./runBot";

type Row = Record<string, string | number>;

function share(part: number, whole: number): string {
    return whole === 0 ? "-" : `${((part / whole) * 100).toFixed(1)}%`;
}

function mean(values: readonly number[]): number {
    if (values.length === 0) return 0;
    return Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1));
}

function deathOf(record: RunRecord): FightRecord | undefined {
    return record.won ? undefined : record.fights.at(-1);
}

export function overview(records: readonly RunRecord[], regionCount: number): Row[] {
    return ROUTES.map((route) => {
        const own = records.filter((record) => record.route === route);
        const row: Row = { 策略: route, 局数: own.length };
        row["通关率"] = share(own.filter((record) => record.won).length, own.length);
        for (let i = 0; i < regionCount; i++) {
            const arrived = own.filter((record) => record.regionIndex >= i);
            const atBoss = own.filter((record) =>
                record.fights.some((fight) => fight.regionIndex === i && fight.roomType === "boss")
            );
            if (i > 0) row[`到达区域${i + 1}`] = share(arrived.length, own.length);
            row[`见到首领${i + 1}`] = share(atBoss.length, own.length);
        }
        const fights = own.flatMap((record) => record.fights);
        row["平均战斗数"] = mean(own.map((record) => record.fights.length));
        const inLanes = fights.filter((fight) => fight.roomType !== "boss");
        const laneShare = (["shallow", "middle", "deep"] as const).map((lane) =>
            Math.round(
                (inLanes.filter((fight) => fight.lane === lane).length / inLanes.length) * 100
            )
        );
        row["浅/中/深 战斗占比"] = laneShare.join("/");
        row["每场回合"] = mean(fights.map((fight) => fight.turns));
        row["牌组张数"] = mean(own.map((record) => record.finalDeckSize));
        row["遗物数"] = mean(own.map((record) => record.relics.length));
        return row;
    });
}

export function deaths(records: readonly RunRecord[]): Row[] {
    return ROUTES.map((route) => {
        const lost = records
            .filter((record) => record.route === route)
            .flatMap((record) => deathOf(record) ?? []);
        const row: Row = { 策略: route, 失败局数: lost.length };
        const names = { battle: "战斗", elite: "强敌", boss: "首领" } as const;
        for (const type of ["battle", "elite", "boss"] as const) {
            const count = lost.filter((fight) => fight.roomType === type).length;
            row[names[type]] = share(count, lost.length);
        }
        const lanes = { shallow: "浅道", middle: "中道", deep: "深道" } as const;
        for (const lane of ["shallow", "middle", "deep"] as const) {
            const count = lost.filter(
                (fight) => fight.roomType !== "boss" && fight.lane === lane
            ).length;
            row[`死在${lanes[lane]}`] = share(count, lost.length);
        }
        return row;
    });
}

export function regionLosses(records: readonly RunRecord[], db: RunDb): Row[] {
    return ROUTES.map((route) => {
        const row: Row = { 策略: route };
        db.regions.forEach((region, index) => {
            const losses = records
                .filter((record) => record.route === route && record.regionIndex >= index)
                .map((record) =>
                    record.fights
                        .filter((fight) => fight.regionIndex === index)
                        .reduce((sum, fight) => sum + fight.hpLost, 0)
                );
            row[`${region.id} 平均掉血`] = mean(losses);
        });
        return row;
    });
}

export function encounterTable(records: readonly RunRecord[], db: RunDb): Row[] {
    const fights = records.flatMap((record) => record.fights);
    const lost = records.filter((record) => !record.won).length;
    return db.regions.flatMap((region) =>
        [...region.encounters, ...region.elites, region.boss].map((encounterId) => {
            const own = fights.filter((fight) => fight.encounterId === encounterId);
            const killed = own.filter((fight) => !fight.won).length;
            return {
                区域: region.id,
                遭遇: encounterId,
                场数: own.length,
                平均回合: mean(own.map((fight) => fight.turns)),
                平均掉血: mean(own.map((fight) => fight.hpLost)),
                单场失败率: share(killed, own.length),
                占全部死亡: share(killed, lost),
            };
        })
    );
}

function holderTable(
    label: string,
    ids: readonly string[],
    records: readonly RunRecord[],
    holds: (record: RunRecord, id: string) => boolean
): Row[] {
    return ids.map((id) => {
        const holders = records.filter((record) => holds(record, id));
        return {
            [label]: id,
            持有局数: holders.length,
            持有时通关率: share(holders.filter((record) => record.won).length, holders.length),
        };
    });
}

/** 起始牌组里已有的牌人人都持有，要看“另外拿过”那一列才有区分度。 */
export function cardTable(records: readonly RunRecord[], pool: readonly string[]): Row[] {
    const picks = records.flatMap((record) => record.picked);
    const rows = holderTable("卡牌", pool, records, (record, id) => record.finalCards.includes(id));
    return rows.map((row, index) => {
        const id = pool[index] ?? "";
        const pickers = records.filter((record) => record.picked.includes(id));
        const offered = records.reduce(
            (sum, record) => sum + record.offered.filter((defId) => defId === id).length,
            0
        );
        const picked = picks.filter((defId) => defId === id).length;
        return {
            ...row,
            被选次数: picked,
            出现时被选: share(picked, offered),
            另外拿过时通关率: share(pickers.filter((record) => record.won).length, pickers.length),
        };
    });
}

export function relicTable(records: readonly RunRecord[], relicIds: readonly string[]): Row[] {
    return holderTable("遗物", relicIds, records, (record, id) => record.relics.includes(id));
}

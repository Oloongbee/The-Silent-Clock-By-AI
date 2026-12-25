/** 战斗房间：挑遭遇、生成战斗参数、结算胜负。 */
import { GameError } from "../errors";
import type { BattleSetup } from "../types";
import { changeCoins, draftOf, ownedRelics, roll, setHp } from "./draft";
import type { RunDraft } from "./draft";
import { diverDef, expectStage, regionDef, roomHere } from "./lookup";
import { laneInfo } from "./queries";
import { rollRewardCards } from "./rewards";
import { gainRandomRelic } from "./ruins";
import { RUN_RULES } from "./rules";
import type { MapRoom, RunDb, RunState } from "./types";

/**
 * 地图上按房间分配遭遇时，无法保证每条路线都不重复，所以进门时再按实际走过的路线换一次。
 */
export function resolveEncounter(db: RunDb, run: RunState, room: MapRoom): string {
    const planned = room.encounterId;
    if (planned === undefined) throw new Error(`room without encounter: ${room.id}`);
    if (room.type !== "battle") return planned;

    const battles = run.rooms.filter((other) => other.type === "battle");
    const fought = run.path.flatMap(
        (roomId) => battles.find((other) => other.id === roomId)?.encounterId ?? []
    );
    const { encounters } = regionDef(db, run.regionIndex);
    const inCycle = fought.length % encounters.length;
    // 刚用完一轮时，只避开上一场。
    const avoid = new Set(fought.slice(fought.length - Math.max(1, inCycle)));
    if (!avoid.has(planned)) return planned;
    const order = [...battles.flatMap((other) => other.encounterId ?? []), ...encounters];
    return order.find((encounterId) => !avoid.has(encounterId)) ?? planned;
}

/** 由 battle 阶段的整局状态生成战斗参数；同一状态永远得到同一场战斗。 */
export function battleSetupFor(db: RunDb, run: RunState): BattleSetup {
    const stage = expectStage(run, "battle");
    const relics = ownedRelics(draftOf(db, run));
    const { pressure } = diverDef(db, run.diverId);
    const extraLimit = relics.reduce((total, relic) => total + (relic.pressureLimit ?? 0), 0);
    const room = roomHere(run);
    const { limitDelta } = laneInfo(room.lane, room.type === "boss");
    const burstLosses = relics.flatMap((relic) => relic.firstBurstLoss ?? []);
    return {
        encounterId: stage.encounterId,
        deck: run.deck.map((card) => card.defId),
        seed: stage.seed,
        hp: run.hp,
        maxHp: run.maxHp,
        pressure: stage.pressure,
        pressureRules: { ...pressure, limit: pressure.limit + extraLimit + limitDelta },
        passives: relics.flatMap((relic) => relic.passives ?? []),
        ...(burstLosses.length > 0 && { firstBurstLoss: Math.min(...burstLosses) }),
    };
}

function rollCoins(draft: RunDraft, room: MapRoom): number {
    const kind = room.type === "elite" || room.type === "boss" ? room.type : "battle";
    const [min, max] = RUN_RULES.coins[kind];
    const base = roll(draft, "reward", (dice) => dice.between(min, max));
    const bonus =
        room.lane === "deep"
            ? ownedRelics(draft).reduce((total, relic) => total + (relic.deepLaneCoins ?? 0), 0)
            : 0;
    return Math.round(base * laneInfo(room.lane, room.type === "boss").coinFactor) + bonus;
}

function healAfterBattle(draft: RunDraft, isBoss: boolean): number {
    const { run } = draft;
    const relicHeal = ownedRelics(draft).reduce(
        (total, relic) => total + (relic.healAfterBattle ?? 0),
        0
    );
    const before = run.hp;
    const healedHp = Math.min(run.maxHp, before + relicHeal);
    const bossHeal = isBoss ? Math.ceil((run.maxHp - healedHp) * RUN_RULES.bossHealRatio) : 0;
    return setHp(draft, healedHp + bossHeal);
}

export function finishBattle(draft: RunDraft, won: boolean, hp: number): void {
    const { db, run, events } = draft;
    expectStage(run, "battle");
    if (!won) {
        setHp(draft, 0);
        run.stage = { kind: "lost" };
        events.push({ type: "runEnded", won: false });
        return;
    }
    if (!Number.isInteger(hp) || hp <= 0) throw new GameError("errors.invalidOption");

    const room = roomHere(run);
    const isBoss = room.type === "boss";
    setHp(draft, hp);
    run.stats.battlesWon += 1;
    if (room.type === "elite") run.stats.elitesWon += 1;
    if (isBoss && run.regionIndex === db.regions.length - 1) {
        run.stage = { kind: "won" };
        events.push({ type: "runEnded", won: true });
        return;
    }

    const coins = rollCoins(draft, room);
    changeCoins(draft, coins);
    const healed = healAfterBattle(draft, isBoss);
    const relicId = isBoss || room.type === "elite" ? gainRandomRelic(draft) : null;
    const cardChoices = roll(draft, "reward", (dice) => rollRewardCards(dice, db, run));
    run.stage = { kind: "reward", coins, relicId, healed, cardChoices };
}

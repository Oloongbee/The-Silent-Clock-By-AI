import { createBattle, step } from "../src/engine";
import type { BattleState } from "../src/engine";
import { battleSetupFor, createRun, currentRoom, runStep } from "../src/engine/run";
import type { Lane, RoomType, RunDb, RunState } from "../src/engine/run";
import { Dice } from "../src/engine/run/dice";
import { chooseCommand } from "./bot";
import { chooseRunCommand } from "./runBot";
import type { Route } from "./runBot";

const TURN_CAP = 100;

export interface FightRecord {
    encounterId: string;
    regionIndex: number;
    roomType: RoomType;
    lane: Lane;
    turns: number;
    hpLost: number;
    won: boolean;
}

export interface RunRecord {
    route: Route;
    seed: number;
    won: boolean;
    regionIndex: number;
    fights: FightRecord[];
    /** 奖励里选过的牌，可能重复。 */
    picked: string[];
    /** 奖励里出现过的牌，可能重复。 */
    offered: string[];
    /** 结束时牌组里的牌，强化版算作原版，不重复。 */
    finalCards: string[];
    finalDeckSize: number;
    relics: string[];
}

function fight(db: RunDb, run: RunState): { won: boolean; hp: number; turns: number } {
    let state: BattleState = createBattle(db.battle, battleSetupFor(db, run)).state;
    while (state.phase === "player" && state.turn <= TURN_CAP) {
        state = step(db.battle, state, chooseCommand(db.battle, state)).state;
    }
    return { won: state.phase === "won", hp: state.player.hp, turns: state.turn };
}

export function playRun(db: RunDb, diverId: string, seed: number, route: Route): RunRecord {
    let { run } = createRun(db, diverId, seed);
    // 与整局自己的随机流分开，改 bot 不会改变地图和奖励。
    const dice = new Dice(seed ^ 0x5f3759df);
    const fights: FightRecord[] = [];
    const picked: string[] = [];
    const offered: string[] = [];
    while (run.stage.kind !== "won" && run.stage.kind !== "lost") {
        const { stage } = run;
        if (stage.kind === "battle") {
            const { won, hp, turns } = fight(db, run);
            const room = currentRoom(run);
            if (!room) throw new Error("battle outside a room");
            fights.push({
                encounterId: stage.encounterId,
                regionIndex: run.regionIndex,
                roomType: room.type,
                lane: room.lane,
                turns,
                hpLost: run.hp - (won ? hp : 0),
                won,
            });
            run = runStep(db, run, { type: "finishBattle", won, hp }).run;
            continue;
        }
        if (stage.kind === "reward") offered.push(...stage.cardChoices);
        const command = chooseRunCommand(db, run, route, dice);
        if (command.type === "chooseReward" && command.cardId) picked.push(command.cardId);
        run = runStep(db, run, command).run;
    }
    const baseId = (defId: string) => db.battle.cards[defId]?.upgradeOf ?? defId;
    return {
        route,
        seed,
        won: run.stage.kind === "won",
        regionIndex: run.regionIndex,
        fights,
        picked,
        offered,
        finalCards: [...new Set(run.deck.map((card) => baseId(card.defId)))],
        finalDeckSize: run.deck.length,
        relics: [...run.relics],
    };
}

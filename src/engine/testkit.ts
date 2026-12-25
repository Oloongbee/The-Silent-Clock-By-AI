/** 单测用的最小假内容和状态构造器。 */
import { createBattle, step } from "./battle";
import type {
    BattleState,
    CardDef,
    ContentDb,
    Effect,
    EnemyDef,
    EnemyState,
    MoveDef,
    PassiveDef,
    StepResult,
} from "./types";

export function card(
    cardId: string,
    effects: readonly Effect[],
    extra: Partial<CardDef> = {}
): CardDef {
    const chosen = effects.some((effect) => "target" in effect && effect.target === "chosen");
    return {
        id: cardId,
        rarity: "common",
        type: "skill",
        cost: 1,
        pressure: 0,
        targeting: chosen ? "chosen" : "none",
        effects,
        ...extra,
    };
}

export function content(
    cards: readonly CardDef[],
    moves: readonly MoveDef[] = [{ id: "wait", effects: [] }],
    enemyCount = 1,
    maxHp = 100,
    passives: readonly PassiveDef[] = []
): ContentDb {
    const dummy: EnemyDef = { id: "dummy", maxHp, moves };
    const all = [card("filler", []), ...cards];
    return {
        passives: Object.fromEntries(passives.map((def) => [def.id, def])),
        cards: Object.fromEntries(all.map((def) => [def.id, def])),
        enemies: { dummy },
        encounters: {
            fight: { id: "fight", enemies: Array.from({ length: enemyCount }, () => "dummy") },
        },
    };
}

/** 手牌按给定顺序放入，uid 为 h0、h1……，抽牌堆和弃牌堆清空。 */
export function battle(library: ContentDb, hand: readonly string[] = []): BattleState {
    const { state } = createBattle(library, { encounterId: "fight", deck: [], seed: 7 });
    state.hand = hand.map((defId, index) => ({ uid: `h${index}`, defId }));
    return state;
}

export function enemy(state: BattleState, index = 0): EnemyState {
    const found = state.enemies[index];
    if (!found) throw new Error(`no enemy at ${index}`);
    return found;
}

export function play(
    library: ContentDb,
    state: BattleState,
    index = 0,
    target = "enemy1"
): StepResult {
    return step(library, state, { type: "playCard", cardUid: `h${index}`, targetUid: target });
}

export function end(library: ContentDb, state: BattleState): StepResult {
    return step(library, state, { type: "endTurn" });
}

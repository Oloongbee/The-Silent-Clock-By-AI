import { STATUS_IDS } from "./types";
import type {
    BattleState,
    CardDef,
    CardInstance,
    ContentDb,
    EnemyDef,
    PassiveDef,
    Statuses,
} from "./types";

export function emptyStatuses(): Statuses {
    return { crack: 0, rust: 0, leak: 0 };
}

export function decayStatuses(statuses: Statuses): void {
    for (const status of STATUS_IDS) {
        statuses[status] = Math.max(0, statuses[status] - 1);
    }
}

/** 不用 structuredClone：界面传进来的 state 可能是响应式代理，它无法克隆代理。 */
export function cloneState(state: BattleState): BattleState {
    const cloneCards = (cards: readonly CardInstance[]) => cards.map((card) => ({ ...card }));
    return {
        ...state,
        player: {
            ...state.player,
            statuses: { ...state.player.statuses },
            passives: state.player.passives.map((passive) => ({ ...passive })),
        },
        enemies: state.enemies.map((enemy) => ({ ...enemy, statuses: { ...enemy.statuses } })),
        drawPile: cloneCards(state.drawPile),
        hand: cloneCards(state.hand),
        discardPile: cloneCards(state.discardPile),
        exhaustPile: cloneCards(state.exhaustPile),
    };
}

export function cardDef(content: ContentDb, defId: string): CardDef {
    const def = content.cards[defId];
    if (!def) throw new Error(`unknown card: ${defId}`);
    return def;
}

export function enemyDef(content: ContentDb, defId: string): EnemyDef {
    const def = content.enemies[defId];
    if (!def) throw new Error(`unknown enemy: ${defId}`);
    return def;
}

export function passiveDef(content: ContentDb, defId: string): PassiveDef {
    const def = content.passives[defId];
    if (!def) throw new Error(`unknown passive: ${defId}`);
    return def;
}

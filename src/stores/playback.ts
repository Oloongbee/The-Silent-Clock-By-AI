/** 把事件逐条套用到“供显示的状态”上。播完后会整体换成权威状态，这里只需过程看起来对。 */
import { PLAYER_UID, type BattleEvent, type BattleState, type CardInstance } from "../engine/types";

const without = (pile: CardInstance[], uid: string) => pile.filter((card) => card.uid !== uid);
const withCard = (pile: CardInstance[], card: CardInstance) => [
    ...without(pile, card.uid),
    { ...card },
];

function combatant(view: BattleState, uid: string) {
    return uid === PLAYER_UID ? view.player : view.enemies.find((enemy) => enemy.uid === uid);
}

/** 事件不携带敌人的下一招，从权威状态里取。 */
function revealMoves(view: BattleState, final: BattleState): void {
    for (const enemy of view.enemies) {
        const next = final.enemies.find((other) => other.uid === enemy.uid);
        if (next) enemy.moveIndex = next.moveIndex;
    }
}

/** 开局事件里抽到的牌先放回抽牌堆，让它们在界面上一张张发出来。 */
export function openingView(state: BattleState, events: readonly BattleEvent[]): BattleState {
    const view = structuredClone(state);
    const drawn = new Set(
        events.flatMap((event) => (event.type === "cardDrawn" ? [event.card.uid] : []))
    );
    view.drawPile = [...view.drawPile, ...view.hand.filter((card) => drawn.has(card.uid))];
    view.hand = view.hand.filter((card) => !drawn.has(card.uid));
    view.phase = "player";
    return view;
}

export function applyEvent(
    current: BattleState,
    event: BattleEvent,
    final: BattleState
): BattleState {
    const view = structuredClone(current);
    switch (event.type) {
        case "turnStarted":
            view.turn = event.turn;
            revealMoves(view, final);
            break;
        case "cardPlayed":
            view.hand = without(view.hand, event.card.uid);
            break;
        case "cardDrawn":
            view.drawPile = without(view.drawPile, event.card.uid);
            view.discardPile = without(view.discardPile, event.card.uid);
            view.hand = withCard(view.hand, event.card);
            break;
        case "cardDiscarded":
            view.hand = without(view.hand, event.card.uid);
            view.discardPile = withCard(view.discardPile, event.card);
            break;
        case "cardExhausted":
            view.hand = without(view.hand, event.card.uid);
            view.exhaustPile = withCard(view.exhaustPile, event.card);
            break;
        case "pileShuffled":
            view.drawPile = [...view.drawPile, ...view.discardPile];
            view.discardPile = [];
            break;
        case "airChanged":
            view.player.air = event.air;
            break;
        case "pressureChanged":
            view.player.pressure = event.to;
            view.player.pressureLimit = event.limit;
            break;
        case "damaged": {
            const target = combatant(view, event.targetUid);
            if (target) Object.assign(target, { hp: event.hp, guard: event.guard });
            break;
        }
        case "guardChanged": {
            const target = combatant(view, event.targetUid);
            if (target) target.guard = event.guard;
            break;
        }
        case "statusChanged": {
            const target = combatant(view, event.targetUid);
            if (target) target.statuses[event.status] = event.stacks;
            break;
        }
        case "enemyDefeated": {
            const target = combatant(view, event.enemyUid);
            if (target) target.hp = 0;
            break;
        }
        case "passiveGranted":
            view.player.passives = [...view.player.passives, { ...event.passive }];
            break;
        case "passiveTriggered":
            view.player.passives = view.player.passives.map((passive) =>
                passive.uid === event.passive.uid ? { ...event.passive } : passive
            );
            break;
        case "pressureBurst":
            // 扣血由紧随其后的 damaged 事件完成；减伤只管第一次爆压。
            view.player.nextBurstLoss = null;
            break;
        case "battleEnded":
            view.phase = event.result;
            // 战斗在敌方回合中途结束时没有 turnStarted。
            revealMoves(view, final);
            break;
        case "enemyActed":
            break;
    }
    return view;
}

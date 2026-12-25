import {
    addPassive,
    changePressure,
    drawCards,
    isOver,
    reportStatusDecay,
    resolveEffects,
    settleTriggers,
    startResolution,
    trigger,
} from "./effects";
import type { Resolution } from "./effects";
import { GameError } from "./errors";
import { canPlayCard } from "./preview";
import { shuffle } from "./rng";
import { RULES } from "./rules";
import { cardDef, cloneState, decayStatuses, emptyStatuses, enemyDef, passiveDef } from "./state";
import { PLAYER_UID } from "./types";
import type {
    BattleSetup,
    BattleState,
    CardDef,
    Command,
    ContentDb,
    EnemyState,
    PlayerState,
    PressureRules,
    StepResult,
} from "./types";

/** battleEnded 固定是最后一个事件。 */
function finish(run: Resolution): StepResult {
    const { phase } = run.state;
    if (phase !== "player") run.events.push({ type: "battleEnded", result: phase });
    return { state: run.state, events: run.events };
}

const DEFAULT_PRESSURE_RULES: PressureRules = {
    limit: RULES.pressureLimit,
    highAt: RULES.highPressureAt,
    decayPerTurn: RULES.pressureDecayPerTurn,
};

/** 建立对局，完成第一回合的抽牌和开战时的持续效果。 */
export function createBattle(content: ContentDb, setup: BattleSetup): StepResult {
    const encounter = content.encounters[setup.encounterId];
    if (!encounter) throw new Error(`unknown encounter: ${setup.encounterId}`);

    const enemies = encounter.enemies.map((defId, index): EnemyState => {
        const def = enemyDef(content, defId);
        return {
            uid: `enemy${index + 1}`,
            defId,
            hp: def.maxHp,
            maxHp: def.maxHp,
            guard: 0,
            statuses: emptyStatuses(),
            moveIndex: (encounter.startMoves?.[index] ?? 0) % def.moves.length,
        };
    });
    const cards = setup.deck.map((defId, index) => ({
        uid: `card${index + 1}`,
        defId: cardDef(content, defId).id,
    }));
    const shuffled = shuffle(cards, setup.seed >>> 0);
    const maxHp = setup.maxHp ?? RULES.playerMaxHp;
    const pressureRules = setup.pressureRules ?? DEFAULT_PRESSURE_RULES;

    const state: BattleState = {
        encounterId: setup.encounterId,
        phase: "player",
        turn: 1,
        rngState: shuffled.state,
        player: {
            hp: setup.hp ?? maxHp,
            maxHp,
            guard: 0,
            air: RULES.airPerTurn,
            airPerTurn: RULES.airPerTurn,
            pressure: Math.min(setup.pressure ?? 0, pressureRules.limit),
            pressureLimit: pressureRules.limit,
            highPressureAt: pressureRules.highAt,
            pressureDecayPerTurn: pressureRules.decayPerTurn,
            nextBurstLoss: setup.firstBurstLoss ?? null,
            passives: [],
            statuses: emptyStatuses(),
        },
        enemies,
        drawPile: shuffled.items,
        hand: [],
        discardPile: [],
        exhaustPile: [],
    };
    for (const passiveId of setup.passives ?? []) {
        addPassive(state.player, passiveDef(content, passiveId).id);
    }
    const run = startResolution(content, state);
    run.events.push({ type: "turnStarted", turn: 1 });
    drawCards(run, RULES.drawPerTurn);
    trigger(run, "battleStart");
    settleTriggers(run);
    trigger(run, "turnStart");
    settleTriggers(run);
    return finish(run);
}

function validateTarget(state: BattleState, card: CardDef, targetUid?: string): void {
    if (card.targeting !== "chosen") return;
    if (targetUid === undefined) throw new GameError("errors.targetRequired");
    const alive = state.enemies.some((enemy) => enemy.uid === targetUid && enemy.hp > 0);
    if (!alive) throw new GameError("errors.invalidTarget");
}

function playCard(
    content: ContentDb,
    original: BattleState,
    cardUid: string,
    targetUid?: string
): StepResult {
    const reason = canPlayCard(content, original, cardUid);
    if (reason) throw new GameError(reason);
    const held = original.hand.find((card) => card.uid === cardUid);
    if (!held) throw new GameError("errors.cardNotInHand");
    const def = cardDef(content, held.defId);
    validateTarget(original, def, targetUid);

    const state = cloneState(original);
    const run = startResolution(content, state);
    const card = { ...held };
    const chosen =
        def.targeting === "chosen"
            ? state.enemies.find((enemy) => enemy.uid === targetUid)
            : undefined;

    state.player.air -= def.cost;
    // 结算期间这张牌不在任何牌堆里，因此不会被途中的洗牌带走。
    state.hand = state.hand.filter((other) => other.uid !== cardUid);
    run.events.push(
        chosen ? { type: "cardPlayed", card, targetUid: chosen.uid } : { type: "cardPlayed", card },
        { type: "airChanged", air: state.player.air }
    );
    changePressure(run, def.pressure);
    settleTriggers(run);
    resolveEffects(run, def.effects, { source: null, chosen });

    if (def.exhaust) {
        state.exhaustPile.push(card);
        run.events.push({ type: "cardExhausted", card });
    } else {
        state.discardPile.push(card);
        run.events.push({ type: "cardDiscarded", card });
    }
    return finish(run);
}

function decayUnit(run: Resolution, unit: PlayerState | EnemyState): void {
    const before = { ...unit.statuses };
    decayStatuses(unit.statuses);
    reportStatusDecay(run, unit, before);
}

function clearGuard(run: Resolution, unit: PlayerState | EnemyState, targetUid: string): void {
    if (unit.guard === 0) return;
    unit.guard = 0;
    run.events.push({ type: "guardChanged", targetUid, guard: 0 });
}

function takeEnemyTurn(run: Resolution, enemy: EnemyState): void {
    const { moves } = enemyDef(run.content, enemy.defId);
    const move = moves[enemy.moveIndex];
    if (!move) throw new Error(`invalid move index: ${enemy.moveIndex}`);

    clearGuard(run, enemy, enemy.uid);
    run.events.push({ type: "enemyActed", enemyUid: enemy.uid, moveId: move.id });
    resolveEffects(run, move.effects, { source: enemy });
    if (isOver(run) || enemy.hp <= 0) return;
    decayUnit(run, enemy);
    enemy.moveIndex = (enemy.moveIndex + 1) % moves.length;
}

function endTurn(content: ContentDb, original: BattleState): StepResult {
    if (original.phase !== "player") throw new GameError("errors.battleOver");
    const state = cloneState(original);
    const run = startResolution(content, state);
    const { player } = state;

    for (const card of state.hand) {
        state.discardPile.push(card);
        run.events.push({ type: "cardDiscarded", card });
    }
    state.hand = [];
    player.air = 0;
    run.events.push({ type: "airChanged", air: 0 });
    changePressure(run, -player.pressureDecayPerTurn);
    decayUnit(run, player);

    for (const enemy of state.enemies) {
        if (isOver(run)) break;
        if (enemy.hp > 0) takeEnemyTurn(run, enemy);
    }

    if (!isOver(run)) {
        clearGuard(run, player, PLAYER_UID);
        player.air = player.airPerTurn;
        state.turn += 1;
        run.events.push(
            { type: "turnStarted", turn: state.turn },
            { type: "airChanged", air: player.air }
        );
        drawCards(run, RULES.drawPerTurn);
        trigger(run, "turnStart");
        settleTriggers(run);
    }
    return finish(run);
}

/** 不修改传入的 state；非法指令抛 GameError。 */
export function step(content: ContentDb, state: BattleState, command: Command): StepResult {
    switch (command.type) {
        case "playCard":
            return playCard(content, state, command.cardUid, command.targetUid);
        case "endTurn":
            return endTurn(content, state);
        default: {
            const unreachable: never = command;
            throw new Error(`unknown command: ${JSON.stringify(unreachable)}`);
        }
    }
}

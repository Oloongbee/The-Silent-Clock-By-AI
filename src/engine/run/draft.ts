/** 一条指令执行期间的可变副本；只替换字段，不改动原 run 里的数组和对象。 */
import { GameError } from "../errors";
import { Dice } from "./dice";
import { relicDef } from "./lookup";
import { upgradeIdOf } from "./queries";
import { RUN_RULES } from "./rules";
import type { DeckCard, RelicDef, RunDb, RunEvent, RunRng, RunState } from "./types";

export interface RunDraft {
    db: RunDb;
    run: RunState;
    events: RunEvent[];
}

export function draftOf(db: RunDb, run: RunState): RunDraft {
    return { db, run: { ...run, rng: { ...run.rng }, stats: { ...run.stats } }, events: [] };
}

export function roll<Result>(
    { run }: RunDraft,
    stream: keyof RunRng,
    body: (dice: Dice) => Result
): Result {
    const dice = new Dice(run.rng[stream]);
    const result = body(dice);
    run.rng[stream] = dice.state;
    return result;
}

export function ownedRelics({ db, run }: RunDraft): RelicDef[] {
    return run.relics.map((relicId) => relicDef(db, relicId));
}

export function changeCoins({ run, events }: RunDraft, delta: number): void {
    const from = run.coins;
    run.coins = Math.max(0, from + delta);
    if (run.coins !== from) events.push({ type: "coinsChanged", from, to: run.coins });
}

export function pay(draft: RunDraft, price: number): void {
    if (draft.run.coins < price) throw new GameError("errors.notEnoughCoins");
    changeCoins(draft, -price);
}

/** 返回实际变化量。 */
export function setHp({ run, events }: RunDraft, target: number): number {
    const from = run.hp;
    run.hp = Math.min(run.maxHp, Math.max(0, target));
    if (run.hp !== from) events.push({ type: "hpChanged", from, to: run.hp, maxHp: run.maxHp });
    return run.hp - from;
}

export function changeMaxHp({ run, events }: RunDraft, delta: number, heal = 0): void {
    const from = run.hp;
    run.maxHp = Math.max(1, run.maxHp + delta);
    run.hp = Math.min(run.maxHp, from + heal);
    events.push({ type: "hpChanged", from, to: run.hp, maxHp: run.maxHp });
}

export function gainCard({ run, events }: RunDraft, defId: string): void {
    const card: DeckCard = { uid: `c${run.nextCardUid}`, defId };
    run.nextCardUid += 1;
    run.deck = [...run.deck, card];
    events.push({ type: "cardGained", card });
}

export function gainRelic(draft: RunDraft, relicId: string): void {
    const { run, events } = draft;
    run.relics = [...run.relics, relicId];
    events.push({ type: "relicGained", relicId });
    const bonus = relicDef(draft.db, relicId).maxHpOnGain ?? 0;
    if (bonus > 0) changeMaxHp(draft, bonus, bonus);
}

function findCard(run: RunState, cardUid: string): DeckCard {
    const card = run.deck.find((held) => held.uid === cardUid);
    if (!card) throw new GameError("errors.cardNotInDeck");
    return card;
}

export function canRemoveCard(run: RunState): boolean {
    return run.deck.length > RUN_RULES.minDeckSize;
}

export function requireRemovable(run: RunState, cardUid: string): DeckCard {
    const card = findCard(run, cardUid);
    if (!canRemoveCard(run)) throw new GameError("errors.cannotRemove");
    return card;
}

export function removeCard({ run, events }: RunDraft, cardUid: string): void {
    const card = requireRemovable(run, cardUid);
    run.deck = run.deck.filter((held) => held.uid !== cardUid);
    events.push({ type: "cardRemoved", card });
}

export function upgradeCard({ db, run, events }: RunDraft, cardUid: string): void {
    const from = findCard(run, cardUid);
    const upgradedId = upgradeIdOf(db, from.defId);
    if (upgradedId === null) throw new GameError("errors.cannotUpgrade");
    const to: DeckCard = { uid: from.uid, defId: upgradedId };
    run.deck = run.deck.map((held) => (held.uid === cardUid ? to : held));
    events.push({ type: "cardUpgraded", from, to });
}

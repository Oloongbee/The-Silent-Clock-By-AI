import { GameError } from "../errors";
import {
    canRemoveCard,
    changeCoins,
    changeMaxHp,
    gainCard,
    gainRelic,
    pay,
    removeCard,
    roll,
    setHp,
    upgradeCard,
} from "./draft";
import type { RunDraft } from "./draft";
import { canUpgrade } from "./queries";
import { cardsOfRarity, unownedRelics } from "./rewards";
import type { DeckPickPurpose, RunOutcome, RunStage } from "./types";

type RuinStage = Extract<RunStage, { kind: "ruin" }>;

export function gainRandomRelic(draft: RunDraft): string | null {
    const relicId = roll(draft, "reward", (dice) => dice.pick(unownedRelics(draft.db, draft.run)));
    if (relicId === undefined) return null;
    gainRelic(draft, relicId);
    return relicId;
}

function hasPickTarget({ db, run }: RunDraft, purpose: DeckPickPurpose): boolean {
    if (purpose === "remove") return canRemoveCard(run);
    return run.deck.some((card) => canUpgrade(db, card.defId));
}

/** 需要玩家选牌时返回用途。 */
function applyOutcome(draft: RunDraft, outcome: RunOutcome): DeckPickPurpose | null {
    const { db, run } = draft;
    switch (outcome.kind) {
        case "coins":
            changeCoins(draft, outcome.amount);
            return null;
        case "hp":
            // 只有战斗能让本局失败。
            setHp(draft, Math.max(1, run.hp + outcome.amount));
            return null;
        case "maxHp":
            changeMaxHp(draft, outcome.amount);
            return null;
        case "gainCard": {
            const pool = cardsOfRarity(db, run, outcome.rarity);
            const defId = roll(draft, "reward", (dice) => dice.pick(pool));
            if (defId !== undefined) gainCard(draft, defId);
            return null;
        }
        case "gainRelic":
            gainRandomRelic(draft);
            return null;
        case "upgradeRandom": {
            const candidates = run.deck.filter((card) => canUpgrade(db, card.defId));
            const chosen = roll(draft, "reward", (dice) => dice.shuffled(candidates));
            for (const card of chosen.slice(0, outcome.count)) upgradeCard(draft, card.uid);
            return null;
        }
        case "pickCard":
            return hasPickTarget(draft, outcome.purpose) ? outcome.purpose : null;
        default: {
            const unreachable: never = outcome;
            throw new Error(`unknown outcome: ${JSON.stringify(unreachable)}`);
        }
    }
}

export function chooseRuinOption(draft: RunDraft, stage: RuinStage, optionId: string): void {
    const ruin = draft.db.ruins[stage.ruinId];
    if (!ruin) throw new Error(`unknown ruin: ${stage.ruinId}`);
    const option = ruin.options.find((candidate) => candidate.id === optionId);
    if (!option) throw new GameError("errors.invalidOption");
    pay(draft, option.cost ?? 0);
    let picking: DeckPickPurpose | null = null;
    for (const outcome of option.outcomes) picking = applyOutcome(draft, outcome);
    draft.run.stage = { ...stage, chosen: optionId, picking };
}

export function pickDeckCard(draft: RunDraft, stage: RuinStage, cardUid: string): void {
    if (stage.picking === "remove") removeCard(draft, cardUid);
    else upgradeCard(draft, cardUid);
    draft.run.stage = { ...stage, picking: null };
}

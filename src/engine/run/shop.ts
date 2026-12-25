import { GameError } from "../errors";
import { gainCard, gainRelic, ownedRelics, pay, removeCard, requireRemovable, roll } from "./draft";
import type { RunDraft } from "./draft";
import { rollCards, unownedRelics } from "./rewards";
import { RUN_RULES } from "./rules";
import type { RunStage, ShopItem } from "./types";

type MerchantStage = Extract<RunStage, { kind: "merchant" }>;

export function openShop(draft: RunDraft): MerchantStage {
    const { db, run } = draft;
    const { prices, removal, shop } = RUN_RULES;
    const factor = ownedRelics(draft).reduce((total, relic) => total * (relic.priceFactor ?? 1), 1);

    return roll(draft, "reward", (dice) => {
        const priced = (itemId: string, base: number): ShopItem => {
            const spread = 1 + (dice.next() * 2 - 1) * prices.spread;
            return { id: itemId, price: Math.round(base * spread * factor), sold: false };
        };
        const cardPrice = (defId: string): number => {
            const rarity = db.battle.cards[defId]?.rarity;
            return rarity === "rare" || rarity === "uncommon" ? prices[rarity] : prices.common;
        };
        return {
            kind: "merchant",
            cards: rollCards(dice, db, run, shop.cards).map((defId) =>
                priced(defId, cardPrice(defId))
            ),
            relics: dice
                .shuffled(unownedRelics(db, run))
                .slice(0, shop.relics)
                .map((relicId) => priced(relicId, prices.relic)),
            removalPrice: Math.round((removal.base + removal.step * run.removalsBought) * factor),
            removalUsed: false,
        };
    });
}

/** 付款并返回标记为已售出的货架。 */
function takeItem(
    draft: RunDraft,
    shelf: readonly ShopItem[],
    index: number
): { item: ShopItem; shelf: ShopItem[] } {
    const item = shelf[index];
    if (!item) throw new GameError("errors.invalidOption");
    if (item.sold) throw new GameError("errors.alreadySold");
    pay(draft, item.price);
    return {
        item,
        shelf: shelf.map((other, position) =>
            position === index ? { ...other, sold: true } : other
        ),
    };
}

export function buyCard(draft: RunDraft, stage: MerchantStage, index: number): void {
    const { item, shelf } = takeItem(draft, stage.cards, index);
    draft.run.stage = { ...stage, cards: shelf };
    gainCard(draft, item.id);
}

export function buyRelic(draft: RunDraft, stage: MerchantStage, index: number): void {
    const { item, shelf } = takeItem(draft, stage.relics, index);
    draft.run.stage = { ...stage, relics: shelf };
    gainRelic(draft, item.id);
}

export function buyRemoval(draft: RunDraft, stage: MerchantStage, cardUid: string): void {
    if (stage.removalUsed) throw new GameError("errors.alreadySold");
    requireRemovable(draft.run, cardUid);
    pay(draft, stage.removalPrice);
    removeCard(draft, cardUid);
    draft.run.removalsBought += 1;
    draft.run.stage = { ...stage, removalUsed: true };
}

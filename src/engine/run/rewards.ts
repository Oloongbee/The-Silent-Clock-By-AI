import type { CardRarity } from "../types";
import type { Dice } from "./dice";
import { RUN_RULES } from "./rules";
import type { RunDb, RunState } from "./types";

type RewardRarity = keyof typeof RUN_RULES.rarityWeights;
const REWARD_RARITIES: readonly RewardRarity[] = ["common", "uncommon", "rare"];

export function cardsOfRarity(db: RunDb, run: RunState, rarity: CardRarity): string[] {
    const pool = db.divers[run.diverId]?.cardPool ?? [];
    return pool.filter((defId) => db.battle.cards[defId]?.rarity === rarity);
}

/** 按稀有度权重抽取互不重复的牌；牌池不够时返回的数量会少于 count。 */
export function rollCards(
    dice: Dice,
    db: RunDb,
    run: RunState,
    count: number,
    rarities: readonly RewardRarity[] = REWARD_RARITIES
): string[] {
    const pools = rarities.map((rarity) => ({
        weight: RUN_RULES.rarityWeights[rarity],
        cards: cardsOfRarity(db, run, rarity),
    }));
    const picked: string[] = [];
    while (picked.length < count) {
        const open = pools.filter((pool) => pool.cards.length > 0);
        if (open.length === 0) break;
        let ticket = dice.next() * open.reduce((sum, pool) => sum + pool.weight, 0);
        const pool = open.find((candidate) => (ticket -= candidate.weight) < 0) ?? open.at(-1);
        const card = pool && dice.pick(pool.cards);
        if (!pool || card === undefined) break;
        pool.cards = pool.cards.filter((defId) => defId !== card);
        picked.push(card);
    }
    return picked;
}

/** 首领奖励全部为稀有；深道保证至少一张稀有。 */
export function rollRewardCards(dice: Dice, db: RunDb, run: RunState): string[] {
    const room = run.rooms.find((candidate) => candidate.id === run.roomId);
    if (!room) return [];
    if (room.type === "boss") return rollCards(dice, db, run, RUN_RULES.rewardChoices, ["rare"]);

    const lane = RUN_RULES.lanes[room.lane];
    const count = RUN_RULES.rewardChoices + lane.extraChoices;
    if (!lane.guaranteesRare) return rollCards(dice, db, run, count);
    const [rare] = rollCards(dice, db, run, 1, ["rare"]);
    if (rare === undefined) return rollCards(dice, db, run, count);
    const others = rollCards(dice, db, run, count).filter((defId) => defId !== rare);
    return dice.shuffled([rare, ...others.slice(0, count - 1)]);
}

/** 其他职业的初始遗物不会出现。 */
export function unownedRelics(db: RunDb, run: RunState): string[] {
    const starters = new Set(Object.values(db.divers).map((diver) => diver.starterRelic));
    return Object.keys(db.relics).filter(
        (relicId) => !starters.has(relicId) && !run.relics.includes(relicId)
    );
}

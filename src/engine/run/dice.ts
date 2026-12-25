import { nextRandom, shuffle } from "../rng";

/** 在一次指令内连续取随机数；用完后把 state 写回对应的随机流。 */
export class Dice {
    constructor(public state: number) {}

    next(): number {
        const random = nextRandom(this.state);
        this.state = random.state;
        return random.value;
    }

    /** 含两端。 */
    between(min: number, max: number): number {
        return min + Math.floor(this.next() * (max - min + 1));
    }

    chance(probability: number): boolean {
        return this.next() < probability;
    }

    seed(): number {
        return Math.floor(this.next() * 4294967296);
    }

    pick<Item>(items: readonly Item[]): Item | undefined {
        return items[Math.floor(this.next() * items.length)];
    }

    shuffled<Item>(items: readonly Item[]): Item[] {
        const result = shuffle(items, this.state);
        this.state = result.state;
        return result.items;
    }
}

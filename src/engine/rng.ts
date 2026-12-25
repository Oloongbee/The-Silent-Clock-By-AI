/** mulberry32。状态是单个 32 位整数，可直接存进 BattleState。 */
export function nextRandom(state: number): { value: number; state: number } {
    const next = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(next ^ (next >>> 15), next | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return { value: ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296, state: next };
}

export function shuffle<Item>(
    items: readonly Item[],
    state: number
): { items: Item[]; state: number } {
    const result = [...items];
    let current = state;
    for (let i = result.length - 1; i > 0; i--) {
        const random = nextRandom(current);
        current = random.state;
        const swapIndex = Math.floor(random.value * (i + 1));
        [result[i], result[swapIndex]] = [result[swapIndex] as Item, result[i] as Item];
    }
    return { items: result, state: current };
}

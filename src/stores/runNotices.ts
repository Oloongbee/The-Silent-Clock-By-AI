import type { RunEvent, RunState } from "../engine/run/types";

export interface RunNoticeDraft {
    /** message key；name 参数由 cardId 或 relicId 翻译得到。 */
    key: string;
    params: Record<string, string | number>;
    tone: "gain" | "loss" | "info";
    cardId?: string;
    relicId?: string;
}

export interface RunNotice extends RunNoticeDraft {
    id: number;
}

function amountNotice(what: "coins" | "hp" | "maxHp", delta: number): RunNoticeDraft[] {
    if (delta === 0) return [];
    const gained = delta > 0;
    return [
        {
            key: `notice.${what}${gained ? "Gained" : "Lost"}`,
            params: { amount: Math.abs(delta) },
            tone: gained ? "gain" : "loss",
        },
    ];
}

/** before 是指令执行前的状态：hpChanged 只带新的上限，要靠它算出上限变化。 */
export function noticesOf(events: readonly RunEvent[], before: RunState): RunNoticeDraft[] {
    let { maxHp } = before;
    return events.flatMap((event): RunNoticeDraft[] => {
        switch (event.type) {
            case "coinsChanged":
                return amountNotice("coins", event.to - event.from);
            case "hpChanged": {
                const limitDelta = event.maxHp - maxHp;
                maxHp = event.maxHp;
                // 上限和当前生命一起变时只报上限，避免同一件事提示两次。
                if (limitDelta !== 0) return amountNotice("maxHp", limitDelta);
                return amountNotice("hp", event.to - event.from);
            }
            case "cardGained":
                return [
                    { key: "notice.gained", params: {}, tone: "gain", cardId: event.card.defId },
                ];
            case "cardRemoved":
                return [
                    { key: "notice.removed", params: {}, tone: "info", cardId: event.card.defId },
                ];
            case "cardUpgraded":
                return [
                    { key: "notice.upgraded", params: {}, tone: "gain", cardId: event.from.defId },
                ];
            case "relicGained":
                return [{ key: "notice.gained", params: {}, tone: "gain", relicId: event.relicId }];
            case "roomEntered":
            case "regionEntered":
            case "runEnded":
                return [];
            default: {
                const unreachable: never = event;
                throw new Error(`unknown run event: ${JSON.stringify(unreachable)}`);
            }
        }
    });
}

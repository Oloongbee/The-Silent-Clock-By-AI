/** 从标题页开始，只靠点击和键盘走完一整局：先过第一区，之后打到通关或失败。 */
import { mount, type VueWrapper } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { chooseCommand } from "../../sim/bot";
import App from "../App.vue";
import { CONTENT } from "../content";
import type { RoomType } from "../engine/run/types";
import { i18n } from "../locales";
import { useBattleStore } from "../stores/battle";
import { useRunStore } from "../stores/run";

/** 依次尝试的种子。单个种子能走多远取决于平衡数值，所以看的是累计覆盖。 */
const SEEDS = ["11", "2", "3", "4", "5", "6", "7", "8"];
const ROOM_TYPES: readonly RoomType[] = [
    "battle",
    "elite",
    "airPocket",
    "merchant",
    "ruin",
    "boss",
];
const MAX_ACTIONS = 6000;

let page: VueWrapper;

const settle = () => vi.runAllTimersAsync();

async function press(key: string): Promise<void> {
    (document.activeElement ?? document.body).dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })
    );
    await settle();
}

async function click(selector: string): Promise<void> {
    const target = page.find<HTMLButtonElement>(selector);
    expect(target.exists(), selector).toBe(true);
    expect(target.element.disabled, selector).toBe(false);
    await target.trigger("click");
    await settle();
}

const enabled = (selector: string) =>
    page.findAll<HTMLButtonElement>(selector).filter((button) => !button.element.disabled);

/** 牌组弹窗：点第一张能选的牌，再确认。 */
async function confirmFirstCard(): Promise<void> {
    const [card] = enabled("dialog .pick");
    if (!card) throw new Error("no selectable card");
    await card.trigger("click");
    await settle();
    await click("dialog .primary");
}

function openApp() {
    const pinia = createPinia();
    setActivePinia(pinia);
    page = mount(App, { global: { plugins: [pinia, i18n] }, attachTo: document.body });
    return { runs: useRunStore(), battle: useBattleStore() };
}

type Runs = ReturnType<typeof useRunStore>;
type Battle = ReturnType<typeof useBattleStore>;

/** 优先走还没见过的房间，其次绕开深道。 */
async function walk(runs: Runs, seen: ReadonlySet<string>): Promise<void> {
    const ranked = [...runs.reachable].sort((left, right) => {
        const rank = (type: string, lane: string) =>
            (seen.has(type) ? 4 : 0) + (type === "battle" ? 1 : 0) + (lane === "deep" ? 2 : 0);
        return rank(left.type, left.lane) - rank(right.type, right.lane);
    });
    const goal = ranked[0]?.id;
    for (let i = 0; i < runs.reachable.length; i++) {
        if (page.find(".room.selected").attributes("data-room") === goal) break;
        await press("ArrowRight");
    }
    expect(page.find(".room.selected").attributes("data-room")).toBe(goal);
    await press("Enter");
    expect(runs.room?.id).toBe(goal);
}

async function fight(battle: Battle): Promise<void> {
    const state = battle.authoritative;
    if (!state || state.phase !== "player") return click("[data-action=proceed]");
    const command = chooseCommand(CONTENT, state);
    if (command.type === "endTurn") return press("e");
    const slot = state.hand.findIndex((card) => card.uid === command.cardUid);
    await press(String((slot + 1) % 10));
    if (command.targetUid) {
        const target = `[data-enemy-uid="${command.targetUid}"]`;
        for (let i = 0; i < state.enemies.length; i++) {
            if (page.find(target).classes("aimed")) break;
            await press("ArrowRight");
        }
        expect(page.find(target).classes()).toContain("aimed");
    }
    await press("Enter");
    expect(battle.view).toEqual(battle.authoritative);
}

async function shop(): Promise<void> {
    const [removal] = enabled("[data-shelf=removal] button");
    const [item] = enabled("[data-shelf=relic] button, [data-shelf=card] button");
    if (removal) {
        await removal.trigger("click");
        await settle();
        await confirmFirstCard();
    } else if (item) {
        await item.trigger("click");
        await settle();
    } else {
        await click("[data-action=leave]");
    }
}

async function explore(): Promise<void> {
    if (page.find("dialog .pick").exists()) return confirmFirstCard();
    const [option] = enabled("[data-option]");
    if (!option) return click("[data-action=leave]");
    await option.trigger("click");
    await settle();
}

async function act(runs: Runs, battle: Battle, seen: Set<string>): Promise<void> {
    const stage = runs.run?.stage;
    if (runs.room) seen.add(runs.room.type);
    switch (stage?.kind) {
        case "map":
            return page.find("[data-action=begin]").exists()
                ? click("[data-action=begin]")
                : walk(runs, seen);
        case "battle":
            return fight(battle);
        case "reward":
            await click(".option");
            return click("[data-action=take]");
        case "merchant":
            return shop();
        case "airPocket":
            if ((runs.run?.hp ?? 0) < 30) return click("[data-action=rest]");
            await click("[data-action=upgrade]");
            return confirmFirstCard();
        case "ruin":
            return explore();
        default:
            throw new Error(`unexpected stage: ${stage?.kind}`);
    }
}

beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    i18n.global.locale.value = "zh";
});

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

/** 从标题页开一局，玩到结算再回标题页；返回到达的区域序号。 */
async function playRun(seed: string, seen: Set<string>): Promise<number> {
    const { runs, battle } = openApp();
    expect(page.find("[data-action=continue]").exists()).toBe(false);
    await page.find(".seed input").setValue(seed);
    await click("[data-action=dive]");
    expect(runs.run?.seed).toBe(Number(seed));

    for (let i = 0; i < MAX_ACTIONS && runs.canContinue; i++) {
        i18n.global.locale.value = runs.run?.regionIndex === 0 ? "zh" : "en";
        await act(runs, battle, seen);
        expect(page.text()).not.toMatch(/[{}]|undefined|NaN/);
    }
    const reached = runs.run?.regionIndex ?? 0;
    expect(page.find(".summary").text()).toContain(seed);
    await click("[data-action=title]");
    expect(page.find("[data-action=dive]").exists()).toBe(true);
    page.unmount();
    return reached;
}

it("从标题页下潜，走完第一区并一直玩到结算", async () => {
    const problems = [vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
    const seen = new Set<string>();
    let deepest = 0;
    for (const seed of SEEDS) {
        deepest = Math.max(deepest, await playRun(seed, seen));
        if (deepest >= 1 && seen.size === ROOM_TYPES.length) break;
    }
    expect(deepest).toBeGreaterThanOrEqual(1);
    expect([...seen].sort()).toEqual([...ROOM_TYPES].sort());
    for (const spy of problems) expect(spy.mock.calls).toEqual([]);
}, 120000);

it("通关后显示结算，可以再来一局", async () => {
    const { runs } = openApp();
    await click("[data-action=dive]");
    if (runs.run) runs.run = { ...runs.run, stage: { kind: "won" } };
    await settle();
    expect(page.find(".summary").text()).toContain(i18n.global.t("summary.won"));
    await click("[data-action=again]");
    expect(runs.run?.stage.kind).toBe("map");
    expect(page.find(".intro").exists()).toBe(true);
    page.unmount();
});

it("已有存档时可以继续，开新局要先确认", async () => {
    const { runs } = openApp();
    await click("[data-action=dive]");
    await click("[data-action=begin]");
    await press("Enter");
    expect(page.find(".battle").exists()).toBe(true);
    await click(".status .leave");
    expect(page.find("[data-action=continue]").text()).toContain("沉街");

    const before = runs.run;
    await click("[data-action=dive]");
    await click("dialog [data-action=no]");
    expect(runs.run).toBe(before);

    await click("[data-action=continue]");
    expect(page.find(".battle").exists()).toBe(true);
    expect(page.text()).not.toContain(i18n.global.t("battle.restart"));
    await click(".status .leave");

    await click("[data-action=dive]");
    await click("dialog [data-action=yes]");
    expect(runs.run).not.toBe(before);
    expect(runs.run?.roomId).toBeNull();
    page.unmount();
});

it("持续效果触发时，对应的遗物和卡牌图标会闪", async () => {
    const { runs, battle } = openApp();
    await click("[data-action=dive]");
    if (runs.run) runs.run = { ...runs.run, relics: ["oldHelmet", "tarredRope", "thickGasket"] };
    void battle.startRunBattle({
        encounterId: "loneShell",
        deck: ["splitBoiler", "implode", "hook", "hook", "hook"],
        seed: 1,
        pressure: 8,
        passives: ["tarredRope"],
        firstBurstLoss: 4,
    });
    await settle();
    const flashed = (relicId: string) =>
        page
            .find(`[data-relic=${relicId}]`)
            .classes()
            .some((name) => /^(odd|even)$/.test(name));
    const playCard = async (cardId: string) => {
        const slot = battle.view?.hand.findIndex((card) => card.defId === cardId) ?? -1;
        await press(String(slot + 1));
        await press("Enter");
    };
    expect(["oldHelmet", "tarredRope", "thickGasket"].map(flashed)).toEqual([false, true, false]);

    await playCard("splitBoiler");
    const boiler = page.find("[data-passive=splitBoiler] .passive");
    expect(boiler.classes()).toContain("odd");
    await playCard("implode");
    expect(battle.view?.player.nextBurstLoss).toBeNull();
    expect(flashed("oldHelmet")).toBe(true);
    expect(boiler.classes()).toContain("even");
    page.unmount();
});

it("练习场照旧能开战、重开和返回", async () => {
    const { battle } = openApp();
    await click("[data-action=practice]");
    await click(".start");
    expect(battle.mode).toBe("practice");
    expect(page.text()).toContain(i18n.global.t("battle.restart"));
    battle.leaveBattle();
    await settle();
    await click("[data-action=title]");
    expect(page.find("[data-action=dive]").exists()).toBe(true);
    page.unmount();
});

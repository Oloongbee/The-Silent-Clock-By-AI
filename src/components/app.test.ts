/** 整页冒烟：用键盘把每场遭遇打到出结果，中英文各一遍。 */
import { mount } from "@vue/test-utils";
import { createPinia } from "pinia";
import { afterEach, expect, it, vi } from "vitest";
import App from "../App.vue";
import { i18n, LOCALES } from "../locales";
import { useBattleStore } from "../stores/battle";

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

it("每场遭遇都能从准备界面打到结果层", async () => {
    const warn = vi.spyOn(console, "warn");
    const error = vi.spyOn(console, "error");
    vi.useFakeTimers();
    const pinia = createPinia();
    const wrapper = mount(App, { global: { plugins: [pinia, i18n] }, attachTo: document.body });
    const store = useBattleStore(pinia);
    const press = async (key: string) => {
        window.dispatchEvent(new KeyboardEvent("keydown", { key }));
        await vi.runAllTimersAsync();
    };

    for (const locale of LOCALES) {
        i18n.global.locale.value = locale;
        for (const encounterKey of store.encounterIds()) {
            store.encounterId = encounterKey;
            store.seed = 7;
            void store.startBattle();
            await vi.runAllTimersAsync();
            for (let turn = 0; turn < 60 && store.view?.phase === "player"; turn += 1) {
                for (let slot = 1; slot <= 5; slot += 1) {
                    await press(String(slot));
                    await press("Enter");
                }
                await press("e");
                expect(store.view).toEqual(store.authoritative);
            }
            expect(wrapper.find(".result").exists()).toBe(true);
            store.leaveBattle();
            await vi.runAllTimersAsync();
        }
    }
    wrapper.unmount();
    expect(warn.mock.calls).toEqual([]);
    expect(error.mock.calls).toEqual([]);
}, 30000);

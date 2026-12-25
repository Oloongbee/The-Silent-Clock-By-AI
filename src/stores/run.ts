import { defineStore } from "pinia";
import { computed, ref, shallowRef } from "vue";
import { RUN_CONTENT } from "../content";
import { isGameError } from "../engine";
import {
    availableRooms,
    battleSetupFor,
    createRun,
    currentRoom,
    parseRun,
    restHeal,
    RUN_RULES,
    runStep,
    serializeRun,
} from "../engine/run";
import type { RunCommand, RunState, RunStepResult } from "../engine/run/types";
import { randomSeed, useBattleStore } from "./battle";
import { noticesOf } from "./runNotices";
import type { RunNotice, RunNoticeDraft } from "./runNotices";
import { clearSave, readSave, writeSave } from "./runStorage";
import { useSceneStore } from "./scene";
import { RUN_NOTICE_DURATION } from "./timings";

const DIVER_ID = "salvager";

const isOver = (run: RunState) => run.stage.kind === "won" || run.stage.kind === "lost";

export const useRunStore = defineStore("run", () => {
    const battle = useBattleStore();
    const scenes = useSceneStore();

    const run = shallowRef<RunState | null>(null);
    const notices = shallowRef<readonly RunNotice[]>([]);
    /** 最近一条指令的结果，遗迹结算时列在说明下面。 */
    const latest = shallowRef<readonly RunNotice[]>([]);
    const introOpen = ref(false);
    const saveDamaged = ref(false);
    const saveBlocked = ref(false);
    let sequence = 0;

    const canContinue = computed(() => run.value !== null && !isOver(run.value));
    const room = computed(() => (run.value ? currentRoom(run.value) : null));
    const reachable = computed(() => (run.value ? availableRooms(run.value) : []));
    const floorCount = computed(() =>
        (run.value?.rooms ?? []).reduce((deepest, other) => Math.max(deepest, other.floor), 0)
    );
    const healPreview = computed(() => (run.value ? restHeal(run.value) : 0));
    const canRemoveCards = computed(() => (run.value?.deck.length ?? 0) > RUN_RULES.minDeckSize);

    function restore(): void {
        const text = readSave();
        if (text === null) return;
        const saved = parseRun(RUN_CONTENT, text);
        if (saved && !isOver(saved)) {
            run.value = saved;
            return;
        }
        saveDamaged.value = saved === null;
        clearSave();
    }

    function persist(state: RunState): void {
        if (isOver(state)) clearSave();
        else saveBlocked.value = !writeSave(serializeRun(state));
    }

    function announce(drafts: readonly RunNoticeDraft[]): RunNotice[] {
        const added = drafts.map((draft) => ({ ...draft, id: ++sequence }));
        if (!added.length) return added;
        notices.value = [...notices.value, ...added];
        const ids = new Set(added.map((notice) => notice.id));
        setTimeout(() => {
            notices.value = notices.value.filter((notice) => !ids.has(notice.id));
        }, RUN_NOTICE_DURATION);
        return added;
    }

    function commit(result: RunStepResult): void {
        run.value = result.run;
        persist(result.run);
        if (result.events.some((event) => event.type === "regionEntered")) introOpen.value = true;
        if (result.run.stage.kind === "battle") openBattle(result.run);
    }

    function openBattle(state: RunState): void {
        void battle.startRunBattle(battleSetupFor(RUN_CONTENT, state));
    }

    function start(seed: number = randomSeed()): void {
        notices.value = [];
        latest.value = [];
        saveDamaged.value = false;
        commit(createRun(RUN_CONTENT, DIVER_ID, seed));
        scenes.show("run");
    }

    function resume(): void {
        const state = run.value;
        if (!state || isOver(state)) return;
        introOpen.value = state.roomId === null;
        scenes.show("run");
        if (state.stage.kind === "battle") openBattle(state);
    }

    function dispatch(command: RunCommand): void {
        const before = run.value;
        if (!before) return;
        let result: RunStepResult;
        try {
            result = runStep(RUN_CONTENT, before, command);
        } catch (error) {
            if (!isGameError(error)) throw error;
            announce([{ key: error.messageKey, params: error.params ?? {}, tone: "loss" }]);
            return;
        }
        // 战斗的收获由奖励界面逐项列出，不再重复提示。
        const drafts = command.type === "finishBattle" ? [] : noticesOf(result.events, before);
        latest.value = announce(drafts);
        commit(result);
    }

    /** 战斗播放完后由玩家确认，再把结果交回整局。 */
    function finishBattle(): void {
        const state = battle.authoritative;
        if (battle.mode !== "run" || battle.busy || !state || state.phase === "player") return;
        battle.leaveBattle();
        dispatch({ type: "finishBattle", won: state.phase === "won", hp: state.player.hp });
    }

    function leaveToTitle(): void {
        if (battle.scene === "battle") battle.leaveBattle();
        if (run.value && isOver(run.value)) run.value = null;
        notices.value = [];
        scenes.show("title");
    }

    function dismissIntro(): void {
        introOpen.value = false;
    }

    restore();

    return {
        run,
        notices,
        latest,
        introOpen,
        saveDamaged,
        saveBlocked,
        canContinue,
        room,
        reachable,
        floorCount,
        healPreview,
        canRemoveCards,
        start,
        resume,
        dispatch,
        finishBattle,
        leaveToTitle,
        dismissIntro,
    };
});

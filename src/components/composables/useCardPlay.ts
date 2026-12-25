import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useBattleStore } from "../../stores/battle";

const DRAG_THRESHOLD = 9;
/** 无目标的牌拖到这条线（视口高度比例）以上即打出。 */
const PLAY_LINE = 0.55;

export interface DragState {
    uid: string;
    startX: number;
    startY: number;
    x: number;
    y: number;
    moved: boolean;
}

export function useCardPlay(blocked: () => boolean) {
    const store = useBattleStore();
    const selectedUid = ref<string | null>(null);
    const targetUid = ref<string | null>(null);
    const drag = ref<DragState | null>(null);

    const hand = computed(() => store.view?.hand ?? []);
    const living = computed(() => (store.view?.enemies ?? []).filter((enemy) => enemy.hp > 0));
    const activeUid = computed(() => (drag.value?.moved ? drag.value.uid : selectedUid.value));
    const activeDef = computed(() => {
        const card = hand.value.find((other) => other.uid === activeUid.value);
        return card ? store.cardDef(card.defId) : undefined;
    });

    function needsTarget(uid: string): boolean {
        const card = hand.value.find((other) => other.uid === uid);
        return card !== undefined && store.cardDef(card.defId)?.targeting === "chosen";
    }

    function cancel(): void {
        selectedUid.value = null;
        targetUid.value = null;
        drag.value = null;
    }

    /** 打不出时提示原因并返回 true。 */
    function refuse(uid: string): boolean {
        const reason = store.unplayableReason(uid);
        if (!reason) return false;
        cancel();
        store.showNotice(reason);
        return true;
    }

    function select(uid: string): void {
        if (store.busy || refuse(uid)) return;
        selectedUid.value = uid;
        const keep = living.value.find((enemy) => enemy.uid === targetUid.value) ?? living.value[0];
        targetUid.value = needsTarget(uid) ? (keep?.uid ?? null) : null;
    }

    function play(uid: string, target?: string): void {
        if (store.busy) return;
        const chosen = needsTarget(uid) ? target : undefined;
        cancel();
        void store.dispatch({ type: "playCard", cardUid: uid, targetUid: chosen });
    }

    function tap(uid: string): void {
        if (selectedUid.value !== uid) select(uid);
        else if (needsTarget(uid)) cancel();
        else play(uid);
    }

    function pressEnemy(uid: string): void {
        if (selectedUid.value && needsTarget(selectedUid.value)) play(selectedUid.value, uid);
    }

    function hoverEnemy(uid: string): void {
        if (selectedUid.value && !drag.value) targetUid.value = uid;
    }

    function endTurn(): void {
        if (store.busy) return;
        cancel();
        void store.dispatch({ type: "endTurn" });
    }

    function enemyUnder(event: PointerEvent): string | null {
        const element = document.elementFromPoint(event.clientX, event.clientY);
        const uid = element?.closest<HTMLElement>("[data-enemy-uid]")?.dataset.enemyUid;
        return living.value.some((enemy) => enemy.uid === uid) ? (uid ?? null) : null;
    }

    function move(event: PointerEvent): void {
        const current = drag.value;
        if (!current) return;
        const moved =
            current.moved ||
            Math.hypot(event.clientX - current.startX, event.clientY - current.startY) >
                DRAG_THRESHOLD;
        drag.value = { ...current, x: event.clientX, y: event.clientY, moved };
        if (!moved) return;
        selectedUid.value = current.uid;
        targetUid.value = needsTarget(current.uid) ? enemyUnder(event) : null;
    }

    function release(event: PointerEvent): void {
        const current = drag.value;
        stopListening();
        drag.value = null;
        if (!current) return;
        if (!current.moved) {
            tap(current.uid);
            return;
        }
        const target = enemyUnder(event);
        if (needsTarget(current.uid) && target) play(current.uid, target);
        else if (!needsTarget(current.uid) && event.clientY < window.innerHeight * PLAY_LINE)
            play(current.uid);
        else cancel();
    }

    function abort(): void {
        stopListening();
        cancel();
    }

    function stopListening(): void {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", release);
        window.removeEventListener("pointercancel", abort);
    }

    function grab(uid: string, event: PointerEvent): void {
        if (event.button !== 0 || store.busy || refuse(uid)) return;
        const { clientX, clientY } = event;
        drag.value = {
            uid,
            startX: clientX,
            startY: clientY,
            x: clientX,
            y: clientY,
            moved: false,
        };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", release);
        window.addEventListener("pointercancel", abort);
    }

    function cycleTarget(direction: number): void {
        const count = living.value.length;
        if (!count) return;
        const index = living.value.findIndex((enemy) => enemy.uid === targetUid.value);
        const next = index < 0 ? 0 : (index + direction + count) % count;
        targetUid.value = living.value[next]?.uid ?? null;
    }

    function onKey(event: KeyboardEvent): void {
        if (blocked() || event.metaKey || event.ctrlKey || event.altKey) return;
        if (event.key === "Escape") abort();
        else if (/^\d$/.test(event.key)) {
            const card = hand.value[(Number(event.key) + 9) % 10];
            if (card) select(card.uid);
        } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            cycleTarget(event.key === "ArrowLeft" ? -1 : 1);
        } else if (event.key === "Enter" && selectedUid.value) {
            // 不拦下默认行为的话，聚焦中的按钮还会再触发一次点击。
            event.preventDefault();
            play(selectedUid.value, targetUid.value ?? undefined);
        } else if (event.key.toLowerCase() === "e" && !event.repeat) endTurn();
    }

    watch(hand, (cards) => {
        if (selectedUid.value && !cards.some((card) => card.uid === selectedUid.value)) cancel();
    });

    onMounted(() => window.addEventListener("keydown", onKey));
    onBeforeUnmount(() => {
        window.removeEventListener("keydown", onKey);
        stopListening();
    });

    return {
        selectedUid,
        targetUid,
        drag,
        activeUid,
        activeDef,
        grab,
        tap,
        pressEnemy,
        hoverEnemy,
        endTurn,
    };
}

export type CardPlay = ReturnType<typeof useCardPlay>;

import { onBeforeUnmount, reactive, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { PLAYER_UID } from "../../engine/types";
import { useBattleStore } from "../../stores/battle";

const FLOATER_LIFETIME = 900;
/** “首次爆压减伤”不是持续效果，没有触发事件，用这个键单独记闪烁次数。 */
export const FIRST_BURST_FLASH = "firstBurst";
/** 持续效果 id 到触发次数。 */
export type Flashes = Readonly<Record<string, number>>;

export interface Floater {
    id: number;
    uid: string;
    text: string;
    blocked: boolean;
}

/** 把播放中的事件转成飘字、受击抖动、敌人前扑和爆压冲击。 */
export function useBattleFx() {
    const store = useBattleStore();
    const { t: translate } = useI18n();
    const floaters = ref<Floater[]>([]);
    const hits = reactive<Record<string, number>>({});
    const lunges = reactive<Record<string, number>>({});
    const flashes = reactive<Record<string, number>>({});
    const bursts = ref(0);
    const timers = new Set<ReturnType<typeof setTimeout>>();

    function flash(key: string): void {
        flashes[key] = (flashes[key] ?? 0) + 1;
    }

    function float(floaterId: number, uid: string, text: string, blocked = false): void {
        floaters.value.push({ id: floaterId, uid, text, blocked });
        const timer = setTimeout(() => {
            floaters.value = floaters.value.filter((floater) => floater.id !== floaterId);
            timers.delete(timer);
        }, FLOATER_LIFETIME);
        timers.add(timer);
    }

    watch(
        () => store.latest,
        (played) => {
            if (!played) return;
            const { seq, event } = played;
            if (event.type === "damaged") {
                hits[event.targetUid] = (hits[event.targetUid] ?? 0) + 1;
                const blocked = event.hpLost === 0 && event.blocked > 0;
                const amount = blocked
                    ? `${translate("battle.guard")} ${event.blocked}`
                    : `−${event.hpLost}`;
                const text =
                    event.source === "burst" ? `${translate("battle.burst")} ${amount}` : amount;
                float(seq, event.targetUid, text, blocked);
            } else if (event.type === "pressureBurst") {
                bursts.value += 1;
            } else if (event.type === "passiveGranted" || event.type === "passiveTriggered") {
                flash(event.passive.defId);
            } else if (event.type === "enemyActed") {
                lunges[event.enemyUid] = (lunges[event.enemyUid] ?? 0) + 1;
            }
        },
        { flush: "sync" }
    );

    watch(
        () => store.view?.player.nextBurstLoss,
        (current, previous) => {
            if (current === null && typeof previous === "number") flash(FIRST_BURST_FLASH);
        },
        { flush: "sync" }
    );

    onBeforeUnmount(() => timers.forEach(clearTimeout));

    const floatersFor = (uid: string = PLAYER_UID) =>
        floaters.value.filter((floater) => floater.uid === uid);

    return { floatersFor, hits, lunges, bursts, flashes };
}

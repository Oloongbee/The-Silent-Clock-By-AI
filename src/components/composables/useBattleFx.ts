import { onBeforeUnmount, reactive, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { PLAYER_UID } from "../../engine/types";
import { useBattleStore } from "../../stores/battle";

const FLOATER_LIFETIME = 900;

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
    const bursts = ref(0);
    const timers = new Set<ReturnType<typeof setTimeout>>();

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
            } else if (event.type === "enemyActed") {
                lunges[event.enemyUid] = (lunges[event.enemyUid] ?? 0) + 1;
            }
        },
        { flush: "sync" }
    );

    onBeforeUnmount(() => timers.forEach(clearTimeout));

    const floatersFor = (uid: string = PLAYER_UID) =>
        floaters.value.filter((floater) => floater.uid === uid);

    return { floatersFor, hits, lunges, bursts };
}

import { computed } from "vue";
import { useBattleStore } from "../../stores/battle";
import type { CardPlay } from "./useCardPlay";

/** 每个敌人要显示的意图、预计伤害和瞄准状态。 */
export function useEnemyRows(play: CardPlay) {
    const store = useBattleStore();

    return computed(() =>
        (store.view?.enemies ?? []).map((enemy) => {
            const alive = enemy.hp > 0;
            const uid = play.activeUid.value;
            const chosen = play.activeDef.value?.targeting === "chosen";
            const aimed = alive && chosen && play.targetUid.value === enemy.uid;
            const forecast =
                alive && uid && (aimed || !chosen) ? store.damagePreview(uid, enemy.uid) : null;
            const intent =
                alive && !store.actedEnemies.has(enemy.uid) ? store.intentOf(enemy.uid) : null;
            return { enemy, intent, forecast, aimed, targetable: alive && chosen };
        })
    );
}

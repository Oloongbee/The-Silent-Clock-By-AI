<script setup lang="ts">
import { useI18n } from "vue-i18n";
import type { PassiveInstance, PlayerState } from "../../engine/types";
import DiverArt from "../art/DiverArt.vue";
import type { Flashes, Floater } from "../composables/useBattleFx";
import FloatingNumbers from "./FloatingNumbers.vue";
import PassiveRow from "./PassiveRow.vue";
import VitalsBar from "./VitalsBar.vue";

defineProps<{
    player: PlayerState;
    hit: number;
    floaters: readonly Floater[];
    /** 卡牌给的持续效果；遗物的在状态条里。 */
    passives: readonly PassiveInstance[];
    flashes: Flashes;
}>();
const { t: translate } = useI18n();
</script>

<template>
    <article class="player">
        <div class="body">
            <span class="shake" :class="hit === 0 ? '' : hit % 2 ? 'odd' : 'even'"
                ><DiverArt
            /></span>
            <FloatingNumbers :items="floaters" />
        </div>
        <div class="info">
            <h2>{{ translate("divers.salvager.name") }}</h2>
            <VitalsBar
                :hp="player.hp"
                :max-hp="player.maxHp"
                :guard="player.guard"
                :statuses="player.statuses"
            />
            <PassiveRow v-if="passives.length" :passives="passives" :flashes="flashes" />
        </div>
    </article>
</template>

<style scoped lang="scss">
.player {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    min-height: 0;
    height: 100%;
}

.body {
    position: relative;
    flex: 0 1 340px;
    min-height: 0;
}

.shake {
    display: block;
    height: 100%;

    svg {
        display: block;
        width: 100%;
        height: 100%;
    }

    &.odd {
        animation: recoil-odd 0.28s;
    }

    &.even {
        animation: recoil-even 0.28s;
    }
}

.info {
    text-align: center;

    h2 {
        font-size: 15px;
        text-shadow: 0 1px 3px #000;
    }
}

@keyframes recoil-odd {
    30% {
        transform: translateX(-12px) rotate(-4deg);
    }
}

@keyframes recoil-even {
    30% {
        transform: translateX(-12px) rotate(-4deg);
    }
}

@media (max-width: 900px) {
    .player {
        flex-direction: row;
        justify-content: flex-start;
        align-items: center;
        gap: 6px;
    }

    .body {
        flex: 0 0 72px;
        height: 100%;
    }

    .info {
        flex: 1;
        min-width: 0;
    }
}
</style>

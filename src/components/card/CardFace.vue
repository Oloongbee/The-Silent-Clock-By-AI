<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { cardDef } from "../../stores/library";
import CardArt from "../art/CardArt.vue";
import { useGameText } from "../composables/useGameText";
import RarityMark from "./RarityMark.vue";

const props = defineProps<{
    cardId: string;
    dimmed?: boolean;
    reason?: string | null;
    lit?: boolean;
    hotkey?: string;
}>();

const { t: translate } = useI18n();
const { cardName, cardText } = useGameText();

const def = computed(() => cardDef(props.cardId));
const upgraded = computed(() => def.value?.upgradeOf !== undefined);
/** 名称可能被截断，“+”单独放一格才不会跟着消失。 */
const label = computed(() => cardName(def.value?.upgradeOf ?? props.cardId));
/** 铜牌的外形和箭头都随升降变化，不只靠颜色区分。 */
const gauge = computed(() => {
    const value = def.value?.pressure ?? 0;
    if (value > 0) return { trend: "up", mark: "▲", size: value, signed: `+${value}` };
    if (value < 0) return { trend: "down", mark: "▼", size: -value, signed: `−${-value}` };
    return { trend: "flat", mark: "＝", size: 0, signed: "0" };
});
</script>

<template>
    <span v-if="def" class="face" :class="[def.type, { dimmed, lit, upgraded }]">
        <span class="inner">
            <span class="cost">
                <span class="visually-hidden">{{
                    translate("battle.cost", { cost: def.cost })
                }}</span>
                <span aria-hidden="true">{{ def.cost }}</span>
            </span>
            <span class="pressure" :class="gauge.trend">
                <span class="visually-hidden">{{
                    translate("battle.pressureDelta", { delta: gauge.signed })
                }}</span>
                <span aria-hidden="true">{{ gauge.mark }}{{ gauge.size }}</span>
            </span>
            <span class="name"
                ><span class="label">{{ label }}</span
                ><span v-if="upgraded" class="plus">+</span></span
            >
            <span class="art"><CardArt :card-id="cardId" /></span>
            <span class="text">{{ cardText(cardId) }}</span>
            <span class="foot">
                <RarityMark :rarity="def.rarity" />
                <span class="visually-hidden">{{ translate(`rarity.${def.rarity}`) }}</span>
                {{ translate(`cardType.${def.type}`) }}
            </span>
        </span>
        <span v-if="reason" class="reason">{{ reason }}</span>
        <kbd v-if="hotkey" aria-hidden="true">{{ hotkey }}</kbd>
    </span>
</template>

<style scoped lang="scss">
.face {
    --frame: #b8945a;
    --cut: 10px;
    position: relative;
    display: block;
    width: var(--card-w);
    height: calc(var(--card-w) * 1.45);
    padding: 3px;
    background: var(--frame);
    clip-path: polygon(
        var(--cut) 0,
        calc(100% - var(--cut)) 0,
        100% var(--cut),
        100% calc(100% - var(--cut)),
        calc(100% - var(--cut)) 100%,
        var(--cut) 100%,
        0 calc(100% - var(--cut)),
        0 var(--cut)
    );
    font-size: clamp(10px, calc(var(--card-w) * 0.084), 14px);
    text-align: center;
    color: var(--paper);

    &.attack {
        --frame: #bd7a4c;
    }

    &.skill {
        --frame: #6fa892;
    }

    &.device {
        --frame: #c9a85e;
    }

    &.lit {
        --frame: #ffd58a;
    }

    &.dimmed {
        --frame: #55605a;
        color: var(--muted);

        .art {
            opacity: 0.35;
        }
    }
}

.inner {
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: 4px 4px;
    background: var(--plate);
    clip-path: inherit;
}

.cost {
    position: absolute;
    top: 5px;
    left: 5px;
    display: grid;
    place-items: center;
    width: 1.9em;
    height: 1.9em;
    border: 2px solid var(--frame);
    border-radius: 50%;
    background: #12383a;
    font-weight: bold;
}

.pressure {
    position: absolute;
    top: calc(5px + 2.1em);
    left: 4px;
    width: 2.1em;
    font-weight: bold;
    line-height: 1.7em;
    white-space: nowrap;

    &.up {
        padding-top: 0.25em;
        background: #8a3d17;
        clip-path: polygon(50% 0, 100% 28%, 100% 100%, 0 100%, 0 28%);
    }

    &.down {
        padding-bottom: 0.25em;
        background: #14594a;
        clip-path: polygon(0 0, 100% 0, 100% 72%, 50% 100%, 0 72%);
    }

    &.flat {
        margin-top: 0.15em;
        background: #3c4642;
    }
}

.name {
    display: flex;
    text-align: left;
    padding-left: 1.75em;
    min-height: 1.9em;
    font-family: var(--font-title);
    font-size: 1.1em;
    font-weight: bold;
    line-height: 1.7;
    white-space: nowrap;
    overflow: hidden;

    .label {
        min-width: 0;
        overflow: hidden;
    }

    .plus {
        flex: none;
    }
}

.upgraded {
    .name {
        color: #ffd58a;
    }

    .inner {
        background: linear-gradient(#2b2411, var(--plate) 34%);
    }
}

.art {
    display: block;
    flex: 1;
    min-height: 0;
    margin: 2px 0;
    padding: 2px 2px 2px 2em;
    border-block: 1px solid var(--brass-lo);
    background: #102d2c;

    svg {
        display: block;
        width: 100%;
        height: 100%;
    }
}

.text {
    display: grid;
    align-content: center;
    min-height: 4.1em;
    line-height: 1.3;
}

.foot {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 0.4em;
    padding-top: 2px;
    border-top: 1px solid var(--brass-lo);
    font-size: 0.86em;
    color: var(--muted);
    white-space: nowrap;
}

.reason {
    position: absolute;
    top: 42%;
    inset-inline: 3px;
    padding: 2px;
    background: #3a140c;
    border-block: 1px solid var(--danger);
    color: #ffd9cd;
    font-size: 0.9em;
}

kbd {
    position: absolute;
    top: calc(5px + 4.2em);
    left: 4px;
    width: 2.1em;
    border: 1px solid var(--brass-lo);
    background: var(--plate);
    font-family: var(--font-body);
    font-size: 1em;
    line-height: 1.2;
    color: var(--muted);
}

@media (hover: none) {
    kbd {
        display: none;
    }
}
</style>

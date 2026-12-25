<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { useBattleStore } from "../../stores/battle";
import CardFace from "../card/CardFace.vue";
import type { CardPlay } from "../composables/useCardPlay";

const props = defineProps<{ play: CardPlay }>();
const store = useBattleStore();
const { t: translate } = useI18n();

const ARC = 14;

/** 窄屏上牌多时分两排，否则每张露出的宽度不够手指点。 */
const STACK_FROM = 8;

function rowSlot(index: number, count: number) {
    const upperCount = Math.ceil(count / 2);
    const upper = index < upperCount;
    const size = upper ? upperCount : count - upperCount;
    const place = upper ? index : index - upperCount;
    return { upper, rowOffset: place - (size - 1) / 2, rowGaps: Math.max(size - 1, 1) };
}

const cards = computed(() => {
    const hand = store.view?.hand ?? [];
    const pressure = store.view?.player.pressure ?? 0;
    return hand.map((card, index) => {
        const def = store.cardDef(card.defId);
        const key = store.busy ? null : store.unplayableReason(card.uid);
        const lit =
            pressure + (def?.pressure ?? 0) >= store.pressureTerms.at &&
            (def?.effects.some((effect) => effect.when === "highPressure") ?? false);
        const offset = index - (hand.length - 1) / 2;
        return {
            ...card,
            ...rowSlot(index, hand.length),
            index,
            offset,
            lit,
            reason: key ? translate(key) : null,
        };
    });
});

const gaps = computed(() => Math.max(cards.value.length - 1, 1));
/** 牌越多、手牌区越窄，露出的部分越小，需要把牌名改为竖排。 */
const crowd = computed(() => ({
    crowded: cards.value.length > 5,
    packed: cards.value.length > 8,
    stacked: cards.value.length >= STACK_FROM,
}));
/** 弧线按最外侧的牌归一：两端贴着基线，中间抬高。 */
const edge = computed(() => Math.max((cards.value.length - 1) / 2, 1));
const tilt = computed(() => Math.min(4, 22 / Math.max(cards.value.length, 1)));
/** 打出的牌向上飞，弃掉的牌落向右下。 */
const exit = computed(() => (store.latest?.event.type === "cardPlayed" ? "fly" : "drop"));

function dragStyle(uid: string) {
    const drag = props.play.drag.value;
    if (!drag?.moved || drag.uid !== uid) return undefined;
    return {
        transform: `translate(${drag.x - drag.startX}px, ${drag.y - drag.startY}px) scale(1.06)`,
    };
}

/** 指针操作走 pointer 事件，这里只接键盘触发的点击。 */
function keyboardClick(uid: string, event: MouseEvent): void {
    if (event.detail === 0) props.play.tap(uid);
}
</script>

<template>
    <TransitionGroup
        tag="ol"
        class="hand"
        :class="crowd"
        :name="exit"
        :aria-label="translate('battle.hand')"
    >
        <li
            v-for="card in cards"
            :key="card.uid"
            class="slot"
            :class="{
                selected: play.selectedUid.value === card.uid,
                dragging: play.drag.value?.moved && play.drag.value.uid === card.uid,
                upper: crowd.stacked && card.upper,
            }"
            :style="{
                '--offset': card.offset,
                '--gaps': gaps,
                '--row-offset': card.rowOffset,
                '--row-gaps': card.rowGaps,
            }"
        >
            <button
                type="button"
                class="fan"
                :style="
                    dragStyle(card.uid) ?? {
                        '--lift': `${-ARC * (1 - (card.offset / edge) ** 2)}px`,
                        '--turn': `${card.offset * tilt}deg`,
                    }
                "
                :aria-pressed="play.selectedUid.value === card.uid"
                :aria-disabled="card.reason !== null"
                @pointerdown="play.grab(card.uid, $event)"
                @click="keyboardClick(card.uid, $event)"
            >
                <CardFace
                    :card-id="card.defId"
                    :dimmed="card.reason !== null"
                    :reason="card.reason"
                    :lit="card.lit"
                    :hotkey="card.index < 10 ? String((card.index + 1) % 10) : undefined"
                />
            </button>
        </li>
    </TransitionGroup>
</template>

<style scoped lang="scss">
.hand {
    position: relative;
    min-width: 0;
    height: calc(var(--card-w) * 1.54 + 24px);
    container-type: inline-size;
    margin: 0;
    padding: 0;
    list-style: none;
}

.slot {
    position: absolute;
    /* 倾斜的牌角会下探约 0.09 个牌宽，这里要留出来，否则被视口裁掉。 */
    bottom: calc(var(--card-w) * 0.09 + 4px);
    left: calc(
        50% - var(--card-w) / 2 + var(--offset) *
            min(var(--card-w) * 0.94, (100% - var(--card-w)) / var(--gaps))
    );
    width: var(--card-w);
}

.fan {
    display: block;
    padding: 0;
    border: 0;
    background: none;
    touch-action: none;
    user-select: none;
    -webkit-touch-callout: none;
    transform: translateY(var(--lift)) rotate(calc(var(--turn) * var(--tilt-scale, 1)));
    transition: transform 0.14s ease-out;
    filter: drop-shadow(0 4px 6px rgb(0 0 0 / 60%));
}

@media (hover: hover) {
    .slot:hover {
        z-index: 5;

        .fan {
            transform: translateY(-22px) scale(1.12);
        }
    }
}

.slot.selected {
    z-index: 8;

    .fan {
        transform: translateY(-26px) scale(1.15);
    }
}

.slot.dragging {
    z-index: 20;
    pointer-events: none;

    .fan {
        transition: none;
    }
}

@container (max-width: 520px) {
    .crowded .slot:not(.selected, .upper, :hover) {
        :deep(.name) {
            position: absolute;
            top: calc(5px + 5.8em);
            left: 5px;
            min-height: 0;
            padding: 0;
            writing-mode: vertical-rl;
            line-height: 1.6;
        }

        :deep(.art) {
            margin-top: 1.9em;
        }

        :deep(.text) {
            padding-left: 1.9em;
        }

        :deep(.reason) {
            left: 2.2em;
        }
    }
}

@container (max-width: 640px) {
    .packed .slot:not(.selected, .upper, :hover) {
        :deep(.name) {
            position: absolute;
            top: calc(5px + 5.8em);
            left: 5px;
            min-height: 0;
            padding: 0;
            writing-mode: vertical-rl;
            line-height: 1.6;
        }

        :deep(.art) {
            margin-top: 1.9em;
        }

        :deep(.text) {
            padding-left: 1.9em;
        }

        :deep(.reason) {
            left: 2.2em;
        }
    }
}

/* 上排只露出顶部，牌名要留在横排的原位；断点与上面 640px 的手牌区宽度对应。 */
@media (max-width: 660px) {
    .stacked {
        --step: 58px;
        height: calc(var(--card-w) * 1.54 + 24px + var(--step));

        .slot {
            left: calc(
                50% - var(--card-w) / 2 + var(--row-offset) *
                    min(var(--card-w) * 0.94, (100% - var(--card-w)) / var(--row-gaps))
            );
        }

        .upper {
            bottom: calc(var(--card-w) * 0.09 + 4px + var(--step));
        }

        .slot:not(.selected, .dragging) .fan {
            transform: none;
        }
    }
}

.fly-move,
.drop-move {
    transition: transform 0.2s ease-out;
}

.fly-enter-active,
.drop-enter-active,
.fly-leave-active,
.drop-leave-active {
    transition:
        transform 0.24s ease-out,
        opacity 0.24s;
}

.fly-enter-from,
.drop-enter-from {
    transform: translate(-30vw, 40px) rotate(-18deg) scale(0.4);
    opacity: 0;
}

.fly-leave-to {
    transform: translateY(-42vh) scale(0.55);
    opacity: 0;
}

.drop-leave-to {
    transform: translate(30vw, 60px) rotate(20deg) scale(0.4);
    opacity: 0;
}
</style>

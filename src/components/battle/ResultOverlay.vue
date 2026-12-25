<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useBattleStore } from "../../stores/battle";
import { useRunStore } from "../../stores/run";

defineProps<{ won: boolean }>();
const store = useBattleStore();
const runs = useRunStore();
const { t: translate } = useI18n();
const main = ref<HTMLButtonElement | null>(null);

onMounted(() => main.value?.focus());
</script>

<template>
    <div class="result" role="dialog" aria-modal="true" aria-labelledby="result-title">
        <div class="panel plate" :class="{ won }">
            <h2 id="result-title">{{ translate(won ? "result.won" : "result.lost") }}</h2>
            <p>{{ translate(won ? "result.wonText" : "result.lostText") }}</p>
            <p v-if="store.mode === 'practice'" class="seed">
                {{ translate("battle.seed", { seed: store.seed }) }}
            </p>
            <div v-if="store.mode === 'run'">
                <button
                    ref="main"
                    type="button"
                    class="brass-button primary"
                    data-action="proceed"
                    @click="runs.finishBattle()"
                >
                    {{ translate("result.proceed") }}
                </button>
            </div>
            <div v-else>
                <button
                    ref="main"
                    type="button"
                    class="brass-button primary"
                    @click="store.playAgain()"
                >
                    {{ translate("result.again") }}
                </button>
                <button type="button" class="brass-button" @click="store.leaveBattle()">
                    {{ translate("result.back") }}
                </button>
            </div>
        </div>
    </div>
</template>

<style scoped lang="scss">
.result {
    position: absolute;
    inset: 0;
    z-index: 40;
    display: grid;
    place-items: center;
    background: rgb(2 10 11 / 78%);
    animation: fade 0.4s ease-out;
}

.panel {
    width: min(440px, 92vw);
    padding: 28px 24px;
    text-align: center;
    animation: surface 0.45s ease-out;

    h2 {
        font-size: 38px;
        color: var(--danger);
    }

    &.won h2 {
        color: var(--brass-hi);
    }

    div {
        display: flex;
        justify-content: center;
        flex-wrap: wrap;
        gap: 14px;
    }
}

.seed {
    color: var(--muted);
    font-size: 12px;
}

@keyframes fade {
    from {
        opacity: 0;
    }
}

@keyframes surface {
    from {
        transform: translateY(40px);
        opacity: 0;
    }
}
</style>

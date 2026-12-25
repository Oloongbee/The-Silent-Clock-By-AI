<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useRunStore } from "../stores/run";
import { useSceneStore } from "../stores/scene";
import DiverArt from "./art/DiverArt.vue";
import SunkenBell from "./art/enemies/SunkenBell.vue";
import SunkenCity from "./art/SunkenCity.vue";
import ConfirmDialog from "./common/ConfirmDialog.vue";
import LanguageSwitch from "./common/LanguageSwitch.vue";
import { useGameText } from "./composables/useGameText";

const runs = useRunStore();
const scenes = useSceneStore();
const { t: translate } = useI18n();
const { regionName } = useGameText();

const seedText = ref("");
const confirming = ref(false);

const savedAt = computed(() => {
    const { run, room } = runs;
    if (!run || !runs.canContinue) return null;
    const params = { region: regionName(run.regionIndex), hp: run.hp, maxHp: run.maxHp };
    return room
        ? translate("title.resumeAt", { ...params, floor: room.floor })
        : translate("title.resumeEntrance", params);
});

function readSeed(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = input.value.replace(/\D/g, "");
    // 种子是 32 位无符号整数，超出的部分在这里就截掉，避免显示的和实际用的不一致。
    seedText.value = digits === "" ? "" : String(Number(digits) >>> 0);
    input.value = seedText.value;
}

function dive(): void {
    confirming.value = false;
    runs.start(seedText.value === "" ? undefined : Number(seedText.value));
}

function askToDive(): void {
    if (runs.canContinue) confirming.value = true;
    else dive();
}
</script>

<template>
    <main class="title">
        <SunkenCity />
        <div class="scenery" aria-hidden="true">
            <SunkenBell class="bell" />
            <span class="line" />
            <DiverArt class="diver" />
        </div>
        <div class="language"><LanguageSwitch /></div>
        <div class="menu">
            <h1>{{ translate("app.title") }}</h1>
            <p class="subtitle">{{ translate("app.subtitle") }}</p>
            <button
                v-if="savedAt"
                type="button"
                class="brass-button primary entry"
                data-action="continue"
                @click="runs.resume()"
            >
                {{ translate("title.resume") }}
                <small>{{ savedAt }}</small>
            </button>
            <button
                type="button"
                class="brass-button entry"
                :class="{ primary: !savedAt }"
                data-action="dive"
                @click="askToDive"
            >
                {{ translate("title.dive") }}
                <small>{{ translate("title.diveHint") }}</small>
            </button>
            <label class="seed">
                {{ translate("title.seed") }}
                <input
                    :value="seedText"
                    :placeholder="translate('title.seedHint')"
                    inputmode="numeric"
                    maxlength="10"
                    autocomplete="off"
                    @change="readSeed"
                />
            </label>
            <button
                type="button"
                class="brass-button entry"
                data-action="practice"
                @click="scenes.show('practice')"
            >
                {{ translate("title.practice") }}
                <small>{{ translate("title.practiceHint") }}</small>
            </button>
            <p v-if="runs.saveDamaged" class="problem" role="alert">
                {{ translate("title.saveDamaged") }}
            </p>
            <p v-if="runs.saveBlocked" class="problem" role="alert">
                {{ translate("title.saveBlocked") }}
            </p>
        </div>
        <ConfirmDialog
            v-if="confirming"
            :title="translate('title.replaceTitle')"
            :text="translate('title.replaceText')"
            :yes="translate('title.replaceYes')"
            :no="translate('title.replaceNo')"
            @yes="dive"
            @no="confirming = false"
        />
    </main>
</template>

<style scoped lang="scss">
.title {
    position: relative;
    display: grid;
    align-items: center;
    height: 100dvh;
    padding: 3vh 7vw;
    overflow: hidden auto;
}

/* 沉钟有一截在画面外，要在这一层裁掉，否则整页会多出滚动条。 */
.scenery {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
}

.bell,
.diver,
.line {
    position: absolute;
}

.bell {
    right: 1vw;
    bottom: -13vh;
    width: min(62vw, 105vh);
    filter: brightness(0.36) saturate(0.7);
}

.line {
    right: calc(24vw + 9.5vh);
    top: 0;
    width: 5px;
    height: 13vh;
    background: repeating-linear-gradient(#d6bd8a 0 6px, #7a5c30 6px 9px);
}

.diver {
    right: 24vw;
    top: 11vh;
    height: 26vh;
    transform-origin: 50% -40%;
    animation: sway 6s ease-in-out infinite alternate;
}

.language {
    position: absolute;
    top: 14px;
    right: 14px;
    z-index: 3;
}

.menu {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: clamp(8px, 1.8vh, 16px);
    width: min(380px, 100%);
}

h1 {
    font-size: clamp(56px, 13vh, 112px);
    line-height: 1.05;
    color: var(--brass-hi);
    text-shadow: 0 4px 0 #3b2812;
    white-space: nowrap;
}

.subtitle {
    margin: 0 0 1.5vh;
    font-size: 18px;
    letter-spacing: 0.2em;
}

.entry {
    padding: 10px 18px;
    font-size: 23px;
    text-align: left;

    small {
        display: block;
        font-family: var(--font-body);
        font-size: 13px;
        letter-spacing: 0;
        line-height: 1.5;
    }
}

.seed {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: -4px;
    padding-left: 18px;
    font-size: 14px;

    input {
        flex: 1;
        min-width: 0;
        min-height: 40px;
        padding: 6px 10px;
        border: 1px solid var(--brass);
        background: #04100f;
        color: var(--paper);
        font: inherit;

        &::placeholder {
            color: #9aa79d;
        }
    }
}

.problem {
    margin: 0;
    padding: 6px 12px;
    border: 1px solid var(--danger);
    background: #33130c;
    color: #ffe1d8;
    font-size: 14px;
}

@keyframes sway {
    from {
        transform: rotate(-5deg);
    }

    to {
        transform: rotate(5deg);
    }
}

@media (max-width: 800px) {
    .title {
        padding: 60px 20px 20px;
    }

    .bell {
        right: -30vw;
        width: 130vw;
    }

    .diver,
    .line {
        display: none;
    }

    h1 {
        font-size: clamp(48px, 15vw, 72px);
        white-space: normal;
    }

    .menu {
        margin: 0 auto;
    }
}
</style>

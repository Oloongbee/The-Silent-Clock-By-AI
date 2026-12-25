<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { LOCALES, messages } from "../../locales";

const { t: translate, locale } = useI18n();
</script>

<template>
    <div class="languages" role="group" :aria-label="translate('app.language')">
        <button
            v-for="option in LOCALES"
            :key="option"
            type="button"
            :aria-pressed="locale === option"
            :lang="option"
            @click="locale = option"
        >
            {{ messages[option].app.langName }}
        </button>
    </div>
</template>

<style scoped lang="scss">
.languages {
    display: flex;

    button {
        min-width: 40px;
        min-height: 40px;
        padding: 3px 8px;
        border: 1px solid var(--brass-lo);
        background: var(--plate);
        font-size: 12px;

        &[aria-pressed="true"] {
            background: var(--brass-hi);
            color: #1c1406;
        }
    }
}
</style>

import { createI18n } from "vue-i18n";
import { enMessages } from "./en";
import { zhMessages } from "./zh";

export const LOCALES = ["zh", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const messages = { zh: zhMessages, en: enMessages };

export const i18n = createI18n({
    legacy: false,
    locale: "zh",
    fallbackLocale: "zh",
    messages,
});

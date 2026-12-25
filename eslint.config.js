import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import vue from "eslint-plugin-vue";
import tseslint from "typescript-eslint";

const forbid = (...group) => ({
    "no-restricted-imports": [
        "error",
        { patterns: [{ group, message: "违反 docs/architecture.md 的分层" }] },
    ],
});

export default tseslint.config(
    { ignores: ["dist", "node_modules"] },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    ...vue.configs["flat/recommended"],
    {
        files: ["**/*.vue"],
        languageOptions: { parserOptions: { parser: tseslint.parser } },
    },
    { files: ["**/*.{ts,vue}"], rules: { "no-undef": "off" } },
    {
        files: ["src/engine/**/*.ts"],
        rules: {
            ...forbid(
                "vue",
                "pinia",
                "vue-i18n",
                "**/content/**",
                "**/stores/**",
                "**/components/**",
                "**/locales/**"
            ),
            "no-restricted-properties": ["error", { object: "Math", property: "random" }],
        },
    },
    {
        files: ["src/content/**/*.ts"],
        rules: forbid(
            "vue",
            "pinia",
            "vue-i18n",
            "**/stores/**",
            "**/components/**",
            "**/locales/**"
        ),
    },
    { files: ["sim/**/*.ts"], rules: forbid("vue", "pinia", "**/stores/**", "**/components/**") },
    prettier
);

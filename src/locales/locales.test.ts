import { describe, expect, it } from "vitest";
import { CONTENT, RUN_CONTENT } from "../content";
import { STATUS_IDS } from "../engine/types";
import { cardParams, passiveParams, relicParams, ruinOptionParams } from "../stores/textParams";
import type { TextParams } from "../stores/textParams";
import { i18n, LOCALES, messages } from "./index";

const ERROR_IDS = [
    "battleOver",
    "cardNotInHand",
    "notEnoughAir",
    "targetRequired",
    "invalidTarget",
    "wrongStage",
    "roomUnreachable",
    "notEnoughCoins",
    "alreadySold",
    "cannotUpgrade",
    "cannotRemove",
    "cardNotInDeck",
    "invalidOption",
];

function leaves(node: object, prefix = ""): [string, string][] {
    return Object.entries(node).flatMap(([key, value]): [string, string][] =>
        typeof value === "string"
            ? [[prefix + key, value]]
            : leaves(value as object, `${prefix}${key}.`)
    );
}

const keysOf = (node: object) => leaves(node).map(([key]) => key);
const placeholders = (text: string) =>
    [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? ""))].sort();

/** 说明文案的 key 到它能用的参数。 */
function describedContent(): [string, TextParams][] {
    return [
        ...Object.values(CONTENT.cards).map((def): [string, TextParams] => [
            `cards.${def.id}.text`,
            cardParams(CONTENT, def),
        ]),
        ...Object.values(CONTENT.passives).flatMap((def): [string, TextParams][] =>
            // 遗物的持续效果由遗物自己的文案说明。
            def.id in RUN_CONTENT.relics
                ? []
                : [[`passives.${def.id}.text`, passiveParams(CONTENT, def)]]
        ),
        ...Object.values(RUN_CONTENT.relics).map((def): [string, TextParams] => [
            `relics.${def.id}.text`,
            relicParams(CONTENT, def),
        ]),
        ...Object.values(RUN_CONTENT.ruins).flatMap((ruin) =>
            ruin.options.map((option): [string, TextParams] => [
                `ruins.${ruin.id}.options.${option.id}.detail`,
                ruinOptionParams(option),
            ])
        ),
    ];
}

function contentKeys(): string[] {
    const named = (group: string, entries: Iterable<string>, ...parts: string[]) =>
        [...entries].flatMap((entryId) => parts.map((part) => `${group}.${entryId}.${part}`));
    const originals = Object.values(CONTENT.cards).filter((def) => def.upgradeOf === undefined);
    return [
        ...describedContent().map(([key]) => key),
        ...named(
            "cards",
            originals.map((def) => def.id),
            "name"
        ),
        ...Object.values(CONTENT.enemies).flatMap((enemy) => [
            `enemies.${enemy.id}.name`,
            ...enemy.moves.map((move) => `moves.${move.id}`),
        ]),
        ...named("encounters", Object.keys(CONTENT.encounters), "name", "hint"),
        ...named("statuses", STATUS_IDS, "name", "text"),
        ...named("relics", Object.keys(RUN_CONTENT.relics), "name"),
        ...named("ruins", Object.keys(RUN_CONTENT.ruins), "name", "text"),
        ...Object.values(RUN_CONTENT.ruins).flatMap((ruin) =>
            named(
                `ruins.${ruin.id}.options`,
                ruin.options.map((option) => option.id),
                "label",
                "result"
            )
        ),
        ...named(
            "regions",
            RUN_CONTENT.regions.map((region) => region.id),
            "name",
            "text"
        ),
        ...named("divers", Object.keys(RUN_CONTENT.divers), "name"),
        ...ERROR_IDS.map((entryId) => `errors.${entryId}`),
    ];
}

describe("locales", () => {
    it("中英文案的 key 完全对齐", () => {
        expect(keysOf(messages.en).sort()).toEqual(keysOf(messages.zh).sort());
    });

    it("内容里的每个 id 都有文案", () => {
        const keys = new Set(keysOf(messages.zh));
        expect(contentKeys().filter((key) => !keys.has(key))).toEqual([]);
    });

    it("强化版不单独写名字", () => {
        const names = keysOf(messages.zh).filter((key) => /^cards\.\w+Plus\.name$/.test(key));
        expect(names).toEqual([]);
    });

    it.each(LOCALES)("%s 内容文案的占位符与内容数据的参数一一对应", (locale) => {
        const texts = new Map(leaves(messages[locale]));
        for (const [key, params] of describedContent()) {
            expect(placeholders(texts.get(key) ?? ""), key).toEqual(Object.keys(params).sort());
        }
    });

    it("同一条文案中英文用的占位符相同", () => {
        const english = new Map(leaves(messages.en));
        for (const [key, text] of leaves(messages.zh)) {
            expect(placeholders(english.get(key) ?? ""), key).toEqual(placeholders(text));
        }
    });

    it("每条消息都能编译出非空文本", () => {
        for (const locale of LOCALES) {
            for (const [key, text] of leaves(messages[locale])) {
                const params = Object.fromEntries(placeholders(text).map((name) => [name, "7"]));
                const shown = i18n.global.t(key, params, { locale });
                expect(shown, `${locale}:${key}`).toBe(text.replace(/\{\w+\}/g, "7"));
            }
        }
    });
});

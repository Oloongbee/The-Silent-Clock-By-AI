import { describe, expect, it } from "vitest";
import { CONTENT } from "../content";
import { STATUS_IDS } from "../engine/types";
import { i18n, LOCALES, messages } from "./index";

function leafKeys(node: object, prefix = ""): string[] {
    return Object.entries(node).flatMap(([key, value]) =>
        typeof value === "string" ? [prefix + key] : leafKeys(value as object, `${prefix}${key}.`)
    );
}

function contentKeys(): string[] {
    return [
        ...Object.keys(CONTENT.cards).flatMap((entryId) => [
            `cards.${entryId}.name`,
            `cards.${entryId}.text`,
        ]),
        ...Object.values(CONTENT.enemies).flatMap((enemy) => [
            `enemies.${enemy.id}.name`,
            ...enemy.moves.map((move) => `moves.${move.id}`),
        ]),
        ...Object.keys(CONTENT.encounters).flatMap((entryId) => [
            `encounters.${entryId}.name`,
            `encounters.${entryId}.hint`,
        ]),
        ...STATUS_IDS.flatMap((entryId) => [
            `statuses.${entryId}.name`,
            `statuses.${entryId}.text`,
        ]),
        ...["battleOver", "cardNotInHand", "notEnoughAir", "targetRequired", "invalidTarget"].map(
            (entryId) => `errors.${entryId}`
        ),
    ];
}

describe("locales", () => {
    it("中英文案的 key 完全对齐", () => {
        expect(leafKeys(messages.en).sort()).toEqual(leafKeys(messages.zh).sort());
    });

    it("内容里的每个 id 都有文案", () => {
        expect(Object.keys(CONTENT.cards)).toHaveLength(16);
        const keys = new Set(leafKeys(messages.zh));
        expect(contentKeys().filter((key) => !keys.has(key))).toEqual([]);
    });

    it("每条消息都能编译出非空文本", () => {
        for (const locale of LOCALES) {
            for (const key of leafKeys(messages[locale])) {
                const text = i18n.global.t(
                    key,
                    { count: 1, min: 1, name: "x", at: 1, loss: 1, after: 1 },
                    { locale }
                );
                expect(text, `${locale}:${key}`).not.toBe("");
                expect(text, `${locale}:${key}`).not.toBe(key);
            }
        }
    });
});

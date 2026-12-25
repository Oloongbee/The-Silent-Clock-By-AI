import { describe, expect, it } from "vitest";
import { CONTENT, STARTER_DECK } from "./index";

describe("内容引用完整性", () => {
    it("每张表的键与条目 id 一致", () => {
        for (const table of [CONTENT.cards, CONTENT.enemies, CONTENT.encounters]) {
            for (const [key, value] of Object.entries(table)) expect(value.id).toBe(key);
        }
    });

    it("起始牌组 16 张且都引用存在的卡牌", () => {
        expect(STARTER_DECK).toHaveLength(16);
        for (const defId of STARTER_DECK) expect(CONTENT.cards).toHaveProperty(defId);
    });

    it("遭遇引用的敌人存在，startMoves 在招式表范围内", () => {
        for (const encounter of Object.values(CONTENT.encounters)) {
            encounter.enemies.forEach((defId, index) => {
                const enemy = CONTENT.enemies[defId];
                expect(enemy).toBeDefined();
                expect(encounter.startMoves?.[index] ?? 0).toBeLessThan(enemy?.moves.length ?? 0);
            });
        }
    });

    it("需要指定目标的效果只出现在 targeting 为 chosen 的牌上，反之亦然", () => {
        for (const def of Object.values(CONTENT.cards)) {
            const needsTarget = def.effects.some(
                (effect) => "target" in effect && effect.target === "chosen"
            );
            expect([def.id, def.targeting === "chosen"]).toEqual([def.id, needsTarget]);
        }
    });

    it("敌人招式非空、id 唯一，且不使用需要玩家指定的目标", () => {
        for (const enemy of Object.values(CONTENT.enemies)) {
            expect(enemy.moves.length).toBeGreaterThan(0);
            expect(new Set(enemy.moves.map((move) => move.id)).size).toBe(enemy.moves.length);
            for (const effect of enemy.moves.flatMap((move) => move.effects)) {
                if ("target" in effect) expect(["player", "self"]).toContain(effect.target);
            }
        }
    });
});

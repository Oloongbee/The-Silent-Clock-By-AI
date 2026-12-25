import { describe, expect, it } from "vitest";
import type { Effect } from "../engine";
import { CONTENT, RUN_CONTENT, STARTER_DECK } from "./index";

describe("内容引用完整性", () => {
    it("每张表的键与条目 id 一致", () => {
        const { divers, relics, ruins } = RUN_CONTENT;
        const { cards, enemies, encounters, passives } = CONTENT;
        for (const table of [cards, enemies, encounters, passives, divers, relics, ruins]) {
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

    it("22 张原版牌各有一张强化版：id 加 Plus，稀有度、类型、目标和水压不变，效果或费用有变化", () => {
        const base = Object.values(CONTENT.cards).filter((def) => def.upgradeOf === undefined);
        expect(base).toHaveLength(22);
        expect(Object.keys(CONTENT.cards)).toHaveLength(44);
        for (const def of base) {
            const upgraded = CONTENT.cards[`${def.id}Plus`];
            expect(upgraded, def.id).toMatchObject({
                upgradeOf: def.id,
                rarity: def.rarity,
                type: def.type,
                targeting: def.targeting,
                pressure: def.pressure,
            });
            expect([upgraded?.cost, upgraded?.effects], def.id).not.toEqual([
                def.cost,
                def.effects,
            ]);
        }
    });

    it("持续效果的引用都存在，且不使用需要玩家指定的目标", () => {
        const granted = Object.values(CONTENT.cards)
            .flatMap((def) => def.effects)
            .flatMap((effect) => (effect.kind === "grantPassive" ? [effect.passiveId] : []));
        const fromRelics = Object.values(RUN_CONTENT.relics).flatMap((def) => def.passives ?? []);
        expect(granted.length).toBeGreaterThan(0);
        for (const passiveId of [...granted, ...fromRelics]) {
            expect(CONTENT.passives).toHaveProperty(passiveId);
        }
        const effects: Effect[] = Object.values(CONTENT.passives).flatMap((def) => [
            ...def.effects,
        ]);
        for (const effect of effects) {
            if ("target" in effect) expect(effect.target).not.toBe("chosen");
        }
    });

    it("职业：初始遗物存在，牌池不重复、不含起始牌和强化版，三种稀有度都够选", () => {
        for (const diver of Object.values(RUN_CONTENT.divers)) {
            expect(RUN_CONTENT.relics).toHaveProperty(diver.starterRelic);
            for (const defId of diver.starterDeck) expect(CONTENT.cards).toHaveProperty(defId);
            expect(new Set(diver.cardPool).size).toBe(diver.cardPool.length);
            const rarities = diver.cardPool.map((defId) => {
                const def = CONTENT.cards[defId];
                expect(def?.upgradeOf, defId).toBeUndefined();
                return def?.rarity;
            });
            expect(rarities).not.toContain("starter");
            for (const rarity of ["common", "uncommon", "rare"]) {
                expect(rarities.filter((value) => value === rarity).length).toBeGreaterThan(3);
            }
        }
    });

    it("区域：3 个，遭遇互不重复且都存在，全部遭遇都被用到", () => {
        expect(RUN_CONTENT.regions).toHaveLength(3);
        const used = RUN_CONTENT.regions.flatMap((region) => {
            expect(region.encounters).toHaveLength(4);
            return [...region.encounters, ...region.elites, region.boss];
        });
        expect([...used].sort()).toEqual(Object.keys(CONTENT.encounters).sort());
    });

    it("遗迹：选项 id 不重复，pickCard 只在最后，至少一个选项不花钱", () => {
        for (const ruin of Object.values(RUN_CONTENT.ruins)) {
            const { options } = ruin;
            expect(new Set(options.map((option) => option.id)).size).toBe(options.length);
            expect(options.some((option) => (option.cost ?? 0) === 0)).toBe(true);
            for (const { outcomes } of options) {
                const pickAt = outcomes.findIndex((outcome) => outcome.kind === "pickCard");
                if (pickAt >= 0) expect(pickAt).toBe(outcomes.length - 1);
            }
        }
    });
});

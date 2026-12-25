/** 把内容定义转成文案的插值参数。文案里的数字都从这里来，调平衡时不用改文案。 */
import type { RelicDef, RuinOption } from "../engine/run/types";
import type { CardDef, ContentDb, Effect, PassiveDef } from "../engine/types";

/** 占位符名到数值；rarity 是稀有度 id，由界面翻译成名称。 */
export type TextParams = Record<string, string | number>;

function rawParams(content: ContentDb, effect: Effect): TextParams {
    switch (effect.kind) {
        case "damage":
            return {
                ...(typeof effect.amount === "number"
                    ? { damage: effect.amount }
                    : { perPressure: effect.amount.perPressure }),
                ...(effect.highPressureBonus !== undefined && { bonus: effect.highPressureBonus }),
                ...(effect.times !== undefined && { times: effect.times }),
            };
        case "guard":
            return { guard: effect.amount };
        case "status":
            return { [effect.status]: effect.stacks };
        case "draw":
            return { draw: effect.count };
        case "gainAir":
            return { air: effect.amount };
        case "pressure":
            return { pressure: effect.amount };
        case "ventAll":
            return { guardPerPoint: effect.guardPerPoint };
        case "raisePressureLimit":
            return { limit: effect.amount };
        case "grantPassive": {
            const passive = content.passives[effect.passiveId];
            return passive ? passiveParams(content, passive) : {};
        }
        default: {
            const unreachable: never = effect;
            throw new Error(`unknown effect: ${JSON.stringify(unreachable)}`);
        }
    }
}

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/**
 * 只在高压时结算的效果加 high 前缀，如 highGuard。
 * 同名参数第二次出现时加序号，如 damage2，不会互相覆盖。
 */
export function effectParams(content: ContentDb, effects: readonly Effect[]): TextParams {
    const params: TextParams = {};
    for (const effect of effects) {
        for (const [name, value] of Object.entries(rawParams(content, effect))) {
            const base = effect.when === "highPressure" ? `high${capitalize(name)}` : name;
            let key = base;
            for (let i = 2; key in params; i++) key = `${base}${i}`;
            params[key] = value;
        }
    }
    return params;
}

export function cardParams(content: ContentDb, def: CardDef): TextParams {
    return effectParams(content, def.effects);
}

export function passiveParams(content: ContentDb, def: PassiveDef): TextParams {
    return effectParams(content, def.effects);
}

export function relicParams(content: ContentDb, def: RelicDef): TextParams {
    const passives = (def.passives ?? []).flatMap((passiveId) => content.passives[passiveId] ?? []);
    return {
        ...effectParams(
            content,
            passives.flatMap((passive) => passive.effects)
        ),
        ...(def.firstBurstLoss !== undefined && { loss: def.firstBurstLoss }),
        ...(def.pressureLimit !== undefined && { limit: def.pressureLimit }),
        ...(def.healAfterBattle !== undefined && { heal: def.healAfterBattle }),
        ...(def.priceFactor !== undefined && {
            discount: Math.round((1 - def.priceFactor) * 100),
        }),
        ...(def.deepLaneCoins !== undefined && { coins: def.deepLaneCoins }),
        ...(def.maxHpOnGain !== undefined && { maxHp: def.maxHpOnGain }),
    };
}

/** 数值都取绝对值，得失由文案本身说明。 */
export function ruinOptionParams(option: RuinOption): TextParams {
    const params: TextParams = option.cost === undefined ? {} : { cost: option.cost };
    for (const outcome of option.outcomes) {
        if (outcome.kind === "coins" || outcome.kind === "hp" || outcome.kind === "maxHp") {
            params[outcome.kind] = Math.abs(outcome.amount);
        } else if (outcome.kind === "gainCard") {
            params.rarity = outcome.rarity;
        } else if (outcome.kind === "upgradeRandom") {
            params.count = outcome.count;
        }
    }
    return params;
}

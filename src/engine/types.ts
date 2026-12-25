/** 引擎的公共契约。引擎、内容、界面和自动对战都只依赖这里的类型。 */

export const STATUS_IDS = ["crack", "rust", "leak"] as const;
export type StatusId = (typeof STATUS_IDS)[number];
export type Statuses = Record<StatusId, number>;

export type CardType = "attack" | "skill" | "device";
/** chosen 需要玩家指定一个敌人；none 直接打出。 */
export type CardTargeting = "chosen" | "none";
export type EffectTarget = "chosen" | "allEnemies" | "player" | "self";

/** 固定值，或随当前水压变化的值。 */
export type Amount = number | { perPressure: number };

interface EffectBase {
    /** 只在高压时结算。 */
    when?: "highPressure";
}

export type Effect = EffectBase &
    (
        | {
              kind: "damage";
              target: EffectTarget;
              amount: Amount;
              /** 高压时加到每次攻击上的伤害。 */
              highPressureBonus?: number;
              times?: number;
          }
        | { kind: "guard"; target: EffectTarget; amount: number }
        | { kind: "status"; target: EffectTarget; status: StatusId; stacks: number }
        | { kind: "draw"; count: number }
        | { kind: "gainAir"; amount: number }
        | { kind: "pressure"; amount: number }
        | { kind: "ventAll"; guardPerPoint: number }
        | { kind: "raisePressureLimit"; amount: number }
    );

export interface CardDef {
    id: string;
    type: CardType;
    cost: number;
    /** 打出时的水压变化，先于 effects 结算。 */
    pressure: number;
    targeting: CardTargeting;
    effects: readonly Effect[];
    /** 打出后移出本场战斗。 */
    exhaust?: boolean;
}

export interface MoveDef {
    id: string;
    effects: readonly Effect[];
}

export interface EnemyDef {
    id: string;
    maxHp: number;
    /** 按顺序循环。 */
    moves: readonly MoveDef[];
}

export interface EncounterDef {
    id: string;
    enemies: readonly string[];
    /** 各敌人从招式表的第几招开始，缺省为 0，用来错开同种敌人。 */
    startMoves?: readonly number[];
}

export interface ContentDb {
    cards: Readonly<Record<string, CardDef>>;
    enemies: Readonly<Record<string, EnemyDef>>;
    encounters: Readonly<Record<string, EncounterDef>>;
}

export interface CardInstance {
    uid: string;
    defId: string;
}

export interface PlayerState {
    hp: number;
    maxHp: number;
    guard: number;
    air: number;
    airPerTurn: number;
    pressure: number;
    pressureLimit: number;
    statuses: Statuses;
}

export interface EnemyState {
    uid: string;
    defId: string;
    hp: number;
    maxHp: number;
    guard: number;
    statuses: Statuses;
    /** 当前公开的招式在 moves 中的下标。 */
    moveIndex: number;
}

export type BattlePhase = "player" | "won" | "lost";

/** 可直接 JSON 序列化。 */
export interface BattleState {
    encounterId: string;
    phase: BattlePhase;
    turn: number;
    rngState: number;
    player: PlayerState;
    /** 阵亡的敌人保留在数组里，hp 为 0。 */
    enemies: EnemyState[];
    drawPile: CardInstance[];
    hand: CardInstance[];
    discardPile: CardInstance[];
    exhaustPile: CardInstance[];
}

export type Command =
    { type: "playCard"; cardUid: string; targetUid?: string } | { type: "endTurn" };

/** 玩家的 uid 固定为 PLAYER_UID，敌人用自己的 uid。 */
export const PLAYER_UID = "player";

export type DamageSource = "attack" | "leak" | "burst";

export type BattleEvent =
    | { type: "turnStarted"; turn: number }
    | { type: "cardPlayed"; card: CardInstance; targetUid?: string }
    | { type: "cardDrawn"; card: CardInstance }
    | { type: "cardDiscarded"; card: CardInstance }
    | { type: "cardExhausted"; card: CardInstance }
    | { type: "pileShuffled"; count: number }
    | { type: "airChanged"; air: number }
    | { type: "pressureChanged"; from: number; to: number; limit: number }
    | { type: "pressureBurst"; hpLost: number }
    | {
          type: "damaged";
          targetUid: string;
          source: DamageSource;
          blocked: number;
          hpLost: number;
          hp: number;
          guard: number;
      }
    | { type: "guardChanged"; targetUid: string; guard: number }
    | { type: "statusChanged"; targetUid: string; status: StatusId; stacks: number }
    | { type: "enemyActed"; enemyUid: string; moveId: string }
    | { type: "enemyDefeated"; enemyUid: string }
    | { type: "battleEnded"; result: "won" | "lost" };

export interface StepResult {
    state: BattleState;
    events: BattleEvent[];
}

export interface BattleSetup {
    encounterId: string;
    /** 牌组，按 CardDef 的 id 列出。 */
    deck: readonly string[];
    seed: number;
    hp?: number;
    maxHp?: number;
}

/** 界面用的预览，数值已计入状态修正。 */
export interface IntentPreview {
    enemyUid: string;
    moveId: string;
    attack?: { amount: number; times: number };
    guard?: number;
    pressure?: number;
    statuses: { status: StatusId; stacks: number }[];
}

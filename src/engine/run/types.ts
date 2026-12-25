/** 整局层的公共契约，与战斗层同构：纯函数、可序列化、返回事件。 */
import type { CardRarity, ContentDb, PressureRules } from "../types";

export const LANES = ["shallow", "middle", "deep"] as const;
export type Lane = (typeof LANES)[number];

export type RoomType = "battle" | "elite" | "airPocket" | "merchant" | "ruin" | "boss";

export interface MapRoom {
    id: string;
    /** 从 1 开始；首领在最后一层，lane 固定为 middle。 */
    floor: number;
    lane: Lane;
    type: RoomType;
    /** 下一层可以去的房间 id。 */
    next: readonly string[];
    encounterId?: string;
    ruinId?: string;
}

export interface RegionDef {
    id: string;
    encounters: readonly string[];
    elites: readonly string[];
    boss: string;
}

export interface DiverDef {
    id: string;
    maxHp: number;
    pressure: PressureRules;
    starterDeck: readonly string[];
    /** 奖励和商贩可能出现的牌，不含起始牌和强化版。 */
    cardPool: readonly string[];
    starterRelic: string;
}

export interface RelicDef {
    id: string;
    /** 进入战斗时带上的持续效果。 */
    passives?: readonly string[];
    firstBurstLoss?: number;
    pressureLimit?: number;
    healAfterBattle?: number;
    /** 价格乘以这个系数。 */
    priceFactor?: number;
    deepLaneCoins?: number;
    maxHpOnGain?: number;
}

export type RunOutcome =
    | { kind: "coins"; amount: number }
    | { kind: "hp"; amount: number }
    | { kind: "maxHp"; amount: number }
    | { kind: "gainCard"; rarity: CardRarity }
    | { kind: "gainRelic" }
    | { kind: "upgradeRandom"; count: number }
    /** 需要玩家再选一张牌，必须放在 outcomes 的最后。 */
    | { kind: "pickCard"; purpose: DeckPickPurpose };

export type DeckPickPurpose = "remove" | "upgrade";

export interface RuinOption {
    id: string;
    /** 铜币不够时不能选。费用在结算 outcomes 之前扣除。 */
    cost?: number;
    outcomes: readonly RunOutcome[];
}

export interface RuinDef {
    id: string;
    options: readonly RuinOption[];
}

export interface RunDb {
    battle: ContentDb;
    divers: Readonly<Record<string, DiverDef>>;
    regions: readonly RegionDef[];
    relics: Readonly<Record<string, RelicDef>>;
    ruins: Readonly<Record<string, RuinDef>>;
}

export interface DeckCard {
    uid: string;
    /** 强化后直接换成强化版的 id。 */
    defId: string;
}

export interface ShopItem {
    id: string;
    price: number;
    sold: boolean;
}

export type RunStage =
    | { kind: "map" }
    | { kind: "battle"; encounterId: string; pressure: number; seed: number }
    /** 铜币和遗物在进入这一阶段时已经入账，这里只用于展示。 */
    | {
          kind: "reward";
          coins: number;
          relicId: string | null;
          healed: number;
          cardChoices: readonly string[];
      }
    | {
          kind: "merchant";
          cards: readonly ShopItem[];
          relics: readonly ShopItem[];
          removalPrice: number;
          removalUsed: boolean;
      }
    | { kind: "airPocket" }
    /** chosen 为 null 时等待选择；picking 不为 null 时等待选牌。 */
    | {
          kind: "ruin";
          ruinId: string;
          chosen: string | null;
          picking: DeckPickPurpose | null;
      }
    | { kind: "won" }
    | { kind: "lost" };

/** 按用途分流，互不影响。战斗种子由 battle 流派生。 */
export interface RunRng {
    battle: number;
    map: number;
    reward: number;
}

export interface RunStats {
    roomsVisited: number;
    battlesWon: number;
    elitesWon: number;
    deepRooms: number;
}

export interface RunState {
    seed: number;
    diverId: string;
    rng: RunRng;
    hp: number;
    maxHp: number;
    coins: number;
    deck: readonly DeckCard[];
    /** 用于生成不重复的 DeckCard uid。 */
    nextCardUid: number;
    relics: readonly string[];
    regionIndex: number;
    rooms: readonly MapRoom[];
    /** 当前所在房间；刚进入区域时为 null。 */
    roomId: string | null;
    /** 本区域已经走过的房间，按顺序。 */
    path: readonly string[];
    removalsBought: number;
    stage: RunStage;
    stats: RunStats;
}

export type RunCommand =
    | { type: "enterRoom"; roomId: string }
    | { type: "finishBattle"; won: boolean; hp: number }
    /** cardId 为 null 表示不拿。选完回到地图；首领之后进入下一区域。 */
    | { type: "chooseReward"; cardId: string | null }
    | { type: "buyCard"; index: number }
    | { type: "buyRelic"; index: number }
    | { type: "buyRemoval"; cardUid: string }
    | { type: "rest" }
    | { type: "upgradeCard"; cardUid: string }
    | { type: "chooseRuinOption"; optionId: string }
    /** 遗迹里需要选牌时使用。 */
    | { type: "pickDeckCard"; cardUid: string }
    /** 离开商贩，或离开已经结算完的遗迹。 */
    | { type: "leaveRoom" };

export type RunEvent =
    | { type: "roomEntered"; room: MapRoom }
    | { type: "coinsChanged"; from: number; to: number }
    | { type: "hpChanged"; from: number; to: number; maxHp: number }
    | { type: "cardGained"; card: DeckCard }
    | { type: "cardRemoved"; card: DeckCard }
    | { type: "cardUpgraded"; from: DeckCard; to: DeckCard }
    | { type: "relicGained"; relicId: string }
    | { type: "regionEntered"; regionIndex: number }
    | { type: "runEnded"; won: boolean };

export interface RunStepResult {
    run: RunState;
    events: RunEvent[];
}

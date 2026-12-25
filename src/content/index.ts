import type { ContentDb } from "../engine";
import { CARDS } from "./cards";
import { ENCOUNTERS } from "./encounters";
import { ENEMIES } from "./enemies";

export const CONTENT: ContentDb = { cards: CARDS, enemies: ENEMIES, encounters: ENCOUNTERS };
export { STARTER_DECK } from "./decks";

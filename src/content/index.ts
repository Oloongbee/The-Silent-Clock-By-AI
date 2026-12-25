import type { ContentDb } from "../engine";
import type { RunDb } from "../engine/run";
import { CARDS } from "./cards";
import { DIVERS } from "./divers";
import { ENCOUNTERS } from "./encounters";
import { ENEMIES } from "./enemies";
import { PASSIVES } from "./passives";
import { REGIONS } from "./regions";
import { RELICS } from "./relics";
import { RUINS } from "./ruins";

export const CONTENT: ContentDb = {
    passives: PASSIVES,
    cards: CARDS,
    enemies: ENEMIES,
    encounters: ENCOUNTERS,
};
export const RUN_CONTENT: RunDb = {
    battle: CONTENT,
    divers: DIVERS,
    regions: REGIONS,
    relics: RELICS,
    ruins: RUINS,
};
export { STARTER_DECK } from "./decks";

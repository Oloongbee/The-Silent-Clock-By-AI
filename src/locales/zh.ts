import { zhContent } from "./zh.content";
import { zhUi } from "./zh.ui";

export const zhMessages = { ...zhUi, ...zhContent };

export type Messages = typeof zhMessages;

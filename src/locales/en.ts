import { enContent } from "./en.content";
import { enUi } from "./en.ui";
import type { Messages } from "./zh";

export const enMessages: Messages = { ...enUi, ...enContent };

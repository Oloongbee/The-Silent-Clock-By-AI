/** 携带 i18n message key，由界面翻译。 */
export class GameError extends Error {
    constructor(
        readonly messageKey: string,
        readonly params?: Record<string, string | number>
    ) {
        super(messageKey);
        this.name = "GameError";
    }
}

export function isGameError(error: unknown): error is GameError {
    return error instanceof GameError;
}

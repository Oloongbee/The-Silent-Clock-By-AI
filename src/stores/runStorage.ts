/** 隐私模式下连读取 localStorage 属性都可能抛错，所以每次访问都要包住。 */
const SAVE_KEY = "sunken-bell.run";

export function readSave(): string | null {
    try {
        return localStorage.getItem(SAVE_KEY);
    } catch {
        return null;
    }
}

/** 返回是否写入成功。 */
export function writeSave(text: string): boolean {
    try {
        localStorage.setItem(SAVE_KEY, text);
        return true;
    } catch {
        return false;
    }
}

export function clearSave(): void {
    try {
        localStorage.removeItem(SAVE_KEY);
    } catch {
        // 写不进去的环境里本来就没有存档可清。
    }
}

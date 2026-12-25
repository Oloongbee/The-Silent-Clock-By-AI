/** 敌人在战场上占的宽度（相对普通敌人）和高度（占可用高度的比例），用来拉开体量差距。 */
export interface Bulk {
    wide: number;
    tall: number;
}

const BULKS: Readonly<Record<string, Bulk>> = {
    siltLeech: { wide: 0.72, tall: 0.62 },
    wireUrchin: { wide: 0.85, tall: 0.72 },
    lanternEel: { wide: 0.9, tall: 0.82 },
    shellwright: { wide: 1, tall: 0.92 },
    pumpTrooper: { wide: 0.9, tall: 0.88 },
    drownedChorister: { wide: 0.85, tall: 0.88 },
    anchorWarden: { wide: 1.2, tall: 1 },
    tideDispatcher: { wide: 1.2, tall: 1 },
    sluiceCrab: { wide: 1.8, tall: 1 },
    boilerMother: { wide: 1.9, tall: 1 },
    sunkenBell: { wide: 2.6, tall: 1 },
};

export const bulkOf = (enemyId: string): Bulk => BULKS[enemyId] ?? { wide: 1, tall: 1 };

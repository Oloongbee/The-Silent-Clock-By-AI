import type { zhContent } from "./zh.content";

/** 抽牌数写成 “Draw 2.” 这种句式，省去单复数变化。 */
export const enContent: typeof zhContent = {
    divers: { salvager: { name: "Salvage diver" } },
    cards: {
        hook: { name: "Iron Hook", text: "Deal {damage} damage." },
        brace: { name: "Shell Up", text: "Gain {guard} guard." },
        exhale: { name: "Exhale", text: "Draw {draw}." },
        anchorDrop: {
            name: "Anchor Drop",
            text: "Deal {damage} damage. High pressure: {bonus} more.",
        },
        prySeam: { name: "Pry the Seam", text: "Deal {damage} damage. Apply {crack} Crack." },
        rivetBurst: { name: "Rivet Burst", text: "Deal {damage} damage {times} times." },
        dragnet: { name: "Dragnet", text: "Deal {damage} damage to all enemies." },
        sealPlate: {
            name: "Seal Plate",
            text: "Gain {guard} guard. High pressure: draw {highDraw}.",
        },
        puncture: { name: "Puncture", text: "Apply {leak} Leak." },
        ballast: { name: "Ballast", text: "Gain {air} air. Draw {draw}." },
        ventValve: {
            name: "Vent Valve",
            text: "Reset pressure to 0. Gain {guardPerPoint} guard per point released.",
        },
        brine: { name: "Brine", text: "Apply {rust} Rust to all enemies." },
        deepBreath: { name: "Deep Breath", text: "Draw {draw}." },
        implode: {
            name: "Implosion",
            text: "Deal {damage} damage to all enemies. High pressure: {bonus} more.",
        },
        thickGlass: {
            name: "Thick Glass",
            text: "Pressure limit +{limit} this battle. Removed after use.",
        },
        bellToll: {
            name: "Toll the Bell",
            text: "Deal {perPressure} damage per point of pressure.",
        },
        weldTorch: {
            name: "Weld Torch",
            text: "Deal {damage} damage. High pressure: apply {highCrack} Crack.",
        },
        redLine: {
            name: "Red Line",
            text: "Deal {damage} damage. High pressure: deal {highDamage} again.",
        },
        winch: { name: "Winch", text: "Draw {draw}. High pressure: gain {highAir} air." },
        fullHold: {
            name: "Full Hold",
            text: "Gain {guard} guard. High pressure: gain {highGuard} more.",
        },
        cutCable: {
            name: "Cut Cable",
            text: "Deal {damage} damage. High pressure: draw {highDraw}.",
        },
        splitBoiler: {
            name: "Split Boiler",
            text: "Lasting: each burst deals {damage} damage to all enemies. Removed after use.",
        },
        hookPlus: { text: "Deal {damage} damage." },
        bracePlus: { text: "Gain {guard} guard." },
        exhalePlus: { text: "Draw {draw}." },
        anchorDropPlus: { text: "Deal {damage} damage. High pressure: {bonus} more." },
        prySeamPlus: { text: "Deal {damage} damage. Apply {crack} Crack." },
        rivetBurstPlus: { text: "Deal {damage} damage {times} times." },
        dragnetPlus: { text: "Deal {damage} damage to all enemies." },
        sealPlatePlus: { text: "Gain {guard} guard. High pressure: draw {highDraw}." },
        puncturePlus: { text: "Apply {leak} Leak." },
        ballastPlus: { text: "Gain {air} air. Draw {draw}." },
        ventValvePlus: {
            text: "Reset pressure to 0. Gain {guardPerPoint} guard per point released.",
        },
        brinePlus: { text: "Apply {rust} Rust to all enemies." },
        deepBreathPlus: { text: "Draw {draw}." },
        implodePlus: {
            text: "Deal {damage} damage to all enemies. High pressure: {bonus} more.",
        },
        thickGlassPlus: { text: "Pressure limit +{limit} this battle. Removed after use." },
        bellTollPlus: { text: "Deal {perPressure} damage per point of pressure." },
        weldTorchPlus: { text: "Deal {damage} damage. High pressure: apply {highCrack} Crack." },
        redLinePlus: { text: "Deal {damage} damage. High pressure: deal {highDamage} again." },
        winchPlus: { text: "Draw {draw}. High pressure: gain {highAir} air." },
        fullHoldPlus: { text: "Gain {guard} guard. High pressure: gain {highGuard} more." },
        cutCablePlus: { text: "Deal {damage} damage. High pressure: draw {highDraw}." },
        splitBoilerPlus: {
            text: "Lasting: each burst deals {damage} damage to all enemies. Removed after use.",
        },
    },
    passives: {
        splitBoiler: {
            name: "Split Boiler",
            text: "Each burst deals {damage} damage to all enemies.",
        },
        splitBoilerPlus: {
            name: "Split Boiler+",
            text: "Each burst deals {damage} damage to all enemies.",
        },
    },
    relics: {
        oldHelmet: {
            name: "Old Copper Helmet",
            text: "The first burst of each battle costs only {loss} health.",
        },
        brassCompass: { name: "Brass Compass", text: "Draw {draw} extra when a battle starts." },
        tarredRope: { name: "Tarred Rope", text: "Gain {guard} guard when a battle starts." },
        spareTank: { name: "Spare Tank", text: "Gain {air} air when a battle starts." },
        reliefSpout: {
            name: "Old Relief Spout",
            text: "At the start of each turn, gain {highGuard} guard if you are at high pressure.",
        },
        steamWhistle: {
            name: "Steam Whistle",
            text: "The first time you reach high pressure in a battle, deal {damage} damage to all enemies.",
        },
        crackedLens: {
            name: "Cracked Lens",
            text: "All enemies start each battle with {crack} Crack.",
        },
        thickGasket: { name: "Thick Gasket", text: "Pressure limit +{limit}." },
        barnacleCharm: {
            name: "Barnacle Charm",
            text: "Recover {heal} health after winning a battle.",
        },
        tradeToken: {
            name: "Trade Token",
            text: "Prices are {discount}% lower at every merchant you meet from now on.",
        },
        deepLogbook: {
            name: "Deep Logbook",
            text: "Gain {coins} extra coins after winning a battle in the deep lane.",
        },
        coralHeart: {
            name: "Coral Heart",
            text: "When gained, max health +{maxHp} and recover {maxHp} health.",
        },
    },
    ruins: {
        floodedVault: {
            name: "Flooded Vault",
            text: "The round door is stuck half open and water pushes through the gap. The coins inside are still neatly stacked.",
            options: {
                pry: {
                    label: "Pry it open",
                    detail: "Lose {hp} health. Gain {coins} coins.",
                    result: "The door swings into your shoulder. The coins fill half a net.",
                },
                leave: {
                    label: "Leave",
                    detail: "Nothing happens.",
                    result: "The hinges keep groaning. You do not look back.",
                },
            },
        },
        bellMoss: {
            name: "Bell Moss",
            text: "Glowing moss fills the crack of a half-buried bell. Wherever it touches your fingers, you forget a little.",
            options: {
                scrape: {
                    label: "Scrape it off",
                    detail: "Lose {hp} health. Remove a card from your deck.",
                    result: "The moss goes dark in your palm. You cannot recall what you were weighing up.",
                },
                leave: {
                    label: "Leave",
                    detail: "Nothing happens.",
                    result: "The light behind you slowly fades.",
                },
            },
        },
        driftingTrunk: {
            name: "Drifting Trunk",
            text: "A leather trunk bumps against your leg. The clasps are sound and something rattles in the lining.",
            options: {
                open: {
                    label: "Open it",
                    detail: "Gain one {rarity} card.",
                    result: "The clothes rotted long ago. Under them lies a tool that still works.",
                },
                searchLining: {
                    label: "Search the lining",
                    detail: "Pay {cost} coins to have it unpicked. Gain a relic.",
                    result: "Stitch by stitch it comes apart, and there is something inside.",
                },
                letGo: {
                    label: "Let it go",
                    detail: "Nothing happens.",
                    result: "The trunk turns half a circle and drifts on.",
                },
            },
        },
        silentChapel: {
            name: "Silent Chapel",
            text: "The pews still stand in rows and candles burn under the water without a sound. A bell rope hangs by your hand.",
            options: {
                sit: {
                    label: "Sit in silence",
                    detail: "Recover {hp} health.",
                    result: "You sit until the candles are shorter and your breath has settled.",
                },
                ring: {
                    label: "Ring the bell",
                    detail: "Lose {hp} health. Upgrade {count} random cards.",
                    result: "No sound, only your bones shaking. All the rust falls from your gear.",
                },
            },
        },
        rustedWorkshop: {
            name: "Rusted Workshop",
            text: "There is still fire in the forge. A red-hot bar rests on the anvil as if someone had just stepped away.",
            options: {
                fireUp: {
                    label: "Fire up the forge",
                    detail: "Upgrade a card in your deck.",
                    result: "The last blow lands and the fire goes out with it.",
                },
                salvageParts: {
                    label: "Salvage parts",
                    detail: "Gain {coins} coins.",
                    result: "Gears, valve cores, half a copper pipe. Someone buys all of it.",
                },
            },
        },
        diversGrave: {
            name: "Diver's Grave",
            text: "A cracked helmet rests on a pile of stones between two crossed oars. The lantern is lit, though nobody is here.",
            options: {
                takeGear: {
                    label: "Take the gear",
                    detail: "Gain a relic. Max health −{maxHp}.",
                    result: "What lay under the stones is nearly new. Every breath from here on is a little shorter.",
                },
                mend: {
                    label: "Mend the grave",
                    detail: "Max health +{maxHp}.",
                    result: "You stack the stones again and set the helmet straight. Your chest feels lighter.",
                },
            },
        },
    },
    regions: {
        drownedStreet: {
            name: "Drowned Street",
            text: "Arcades and bridges lie under water, with lamps still lit in the windows. The rope from the boat reaches here first.",
        },
        boilerHall: {
            name: "Boiler Hall",
            text: "The whole city was heated from here. Nobody tends the boilers, yet the fires never went out.",
        },
        bellTower: {
            name: "Bell Tower",
            text: "The stairs lead up, but the water only grows heavier. The largest bell left its beam long ago.",
        },
    },
    enemies: {
        lanternEel: { name: "Lantern Eel" },
        shellwright: { name: "Shellwright" },
        rustBellMonk: { name: "Rust-Bell Monk" },
        siltLeech: { name: "Silt Leech" },
        wireUrchin: { name: "Wire Urchin" },
        pumpTrooper: { name: "Pump Trooper" },
        drownedChorister: { name: "Drowned Chorister" },
        anchorWarden: { name: "Anchor Warden" },
        sluiceCrab: { name: "Sluice Crab" },
        tideDispatcher: { name: "Tide Dispatcher" },
        boilerMother: { name: "Mother of Boilers" },
        sunkenBell: { name: "The Sunken Bell" },
    },
    moves: {
        bite: "Bite",
        dazzle: "Dazzle",
        frenzy: "Frenzy",
        layShell: "Lay Shell",
        hammer: "Hammer",
        guardedStrike: "Guarded Strike",
        tollBell: "Toll",
        staffBlow: "Staff Blow",
        doubleStrike: "Double Strike",
        chant: "Chant",
        latch: "Latch",
        swell: "Swell",
        tear: "Tear",
        tenseWire: "Tense Wire",
        springSpines: "Spring Spines",
        snare: "Snare",
        pressurize: "Pressurize",
        piston: "Piston",
        ventSteam: "Vent Steam",
        bassNote: "Bass Note",
        harmony: "Harmony",
        heldNote: "Held Note",
        anchorSwing: "Anchor Swing",
        dragChain: "Drag Chain",
        digIn: "Dig In",
        anchorSlam: "Anchor Slam",
        dropGate: "Drop Gate",
        pincer: "Pincer",
        openSluice: "Open Sluice",
        sweepClaw: "Sweeping Claw",
        setClock: "Set the Clock",
        floodTide: "Flood Tide",
        ebbTide: "Ebb Tide",
        springTide: "Spring Tide",
        stoke: "Stoke",
        steamJet: "Steam Jet",
        rivetHammer: "Rivet Hammer",
        overheat: "Overheat",
        firstToll: "First Toll",
        resonance: "Resonance",
        fissure: "Fissure",
        hush: "Hush",
        finalToll: "Final Toll",
    },
    encounters: {
        twinEels: { name: "Twin Lamps", hint: "Two lantern eels. Area damage pays off." },
        shellAndEel: {
            name: "Shell and Lamp",
            hint: "A shellwright with an eel. Watch for heavy guard.",
        },
        rustBellMonk: {
            name: "The Rust Bell",
            hint: "The monk's bell raises your pressure for you.",
        },
        eelAndLeech: {
            name: "Lamp over Silt",
            hint: "An eel and a leech. Leak hurts when your pressure climbs.",
        },
        twinUrchins: { name: "Tangled Wire", hint: "Two wire urchins that leave you cracked." },
        leechTrio: { name: "Stirred Silt", hint: "Three leeches. Fragile, but there are many." },
        loneShell: { name: "Lone Shell", hint: "One shellwright. Thick guard, heavy hammer." },
        anchorWarden: {
            name: "Keeper of the Anchor",
            hint: "Once Crack has piled up, the final slam hurts.",
        },
        tideDispatcher: {
            name: "The Tide Timetable",
            hint: "Flood and ebb both arrive on schedule.",
        },
        pumpAndUrchin: {
            name: "Pump and Spine",
            hint: "One raises your pressure, the other opens cracks.",
        },
        choristerAndLeech: {
            name: "Song in the Mud",
            hint: "A chorister and a leech. Rust will slow you down.",
        },
        boilerMother: {
            name: "The Firebox",
            hint: "Every shovel of coal brings you closer to bursting.",
        },
        twinPumps: { name: "Twin Pumps", hint: "Two troopers take turns pressurizing you." },
        choristerDuo: { name: "Duet", hint: "Two choristers bring rust and pressure together." },
        shellAndPump: { name: "Shell and Pump", hint: "Guard on both sides." },
        eelTrio: {
            name: "Three Lamps",
            hint: "Three eels. The longer it takes, the worse it gets.",
        },
        sluiceCrab: { name: "Falling Gate", hint: "Do not force it while the gate is down." },
        sunkenBell: {
            name: "The Sunken Bell",
            hint: "The higher your pressure, the heavier the resonance.",
        },
    },
    statuses: {
        crack: {
            name: "Crack",
            text: "Takes extra damage equal to stacks from each attack. Loses 1 stack per turn.",
        },
        rust: {
            name: "Rust",
            text: "Each attack deals less damage equal to stacks. Loses 1 stack per turn.",
        },
        leak: {
            name: "Leak",
            text: "Each time the diver's pressure rises, loses health equal to stacks, ignoring guard. Loses 1 stack per turn.",
        },
    },
};

// These are event identifiers. The game is also run without a browser for
// replays and balance tests. It must never import the Web Audio implementation.
export const combatCue={
 weapon:2000,       // + pilot
 burst:2010,        // + pilot
 field:2020,        // + weapon index (3–5, 12, 13)
 telegraph:2100,    // + chapter
 strike:2120        // + chapter
} as const

// Character Data & Roster configs

const Characters = {
    Balanced: {
        name: "Balanced",
        speed: 7,
        jumpForce: 15,
        weight: 1.0,  // Affects gravity and knockback taken
        maxJumps: 2,
        attacks: {
            light: { damage: 5, baseKb: 8, kbScaling: 0.8, reach: 45, startup: 6, active: 8, recovery: 15, hitstun: 25 },
            heavy: { damage: 15, baseKb: 20, kbScaling: 1.5, reach: 60, startup: 18, active: 10, recovery: 25, hitstun: 40 }
        }
    },
    Heavy: {
        name: "Heavy",
        speed: 4,
        jumpForce: 13,
        weight: 1.5,
        maxJumps: 2,
        attacks: {
            light: { damage: 8, baseKb: 12, kbScaling: 1.0, reach: 55, startup: 10, active: 10, recovery: 20, hitstun: 30 },
            heavy: { damage: 25, baseKb: 30, kbScaling: 2.0, reach: 75, startup: 30, active: 15, recovery: 40, hitstun: 50 }
        }
    },
    Fast: {
        name: "Speedster",
        speed: 10,
        jumpForce: 16,
        weight: 0.8,
        maxJumps: 3,
        attacks: {
            light: { damage: 3, baseKb: 5, kbScaling: 0.6, reach: 35, startup: 4, active: 6, recovery: 10, hitstun: 20 },
            heavy: { damage: 12, baseKb: 15, kbScaling: 1.2, reach: 50, startup: 14, active: 8, recovery: 18, hitstun: 35 }
        }
    },
    Zoner: {
        name: "Zoner",
        speed: 6,
        jumpForce: 14,
        weight: 0.9,
        maxJumps: 2,
        attacks: {
            light: { damage: 4, baseKb: 6, kbScaling: 0.7, reach: 65, startup: 8, active: 8, recovery: 12, hitstun: 22 },
            heavy: { damage: 16, baseKb: 18, kbScaling: 1.4, reach: 120, startup: 22, active: 12, recovery: 30, hitstun: 45 } // Long reach
        }
    }
};

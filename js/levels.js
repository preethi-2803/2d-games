/**
 * Levels Configuration
 * All 10 handcrafted Steampunk Adventure Platformer levels for G1465 – Luthier Theodolite.
 * World coordinates: viewport 1200x700, scrollable worldWidth 2000-3350.
 */

export const LEVELS = [
  // =========================================================================
  // LEVEL 1 – Workshop Awakening
  // =========================================================================
  {
    id: 1,
    name: 'Level 1 – Workshop Awakening',
    objective: 'Explore the bench, collect the Brass Key, and unlock the Workshop Door.',
    worldWidth: 2000,
    worldHeight: 700,
    timeLimit: 120,
    maxHealth: 3,
    initialFrequency: 440,
    starThresholds: [1100, 1550, 1950],
    scoring: { baseCompletion: 500 },
    spawn: { x: 80, y: 500 },
    exit: { x: 1890, y: 468, width: 62, height: 92 },
    tutorials: [
      { id: 'tut-move', x: 60, y: 400, w: 240, h: 200, text: 'Move: A / D or Arrows' },
      { id: 'tut-jump', x: 520, y: 410, w: 160, h: 170, text: 'Jump: Space (Clear the gap!)' },
      { id: 'tut-interact', x: 1750, y: 400, w: 180, h: 180, text: 'Unlock Door: Press E or Tap' },
    ],
    platforms: [
      { id: 'p1-start', kind: 'bench', x: 0, y: 560, width: 640, height: 140 },
      { id: 'p1-step', kind: 'wood', x: 280, y: 492, width: 130, height: 20, oneWay: true },
      { id: 'p1-mid', kind: 'bench', x: 750, y: 560, width: 520, height: 140 },
      { id: 'p1-loft', kind: 'wood', x: 840, y: 472, width: 180, height: 20, oneWay: true },
      { id: 'p1-secret-shelf', kind: 'wood', x: 1050, y: 390, width: 130, height: 20, oneWay: true },
      { id: 'p1-bridge', kind: 'wood', x: 1370, y: 512, width: 170, height: 22 },
      { id: 'p1-end', kind: 'bench', x: 1640, y: 560, width: 360, height: 140 },
    ],
    checkpoints: [
      { id: 'cp1-1', x: 1180, y: 508, respawnX: 1165, respawnY: 504 },
    ],
    collectibles: [
      { id: 'n1-1', kind: 'note', x: 345, y: 452 },
      { id: 'n1-2', kind: 'note', x: 695, y: 475 },
      { id: 'n1-3', kind: 'note', x: 930, y: 432 },
      { id: 'n1-4', kind: 'note', x: 1455, y: 472 },
      { id: 'n1-5', kind: 'note', x: 1710, y: 516 },
      { id: 'k1-1', kind: 'key', keyId: 'key-1', x: 960, y: 430, label: 'Brass Key' },
      { id: 's1-1', kind: 'secret', x: 1115, y: 348, label: 'Tuning Relic' },
    ],
    doors: [
      { id: 'door-1', x: 1830, y: 444, width: 28, height: 116, requiresKeyId: 'key-1', isExitDoor: true },
    ],
  },

  // =========================================================================
  // LEVEL 2 – Broken Bridges
  // =========================================================================
  {
    id: 2,
    name: 'Level 2 – Broken Bridges',
    objective: 'Cross the broken workshop bridges, grab the Bridge Key, and reach the exit.',
    worldWidth: 2300,
    worldHeight: 700,
    timeLimit: 125,
    maxHealth: 3,
    initialFrequency: 440,
    starThresholds: [1250, 1750, 2150],
    scoring: { baseCompletion: 550 },
    spawn: { x: 70, y: 500 },
    exit: { x: 2190, y: 468, width: 62, height: 92 },
    platforms: [
      { id: 'p2-start', kind: 'bench', x: 0, y: 560, width: 340, height: 140 },
      { id: 'p2-b1', kind: 'broken', x: 445, y: 525, width: 120, height: 22 },
      { id: 'p2-b2', kind: 'broken', x: 675, y: 475, width: 120, height: 22 },
      { id: 'p2-b3', kind: 'broken', x: 895, y: 520, width: 125, height: 22 },
      { id: 'p2-mid', kind: 'bench', x: 1120, y: 560, width: 260, height: 140 },
      { id: 'p2-rafter-a', kind: 'wood', x: 760, y: 375, width: 130, height: 18, oneWay: true },
      { id: 'p2-rafter-b', kind: 'wood', x: 960, y: 315, width: 130, height: 18, oneWay: true },
      { id: 'p2-b4', kind: 'broken', x: 1485, y: 515, width: 115, height: 22 },
      { id: 'p2-b5', kind: 'broken', x: 1705, y: 455, width: 125, height: 22 },
      { id: 'p2-keyledge', kind: 'wood', x: 1510, y: 385, width: 130, height: 18, oneWay: true },
      { id: 'p2-end', kind: 'bench', x: 1930, y: 560, width: 370, height: 140 },
    ],
    checkpoints: [
      { id: 'cp2-1', x: 1230, y: 508, respawnX: 1215, respawnY: 504 },
    ],
    collectibles: [
      { id: 'n2-1', kind: 'note', x: 505, y: 485 },
      { id: 'n2-2', kind: 'note', x: 735, y: 435 },
      { id: 'n2-3', kind: 'note', x: 955, y: 480 },
      { id: 'n2-4', kind: 'note', x: 1540, y: 475 },
      { id: 'n2-5', kind: 'note', x: 1768, y: 415 },
      { id: 'n2-6', kind: 'note', x: 2010, y: 516 },
      { id: 'k2-1', kind: 'key', keyId: 'key-2', x: 1575, y: 342, label: 'Bridge Key' },
      { id: 's2-1', kind: 'secret', x: 1025, y: 274, label: 'Oak Blueprint' },
    ],
    doors: [
      { id: 'door-2', x: 2130, y: 444, width: 28, height: 116, requiresKeyId: 'key-2', isExitDoor: true },
    ],
  },

  // =========================================================================
  // LEVEL 3 – Rotating Gears
  // =========================================================================
  {
    id: 3,
    name: 'Level 3 – Rotating Gears',
    objective: 'Time jumps past rotating gear hazards, recover the Cog Key, and reach the exit.',
    worldWidth: 2450,
    worldHeight: 700,
    timeLimit: 130,
    maxHealth: 3,
    initialFrequency: 440,
    starThresholds: [1300, 1800, 2250],
    scoring: { baseCompletion: 600 },
    spawn: { x: 70, y: 500 },
    exit: { x: 2340, y: 468, width: 62, height: 92 },
    platforms: [
      { id: 'p3-start', kind: 'bench', x: 0, y: 560, width: 420, height: 140 },
      { id: 'p3-g1', kind: 'wood', x: 525, y: 520, width: 210, height: 22 },
      { id: 'p3-g1-hi', kind: 'wood', x: 580, y: 425, width: 110, height: 18, oneWay: true },
      { id: 'p3-mid1', kind: 'bench', x: 840, y: 560, width: 320, height: 140 },
      { id: 'p3-sec-lo', kind: 'wood', x: 930, y: 472, width: 120, height: 18, oneWay: true },
      { id: 'p3-sec-hi', kind: 'wood', x: 940, y: 382, width: 110, height: 18, oneWay: true },
      { id: 'p3-cp', kind: 'bench', x: 1260, y: 560, width: 280, height: 140 },
      { id: 'p3-g2', kind: 'wood', x: 1645, y: 515, width: 240, height: 22 },
      { id: 'p3-key', kind: 'wood', x: 1685, y: 418, width: 150, height: 18, oneWay: true },
      { id: 'p3-end', kind: 'bench', x: 1995, y: 560, width: 455, height: 140 },
    ],
    gears: [
      { id: 'gear-3-1', x: 635, y: 492, radius: 38, rotationSpeed: 1.15, safeWindowAngle: 0, safeWindowWidth: Math.PI * 0.65, phase: 0, hazard: true },
      { id: 'gear-3-2', x: 1445, y: 520, radius: 36, rotationSpeed: -1.1, safeWindowAngle: 0, safeWindowWidth: Math.PI * 0.65, phase: 1.5, hazard: true },
      { id: 'gear-3-3', x: 1765, y: 486, radius: 38, rotationSpeed: 1.25, safeWindowAngle: 0, safeWindowWidth: Math.PI * 0.65, phase: 0.7, hazard: true },
    ],
    checkpoints: [
      { id: 'cp3-1', x: 1320, y: 508, respawnX: 1300, respawnY: 504 },
    ],
    collectibles: [
      { id: 'n3-1', kind: 'note', x: 635, y: 384 },
      { id: 'n3-2', kind: 'note', x: 1000, y: 516 },
      { id: 'n3-3', kind: 'note', x: 1445, y: 446 },
      { id: 'n3-4', kind: 'note', x: 1765, y: 378 },
      { id: 'n3-5', kind: 'note', x: 2090, y: 516 },
      { id: 'k3-1', kind: 'key', keyId: 'key-3', x: 1730, y: 378, label: 'Cog Key' },
      { id: 's3-1', kind: 'secret', x: 995, y: 342, label: 'Escapement Wheel' },
    ],
    doors: [
      { id: 'door-3', x: 2275, y: 444, width: 28, height: 116, requiresKeyId: 'key-3', isExitDoor: true },
    ],
  },

  // =========================================================================
  // LEVEL 4 – Steam Factory
  // =========================================================================
  {
    id: 4,
    name: 'Level 4 – Steam Factory',
    objective: 'Wait out the boiler vents, shut off the Pressure Valve, and grab the Boiler Key.',
    worldWidth: 2550,
    worldHeight: 700,
    timeLimit: 135,
    maxHealth: 3,
    initialFrequency: 440,
    starThresholds: [1350, 1850, 2300],
    scoring: { baseCompletion: 620 },
    spawn: { x: 70, y: 500 },
    exit: { x: 2440, y: 468, width: 62, height: 92 },
    platforms: [
      { id: 'p4-start', kind: 'bench', x: 0, y: 560, width: 920, height: 140 },
      { id: 'p4-catwalk1', kind: 'wood', x: 640, y: 468, width: 150, height: 18, oneWay: true },
      { id: 'p4-catwalk2', kind: 'wood', x: 790, y: 382, width: 140, height: 18, oneWay: true },
      { id: 'p4-mid', kind: 'bench', x: 1030, y: 560, width: 580, height: 140 },
      { id: 'p4-valve-plat', kind: 'wood', x: 1450, y: 466, width: 160, height: 18, oneWay: true },
      { id: 'p4-key-plat', kind: 'wood', x: 1720, y: 515, width: 290, height: 22 },
      { id: 'p4-end', kind: 'bench', x: 2115, y: 560, width: 435, height: 140 },
    ],
    steamTraps: [
      { id: 'st4-1', x: 450, y: 460, width: 46, height: 100, cycleDuration: 3.6, warningDuration: 0.9, activeDuration: 1.2, phase: 0.4 },
      { id: 'st4-2', x: 720, y: 460, width: 46, height: 100, cycleDuration: 3.6, warningDuration: 0.9, activeDuration: 1.2, phase: 2.2 },
      { id: 'st4-3', x: 1280, y: 460, width: 46, height: 100, cycleDuration: 3.8, warningDuration: 0.9, activeDuration: 1.2, phase: 1.1 },
      { id: 'st4-4', x: 1835, y: 415, width: 52, height: 100, cycleDuration: 3.4, warningDuration: 0.85, activeDuration: 1.2, phase: 0, disabledBy: 'valve-4' },
    ],
    interactables: [
      { id: 'valve-4', kind: 'valve', x: 1510, y: 414, width: 42, height: 52, activatesMechanismId: 'valve-4', label: 'Steam Cutoff Valve' },
    ],
    checkpoints: [
      { id: 'cp4-1', x: 1120, y: 508, respawnX: 1105, respawnY: 504 },
    ],
    collectibles: [
      { id: 'n4-1', kind: 'note', x: 473, y: 420 },
      { id: 'n4-2', kind: 'note', x: 743, y: 420 },
      { id: 'n4-3', kind: 'note', x: 1303, y: 420 },
      { id: 'n4-4', kind: 'note', x: 1780, y: 472 },
      { id: 'n4-5', kind: 'note', x: 2210, y: 516 },
      { id: 'k4-1', kind: 'key', keyId: 'key-4', x: 1930, y: 470, label: 'Boiler Key' },
      { id: 's4-1', kind: 'secret', x: 860, y: 340, label: 'Pressure Gage Seal' },
    ],
    doors: [
      { id: 'door-4', x: 2375, y: 444, width: 28, height: 116, requiresKeyId: 'key-4', isExitDoor: true },
    ],
  },

  // =========================================================================
  // LEVEL 5 – Frequency Chamber
  // =========================================================================
  {
    id: 5,
    name: 'Level 5 – Frequency Chamber',
    objective: 'Reach the Tuning Station and match 480 Hz to open the Resonance Door and bridge.',
    worldWidth: 2450,
    worldHeight: 700,
    timeLimit: 145,
    maxHealth: 3,
    initialFrequency: 340,
    starThresholds: [1400, 1950, 2400],
    scoring: { baseCompletion: 650 },
    spawn: { x: 70, y: 500 },
    exit: { x: 2340, y: 468, width: 62, height: 92 },
    tutorials: [
      { id: 'tut-tune', x: 540, y: 400, w: 180, h: 170, text: 'Press E / Tap Station to Tune (480 Hz)' },
    ],
    platforms: [
      { id: 'p5-start', kind: 'bench', x: 0, y: 560, width: 1320, height: 140 },
      { id: 'p5-loft', kind: 'wood', x: 550, y: 476, width: 180, height: 18, oneWay: true },
      { id: 'p5-puzzle-bridge', kind: 'puzzle', x: 1410, y: 530, width: 240, height: 22, appearsWhenActivated: 'node-5-1' },
      { id: 'p5-mid', kind: 'bench', x: 1740, y: 560, width: 710, height: 140 },
      { id: 'p5-sec1', kind: 'wood', x: 1820, y: 470, width: 130, height: 18, oneWay: true },
      { id: 'p5-sec2', kind: 'wood', x: 1960, y: 382, width: 130, height: 18, oneWay: true },
    ],
    tuningStations: [
      {
        id: 'station-5-1',
        x: 615,
        y: 420,
        width: 46,
        height: 56,
        initialFrequency: 340,
        targetFrequency: 480,
        tolerance: 18,
        activationThreshold: 0.80,
        linkedMechanismId: 'node-5-1',
        label: 'Chamber Tuner',
      },
    ],
    soundboards: [
      { id: 'sb-5-1', x: 890, y: 360, width: 64, height: 42, gain: 0.96, outputs: ['node-5-1'] },
    ],
    nodes: [
      {
        id: 'node-5-1',
        x: 1180,
        y: 410,
        radius: 15,
        sourceStationId: 'station-5-1',
        targetFrequency: 480,
        tolerance: 18,
        activationThreshold: 0.80,
      },
    ],
    strings: [
      { id: 'str-5-1', x1: 661, y1: 448, x2: 890, y2: 381, from: 'station-5-1', to: 'sb-5-1', baseAttenuation: 0.98 },
    ],
    checkpoints: [
      { id: 'cp5-1', x: 1260, y: 508, respawnX: 1245, respawnY: 504 },
    ],
    collectibles: [
      { id: 'n5-1', kind: 'note', x: 350, y: 516 },
      { id: 'n5-2', kind: 'note', x: 920, y: 516 },
      { id: 'n5-3', kind: 'note', x: 1530, y: 485 },
      { id: 'n5-4', kind: 'note', x: 2140, y: 516 },
      { id: 's5-1', kind: 'secret', x: 2025, y: 342, label: 'Harmonic Diapason' },
    ],
    doors: [
      { id: 'door-5', x: 1170, y: 444, width: 28, height: 116, requiresMechanismId: 'node-5-1', isExitDoor: false },
    ],
  },

  // =========================================================================
  // LEVEL 6 – Moving Workshop
  // =========================================================================
  {
    id: 6,
    name: 'Level 6 – Moving Workshop',
    objective: 'Ride horizontal and vertical lifts across the workshop to find the Lift Key.',
    worldWidth: 2700,
    worldHeight: 700,
    timeLimit: 150,
    maxHealth: 3,
    initialFrequency: 440,
    starThresholds: [1450, 2000, 2450],
    scoring: { baseCompletion: 700 },
    spawn: { x: 70, y: 500 },
    exit: { x: 2590, y: 468, width: 62, height: 92 },
    platforms: [
      { id: 'p6-start', kind: 'bench', x: 0, y: 560, width: 380, height: 140 },
      {
        id: 'p6-move1',
        kind: 'moving',
        x: 590,
        y: 535,
        width: 140,
        height: 22,
        motion: { axis: 'x', rangeX: 105, speed: 1.15, phase: 0 },
      },
      { id: 'p6-mid', kind: 'bench', x: 910, y: 560, width: 320, height: 140 },
      {
        id: 'p6-lift',
        kind: 'moving',
        x: 1320,
        y: 460,
        width: 120,
        height: 22,
        motion: { axis: 'y', rangeY: 85, speed: 1.05, phase: 0 },
      },
      { id: 'p6-upper', kind: 'wood', x: 1520, y: 365, width: 220, height: 20, oneWay: true },
      { id: 'p6-secret', kind: 'wood', x: 1550, y: 278, width: 120, height: 18, oneWay: true },
      {
        id: 'p6-move2',
        kind: 'moving',
        x: 1960,
        y: 470,
        width: 140,
        height: 22,
        motion: { axis: 'both', rangeX: 90, rangeY: 45, speed: 1.0, phase: 1.0 },
      },
      { id: 'p6-end', kind: 'bench', x: 2270, y: 560, width: 430, height: 140 },
    ],
    gears: [
      { id: 'gear-6-1', x: 1960, y: 360, radius: 36, rotationSpeed: 1.2, safeWindowAngle: 0, safeWindowWidth: Math.PI * 0.65, phase: 0, hazard: true },
    ],
    checkpoints: [
      { id: 'cp6-1', x: 1070, y: 508, respawnX: 1055, respawnY: 504 },
    ],
    collectibles: [
      { id: 'n6-1', kind: 'note', x: 590, y: 475 },
      { id: 'n6-2', kind: 'note', x: 1380, y: 340 },
      { id: 'n6-3', kind: 'note', x: 1620, y: 325 },
      { id: 'n6-4', kind: 'note', x: 1960, y: 410 },
      { id: 'n6-5', kind: 'note', x: 2350, y: 516 },
      { id: 'k6-1', kind: 'key', keyId: 'key-6', x: 1670, y: 322, label: 'Skyway Key' },
      { id: 's6-1', kind: 'secret', x: 1610, y: 236, label: 'Counterweight Gem' },
    ],
    doors: [
      { id: 'door-6', x: 2520, y: 444, width: 28, height: 116, requiresKeyId: 'key-6', isExitDoor: true },
    ],
  },

  // =========================================================================
  // LEVEL 7 – Shutter Escape
  // =========================================================================
  {
    id: 7,
    name: 'Level 7 – Shutter Escape',
    objective: 'Pass timed shutters, find the Brass String Coil, repair the string, and tune 560 Hz.',
    worldWidth: 2750,
    worldHeight: 700,
    timeLimit: 155,
    maxHealth: 3,
    initialFrequency: 310,
    starThresholds: [1500, 2050, 2500],
    scoring: { baseCompletion: 720 },
    spawn: { x: 70, y: 500 },
    exit: { x: 2635, y: 468, width: 62, height: 92 },
    platforms: [
      { id: 'p7-start', kind: 'bench', x: 0, y: 560, width: 1320, height: 140 },
      { id: 'p7-hi1', kind: 'wood', x: 820, y: 468, width: 140, height: 18, oneWay: true },
      { id: 'p7-hi2', kind: 'wood', x: 960, y: 382, width: 150, height: 18, oneWay: true },
      { id: 'p7-bridge', kind: 'puzzle', x: 1410, y: 528, width: 200, height: 22, appearsWhenActivated: 'node-7-1' },
      { id: 'p7-main2', kind: 'bench', x: 1700, y: 560, width: 1050, height: 140 },
      { id: 'p7-tune-plat', kind: 'wood', x: 1860, y: 472, width: 170, height: 18, oneWay: true },
      { id: 'p7-sec', kind: 'wood', x: 2150, y: 388, width: 130, height: 18, oneWay: true },
    ],
    shutters: [
      { id: 'sh-7-1', x: 540, y: 444, width: 26, height: 116, travel: 112, speed: 1.05, openThreshold: 0.45, phase: 0 },
      { id: 'sh-7-2', x: 1120, y: 444, width: 26, height: 116, travel: 112, speed: 1.0, openThreshold: 0.45, phase: 1.2, controlledBy: 'node-7-1' },
      { id: 'sh-7-3', x: 2390, y: 444, width: 26, height: 116, travel: 112, speed: 1.05, openThreshold: 0.45, phase: 0.5, controlledBy: 'node-7-2' },
    ],
    tuningStations: [
      {
        id: 'station-7-1',
        x: 690,
        y: 504,
        width: 46,
        height: 56,
        initialFrequency: 310,
        targetFrequency: 560,
        tolerance: 16,
        activationThreshold: 0.80,
        linkedMechanismId: 'node-7-1',
        label: 'Gate Tuner',
      },
      {
        id: 'station-7-2',
        x: 1920,
        y: 416,
        width: 46,
        height: 56,
        initialFrequency: 420,
        targetFrequency: 640,
        tolerance: 16,
        activationThreshold: 0.80,
        linkedMechanismId: 'node-7-2',
        label: 'Escape Tuner',
      },
    ],
    soundboards: [
      { id: 'sb-7-1', x: 860, y: 350, width: 60, height: 40, gain: 0.96, outputs: ['node-7-1'] },
      { id: 'sb-7-2', x: 2210, y: 320, width: 60, height: 40, gain: 0.96, outputs: ['node-7-2'] },
    ],
    nodes: [
      { id: 'node-7-1', x: 1130, y: 380, radius: 14, sourceStationId: 'station-7-1', targetFrequency: 560, tolerance: 16, activationThreshold: 0.80 },
      { id: 'node-7-2', x: 2403, y: 390, radius: 14, sourceStationId: 'station-7-2', targetFrequency: 640, tolerance: 16, activationThreshold: 0.80 },
    ],
    strings: [
      { id: 'str-7-1', x1: 736, y1: 532, x2: 860, y2: 370, from: 'station-7-1', to: 'sb-7-1', baseAttenuation: 0.98 },
      { id: 'str-7-2', x1: 1966, y1: 444, x2: 2210, y2: 340, from: 'station-7-2', to: 'sb-7-2', baseAttenuation: 0.98, broken: true, requiresPartId: 'part-coil-7' },
    ],
    checkpoints: [
      { id: 'cp7-1', x: 1750, y: 508, respawnX: 1735, respawnY: 504 },
    ],
    collectibles: [
      { id: 'n7-1', kind: 'note', x: 430, y: 516 },
      { id: 'n7-2', kind: 'note', x: 890, y: 428 },
      { id: 'n7-3', kind: 'note', x: 1510, y: 484 },
      { id: 'n7-4', kind: 'note', x: 2005, y: 516 },
      { id: 'n7-5', kind: 'note', x: 2510, y: 516 },
      { id: 'p7-coil', kind: 'part', partId: 'part-coil-7', x: 1035, y: 342, label: 'Brass String Coil' },
      { id: 's7-1', kind: 'secret', x: 2215, y: 346, label: 'Shutter Blueprint' },
    ],
    doors: [
      { id: 'door-7', x: 2545, y: 444, width: 28, height: 116, requiresMechanismId: 'node-7-2', isExitDoor: true },
    ],
  },

  // =========================================================================
  // LEVEL 8 – The Dark Workshop
  // =========================================================================
  {
    id: 8,
    name: 'Level 8 – The Dark Workshop',
    objective: 'Explore upper and lower lantern-lit passages, find the Shadow Key, and unlock the vault.',
    worldWidth: 2900,
    worldHeight: 700,
    timeLimit: 165,
    maxHealth: 3,
    isDark: true,
    initialFrequency: 610,
    starThresholds: [1600, 2150, 2650],
    scoring: { baseCompletion: 780 },
    spawn: { x: 70, y: 500 },
    exit: { x: 2790, y: 468, width: 62, height: 92 },
    lamps: [
      { x: 160, y: 420, radius: 220 },
      { x: 640, y: 330, radius: 210 },
      { x: 1090, y: 270, radius: 210 },
      { x: 1470, y: 420, radius: 220 },
      { x: 1940, y: 350, radius: 210 },
      { x: 2380, y: 400, radius: 210 },
      { x: 2760, y: 440, radius: 230 },
    ],
    platforms: [
      { id: 'p8-start', kind: 'bench', x: 0, y: 560, width: 960, height: 140 },
      { id: 'p8-up1', kind: 'wood', x: 430, y: 472, width: 150, height: 18, oneWay: true },
      { id: 'p8-up2', kind: 'wood', x: 620, y: 382, width: 180, height: 18, oneWay: true },
      { id: 'p8-up3', kind: 'wood', x: 870, y: 312, width: 260, height: 18, oneWay: true },
      { id: 'p8-mid', kind: 'bench', x: 1060, y: 560, width: 540, height: 140 },
      { id: 'p8-mid-hi', kind: 'wood', x: 1220, y: 462, width: 160, height: 18, oneWay: true },
      { id: 'p8-puzzle', kind: 'puzzle', x: 1700, y: 492, width: 220, height: 22, appearsWhenActivated: 'node-8-1' },
      { id: 'p8-low', kind: 'broken', x: 1710, y: 575, width: 210, height: 22 },
      { id: 'p8-east', kind: 'bench', x: 2020, y: 560, width: 880, height: 140 },
      { id: 'p8-loft', kind: 'wood', x: 2250, y: 468, width: 170, height: 18, oneWay: true },
      { id: 'p8-secret-loft', kind: 'wood', x: 2450, y: 380, width: 150, height: 18, oneWay: true },
    ],
    steamTraps: [
      { id: 'st8-1', x: 560, y: 460, width: 44, height: 100, cycleDuration: 3.6, warningDuration: 0.9, activeDuration: 1.1, phase: 0.3 },
      { id: 'st8-2', x: 1790, y: 475, width: 44, height: 100, cycleDuration: 3.4, warningDuration: 0.85, activeDuration: 1.1, phase: 1.6 },
    ],
    gears: [
      { id: 'gear-8-1', x: 1300, y: 524, radius: 36, rotationSpeed: 1.2, safeWindowAngle: 0, safeWindowWidth: Math.PI * 0.65, phase: 0, hazard: true },
    ],
    tuningStations: [
      {
        id: 'station-8-1',
        x: 1275,
        y: 406,
        width: 46,
        height: 56,
        initialFrequency: 610,
        targetFrequency: 390,
        tolerance: 16,
        activationThreshold: 0.80,
        linkedMechanismId: 'node-8-1',
        label: 'Lantern Bridge Tuner',
      },
    ],
    soundboards: [
      { id: 'sb-8-1', x: 1480, y: 340, width: 60, height: 40, gain: 0.96, outputs: ['node-8-1'] },
    ],
    nodes: [
      { id: 'node-8-1', x: 1760, y: 400, radius: 14, sourceStationId: 'station-8-1', targetFrequency: 390, tolerance: 16, activationThreshold: 0.80 },
    ],
    strings: [
      { id: 'str-8-1', x1: 1321, y1: 434, x2: 1480, y2: 360, from: 'station-8-1', to: 'sb-8-1', baseAttenuation: 0.98 },
    ],
    checkpoints: [
      { id: 'cp8-1', x: 1470, y: 508, respawnX: 1455, respawnY: 504 },
    ],
    collectibles: [
      { id: 'n8-1', kind: 'note', x: 505, y: 432 },
      { id: 'n8-2', kind: 'note', x: 710, y: 342 },
      { id: 'n8-3', kind: 'note', x: 1810, y: 448 },
      { id: 'n8-4', kind: 'note', x: 2335, y: 428 },
      { id: 'k8-1', kind: 'key', keyId: 'key-8', x: 1050, y: 270, label: 'Vault Key' },
      { id: 's8-1', kind: 'secret', x: 840, y: 516, label: 'Shadow Lens' },
      { id: 's8-2', kind: 'secret', x: 2525, y: 338, label: 'Night Chime' },
    ],
    doors: [
      { id: 'door-8', x: 2690, y: 444, width: 28, height: 116, requiresKeyId: 'key-8', isExitDoor: true },
    ],
  },

  // =========================================================================
  // LEVEL 9 – Acoustic Core
  // =========================================================================
  {
    id: 9,
    name: 'Level 9 – Acoustic Core',
    objective: 'Repair the Core String and tune both Stations (360 Hz & 620 Hz) to unlock the Core.',
    worldWidth: 3050,
    worldHeight: 700,
    timeLimit: 175,
    maxHealth: 3,
    initialFrequency: 480,
    starThresholds: [1750, 2350, 2900],
    scoring: { baseCompletion: 850 },
    spawn: { x: 70, y: 500 },
    exit: { x: 2940, y: 468, width: 62, height: 92 },
    platforms: [
      { id: 'p9-start', kind: 'bench', x: 0, y: 560, width: 440, height: 140 },
      {
        id: 'p9-move1',
        kind: 'moving',
        x: 615,
        y: 525,
        width: 140,
        height: 22,
        motion: { axis: 'x', rangeX: 85, speed: 1.15, phase: 0 },
      },
      { id: 'p9-mid', kind: 'bench', x: 890, y: 560, width: 640, height: 140 },
      { id: 'p9-coil-plat', kind: 'wood', x: 1010, y: 468, width: 140, height: 18, oneWay: true },
      { id: 'p9-puzzle', kind: 'puzzle', x: 1620, y: 528, width: 210, height: 22, appearsWhenActivated: 'node-9-1' },
      { id: 'p9-east', kind: 'bench', x: 1920, y: 560, width: 1130, height: 140 },
      { id: 'p9-st2-plat', kind: 'wood', x: 2280, y: 470, width: 170, height: 18, oneWay: true },
      { id: 'p9-sec', kind: 'wood', x: 2480, y: 382, width: 130, height: 18, oneWay: true },
    ],
    shutters: [
      { id: 'sh-9-1', x: 1420, y: 444, width: 26, height: 116, travel: 112, speed: 1.0, openThreshold: 0.45, phase: 0.3, controlledBy: 'node-9-1' },
    ],
    gears: [
      { id: 'gear-9-1', x: 2140, y: 522, radius: 36, rotationSpeed: 1.25, safeWindowAngle: 0, safeWindowWidth: Math.PI * 0.65, phase: 0, hazard: true, disabledBy: 'node-9-2' },
    ],
    steamTraps: [
      { id: 'st9-1', x: 2600, y: 460, width: 44, height: 100, cycleDuration: 3.4, warningDuration: 0.85, activeDuration: 1.1, phase: 0.5, disabledBy: 'node-9-2' },
    ],
    tuningStations: [
      {
        id: 'station-9-1',
        x: 1210,
        y: 504,
        width: 46,
        height: 56,
        initialFrequency: 480,
        targetFrequency: 360,
        tolerance: 14,
        activationThreshold: 0.82,
        linkedMechanismId: 'node-9-1',
        label: 'Core Station A',
      },
      {
        id: 'station-9-2',
        x: 2340,
        y: 414,
        width: 46,
        height: 56,
        initialFrequency: 480,
        targetFrequency: 620,
        tolerance: 14,
        activationThreshold: 0.82,
        linkedMechanismId: 'node-9-2',
        label: 'Core Station B',
      },
    ],
    soundboards: [
      { id: 'sb-9-1', x: 1300, y: 350, width: 60, height: 40, gain: 0.96, outputs: ['node-9-1'] },
      { id: 'sb-9-decoy', x: 1080, y: 300, width: 56, height: 34, gain: 0, enabled: false, outputs: [] },
      { id: 'sb-9-2', x: 2540, y: 310, width: 60, height: 40, gain: 0.96, outputs: ['node-9-2'] },
    ],
    nodes: [
      { id: 'node-9-1', x: 1450, y: 380, radius: 14, sourceStationId: 'station-9-1', targetFrequency: 360, tolerance: 14, activationThreshold: 0.82 },
      { id: 'node-9-2', x: 2740, y: 390, radius: 14, sourceStationId: 'station-9-2', targetFrequency: 620, tolerance: 14, activationThreshold: 0.82 },
    ],
    strings: [
      { id: 'str-9-1', x1: 1256, y1: 532, x2: 1300, y2: 370, from: 'station-9-1', to: 'sb-9-1', baseAttenuation: 0.98, broken: true, requiresPartId: 'part-coil-9' },
      { id: 'str-9-decoy', x1: 1136, y1: 317, x2: 1300, y2: 370, from: 'sb-decoy', to: 'sb-9-1', baseAttenuation: 1 },
      { id: 'str-9-2', x1: 2386, y1: 442, x2: 2540, y2: 330, from: 'station-9-2', to: 'sb-9-2', baseAttenuation: 0.98 },
    ],
    checkpoints: [
      { id: 'cp9-1', x: 1960, y: 508, respawnX: 1945, respawnY: 504 },
    ],
    collectibles: [
      { id: 'n9-1', kind: 'note', x: 615, y: 465 },
      { id: 'n9-2', kind: 'note', x: 1080, y: 428 },
      { id: 'n9-3', kind: 'note', x: 1725, y: 484 },
      { id: 'n9-4', kind: 'note', x: 2140, y: 442 },
      { id: 'n9-5', kind: 'note', x: 2740, y: 516 },
      { id: 'p9-coil', kind: 'part', partId: 'part-coil-9', x: 1080, y: 428, label: 'Harmonic Coil' },
      { id: 's9-1', kind: 'secret', x: 2545, y: 342, label: 'Core Tuning Crystal' },
    ],
    doors: [
      { id: 'door-9-a', x: 1480, y: 444, width: 26, height: 116, requiresMechanismId: 'node-9-1', isExitDoor: false },
      { id: 'door-9-b', x: 2850, y: 444, width: 28, height: 116, requiresMechanismId: 'node-9-2', isExitDoor: true },
    ],
  },

  // =========================================================================
  // LEVEL 10 – The Final Machine
  // =========================================================================
  {
    id: 10,
    name: 'Level 10 – The Final Machine',
    objective: 'Recover the Gold Coil & Core Key, repair the main line, and tune 440 Hz & 690 Hz!',
    worldWidth: 3350,
    worldHeight: 700,
    timeLimit: 190,
    maxHealth: 3,
    initialFrequency: 310,
    starThresholds: [1950, 2600, 3150],
    scoring: { baseCompletion: 950 },
    spawn: { x: 70, y: 500 },
    exit: { x: 3220, y: 468, width: 72, height: 92 },
    platforms: [
      { id: 'p10-start', kind: 'bench', x: 0, y: 560, width: 440, height: 140 },
      { id: 'p10-b1', kind: 'broken', x: 545, y: 515, width: 120, height: 22 },
      { id: 'p10-b2', kind: 'broken', x: 765, y: 470, width: 130, height: 22 },
      { id: 'p10-cp1', kind: 'bench', x: 1000, y: 560, width: 540, height: 140 },
      { id: 'p10-key-plat', kind: 'wood', x: 1120, y: 468, width: 150, height: 18, oneWay: true },
      { id: 'p10-puzzle', kind: 'puzzle', x: 1630, y: 525, width: 220, height: 22, appearsWhenActivated: 'node-10-1' },
      {
        id: 'p10-move',
        kind: 'moving',
        x: 2040,
        y: 495,
        width: 140,
        height: 22,
        motion: { axis: 'both', rangeX: 85, rangeY: 45, speed: 1.15, phase: 0 },
      },
      { id: 'p10-east', kind: 'bench', x: 2300, y: 560, width: 1050, height: 140 },
      { id: 'p10-coil-plat', kind: 'wood', x: 2420, y: 468, width: 150, height: 18, oneWay: true },
      { id: 'p10-sec', kind: 'wood', x: 2500, y: 380, width: 120, height: 18, oneWay: true },
    ],
    shutters: [
      { id: 'sh-10-1', x: 1420, y: 444, width: 26, height: 116, travel: 112, speed: 1.05, openThreshold: 0.45, phase: 0.2, controlledBy: 'node-10-1' },
      { id: 'sh-10-2', x: 2950, y: 444, width: 26, height: 116, travel: 112, speed: 1.05, openThreshold: 0.45, phase: 1.1, controlledBy: 'node-10-2' },
    ],
    gears: [
      { id: 'gear-10-1', x: 605, y: 440, radius: 34, rotationSpeed: 1.2, safeWindowAngle: 0, safeWindowWidth: Math.PI * 0.65, phase: 0, hazard: true },
      { id: 'gear-10-2', x: 2040, y: 380, radius: 36, rotationSpeed: -1.25, safeWindowAngle: 0, safeWindowWidth: Math.PI * 0.65, phase: 0.8, hazard: true },
    ],
    steamTraps: [
      { id: 'st10-1', x: 1060, y: 460, width: 44, height: 100, cycleDuration: 3.5, warningDuration: 0.85, activeDuration: 1.15, phase: 0.4 },
      { id: 'st10-2', x: 2600, y: 460, width: 44, height: 100, cycleDuration: 3.3, warningDuration: 0.85, activeDuration: 1.15, phase: 1.6, disabledBy: 'node-10-2' },
    ],
    tuningStations: [
      {
        id: 'station-10-1',
        x: 1260,
        y: 504,
        width: 46,
        height: 56,
        initialFrequency: 310,
        targetFrequency: 440,
        tolerance: 14,
        activationThreshold: 0.82,
        linkedMechanismId: 'node-10-1',
        label: 'Relay Station A',
      },
      {
        id: 'station-10-2',
        x: 2760,
        y: 504,
        width: 46,
        height: 56,
        initialFrequency: 520,
        targetFrequency: 690,
        tolerance: 13,
        activationThreshold: 0.82,
        linkedMechanismId: 'node-10-2',
        label: 'Grand Machine Core',
      },
    ],
    soundboards: [
      { id: 'sb-10-1', x: 1350, y: 350, width: 60, height: 40, gain: 0.97, outputs: ['node-10-1'] },
      { id: 'sb-10-2', x: 2880, y: 330, width: 64, height: 42, gain: 0.97, outputs: ['node-10-2'] },
      { id: 'sb-10-decoy', x: 2680, y: 290, width: 54, height: 34, gain: 0, enabled: false, outputs: [] },
    ],
    nodes: [
      { id: 'node-10-1', x: 1465, y: 380, radius: 14, sourceStationId: 'station-10-1', targetFrequency: 440, tolerance: 14, activationThreshold: 0.82 },
      { id: 'node-10-2', x: 3060, y: 390, radius: 16, sourceStationId: 'station-10-2', targetFrequency: 690, tolerance: 13, activationThreshold: 0.82 },
    ],
    strings: [
      { id: 'str-10-1', x1: 1306, y1: 532, x2: 1350, y2: 370, from: 'station-10-1', to: 'sb-10-1', baseAttenuation: 0.99 },
      { id: 'str-10-2', x1: 2806, y1: 532, x2: 2880, y2: 351, from: 'station-10-2', to: 'sb-10-2', baseAttenuation: 0.99, broken: true, requiresPartId: 'part-coil-10' },
      { id: 'str-10-decoy', x1: 2734, y1: 307, x2: 2880, y2: 351, from: 'sb-10-decoy', to: 'sb-10-2', baseAttenuation: 1 },
    ],
    checkpoints: [
      { id: 'cp10-1', x: 1025, y: 508, respawnX: 1010, respawnY: 504 },
      { id: 'cp10-2', x: 2345, y: 508, respawnX: 2330, respawnY: 504 },
    ],
    collectibles: [
      { id: 'n10-1', kind: 'note', x: 605, y: 475 },
      { id: 'n10-2', kind: 'note', x: 830, y: 430 },
      { id: 'n10-3', kind: 'note', x: 1740, y: 482 },
      { id: 'n10-4', kind: 'note', x: 2040, y: 435 },
      { id: 'n10-5', kind: 'note', x: 2620, y: 516 },
      { id: 'n10-6', kind: 'note', x: 3010, y: 516 },
      { id: 'k10-1', kind: 'key', keyId: 'key-10', x: 1195, y: 425, label: 'Core Master Key' },
      { id: 'p10-coil', kind: 'part', partId: 'part-coil-10', x: 2495, y: 425, label: 'Gold String Coil' },
      { id: 's10-1', kind: 'secret', x: 2560, y: 340, label: 'Luthier Grand Crest' },
    ],
    doors: [
      { id: 'door-10-a', x: 1475, y: 444, width: 26, height: 116, requiresMechanismId: 'node-10-1', isExitDoor: false },
      { id: 'door-10-b', x: 3110, y: 444, width: 30, height: 116, requiresKeyId: 'key-10', requiresMechanismId: 'node-10-2', isExitDoor: true },
    ],
  },
];

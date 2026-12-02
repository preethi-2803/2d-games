/**
 * Levels Configuration
 * Data-driven level definitions for G1465 – Luthier Theodolite.
 * World dimensions: 1200 x 700.
 */

export const LEVELS = [
  {
    id: 1,
    name: 'Bench 01 – Calibration Gap',
    worldWidth: 1200,
    worldHeight: 700,
    initialFrequency: 320,
    timeLimit: 75,
    maxShots: 6,
    starThresholds: [800, 1450, 1900],
    pressure: {
      fireSpike: 24,
      ventRate: 14,
      activeVentRate: 30,
      redlineThreshold: 85,
      overloadDuration: 2.8,
    },
    tension: {
      highPressureThreshold: 55,
      riseRate: 18,
      decayRate: 16,
      blockThreshold: 70,
      snapRecoveryTime: 3.0,
    },
    benches: [
      { id: 'left-bench', x: 40, y: 470, width: 380, height: 190 },
      { id: 'right-bench', x: 780, y: 470, width: 380, height: 190 },
    ],
    chasm: {
      xStart: 420,
      xEnd: 780,
      yTop: 470,
    },
    theodolite: {
      x: 340,
      y: 446,
      baseAngle: 0,
      minAngle: -Math.PI * 0.42, // ~ -75 deg (upward)
      maxAngle: Math.PI * 0.22,  // ~ +40 deg (downward)
    },
    soundboards: [
      {
        id: 'sb-1',
        x: 790,
        y: 425,
        width: 64,
        height: 45,
        gain: 0.96,
        outputs: ['node-1'],
      },
    ],
    nodes: [
      {
        id: 'node-1',
        x: 910,
        y: 390,
        radius: 18,
        targetFrequency: 440,
        tolerance: 20,
        activationThreshold: 0.85,
      },
    ],
    strings: [
      {
        id: 'string-1',
        x1: 590,
        y1: 250,
        x2: 790,
        y2: 448,
        from: 'emitter',
        to: 'sb-1',
        baseAttenuation: 1,
      },
    ],
  },
  {
    id: 2,
    name: 'Bench 02 – Narrow Aperture',
    worldWidth: 1200,
    worldHeight: 700,
    initialFrequency: 320,
    timeLimit: 60,
    maxShots: 4,
    starThresholds: [1100, 1750, 2150],
    pressure: {
      fireSpike: 28,
      ventRate: 12,
      activeVentRate: 28,
      redlineThreshold: 85,
      overloadDuration: 2.5,
    },
    tension: {
      highPressureThreshold: 48,
      riseRate: 24,
      decayRate: 14,
      blockThreshold: 70,
      snapRecoveryTime: 3.0,
    },
    benches: [
      { id: 'left-bench', x: 40, y: 470, width: 340, height: 190 },
      { id: 'right-bench', x: 820, y: 430, width: 340, height: 230 },
    ],
    chasm: {
      xStart: 380,
      xEnd: 820,
      yTop: 430,
    },
    theodolite: {
      x: 320,
      y: 446,
      baseAngle: -0.1,
      minAngle: -Math.PI * 0.34,
      maxAngle: Math.PI * 0.14,
    },
    soundboards: [
      {
        id: 'sb-2',
        x: 560,
        y: 280,
        width: 64,
        height: 36,
        gain: 0.96,
        outputs: [], // Transmits onward via string-2 to sb-1
      },
      {
        id: 'sb-1',
        x: 828,
        y: 385,
        width: 58,
        height: 45,
        gain: 0.96,
        outputs: ['node-1'],
      },
      {
        id: 'sb-decoy',
        x: 860,
        y: 170,
        width: 54,
        height: 34,
        gain: 0,
        enabled: false,
        outputs: [],
      },
    ],
    nodes: [
      {
        id: 'node-1',
        x: 960,
        y: 310,
        radius: 14,
        targetFrequency: 520,
        tolerance: 15,
        activationThreshold: 0.85,
        motion: {
          axis: 'y',
          rangeY: 22,
          speed: 1.2,
          phase: 0,
        },
      },
    ],
    shutters: [
      {
        id: 'shutter-1',
        x: 685,
        y: 315,
        width: 24,
        height: 90,
        travel: 115,
        speed: 1.05,
        openThreshold: 0.45,
        phase: 0,
      },
    ],
    strings: [
      {
        id: 'string-1',
        x1: 380,
        y1: 456,
        x2: 560,
        y2: 298,
        from: 'emitter',
        to: 'sb-2',
        baseAttenuation: 0.98,
      },
      {
        id: 'string-2',
        x1: 624,
        y1: 298,
        x2: 828,
        y2: 408,
        from: 'sb-2',
        to: 'sb-1',
        baseAttenuation: 0.98,
      },
      {
        id: 'string-3',
        x1: 770,
        y1: 185,
        x2: 770,
        y2: 430,
        from: 'sb-decoy',
        to: 'sb-1',
        baseAttenuation: 1,
      },
    ],
  },
];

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
        x1: 600,
        y1: 240,
        x2: 600,
        y2: 470,
      },
    ],
  },
  {
    id: 2,
    name: 'Bench 02 – Narrow Aperture',
    worldWidth: 1200,
    worldHeight: 700,
    initialFrequency: 320,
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
    nodes: [
      {
        id: 'node-1',
        x: 960,
        y: 310,
        radius: 14,
        targetFrequency: 520,
        tolerance: 15,
        activationThreshold: 0.85,
      },
    ],
    strings: [
      {
        id: 'string-1',
        x1: 770,
        y1: 180,
        x2: 770,
        y2: 430,
      },
    ],
  },
];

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
];

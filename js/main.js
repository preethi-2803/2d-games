/**
 * Entry point for G1465 – Luthier Theodolite.
 * Initializes the canvas, input handler, and game engine, then starts the loop.
 */

import { InputHandler } from './input.js';
import { GameEngine } from './engine.js';

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    console.error('Game canvas element not found.');
    return;
  }

  const input = new InputHandler(canvas);
  const engine = new GameEngine(canvas, input);
  engine.start();
});

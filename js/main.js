/**
 * Entry point for G1465 – Luthier Theodolite.
 * Initializes the canvas and bootstraps the game engine once the DOM is ready.
 */

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    console.error('Game canvas element not found.');
    return;
  }

  // Engine initialization will be wired here in Phase 3.
  console.log('Luthier Theodolite initialized.');
});

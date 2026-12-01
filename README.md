# G1465 – Luthier Theodolite

A 2D side-view **Resource Management / Puzzle** browser game set in a steampunk acoustic engineering workshop.

## Game Concept
Operate precision theodolite instruments across acoustic workshop benches, aim transit scopes accurately, and construct straight laser viaducts across chasms—all while managing a central pressure gauge to avoid critical redline overload and navigating dissonant string tension hazards.

## Technology
- **HTML5** (`index.html`, `<canvas>`)
- **CSS3** (`css/style.css`)
- **Vanilla JavaScript (ES Modules)** — zero frameworks or external dependencies

## Project Structure

```text
2d-games/
├── index.html              # Canvas container and ES module entry point
├── css/
│   └── style.css           # Minimal reset and steampunk workshop page styling
├── js/
│   ├── main.js             # Application bootstrap
│   ├── engine.js           # Game loop, state machine, level loader
│   ├── input.js            # Keyboard & mouse input normalization
│   ├── levels.js           # Data-driven level configurations
│   ├── systems/
│   │   ├── theodolite.js   # Scope aiming and movement
│   │   ├── viaduct.js      # Laser raycasting and node alignment
│   │   ├── pressure.js     # Central pressure gauge and redline logic
│   │   └── tension.js      # Dissonant string tension hazards
│   └── render/
│       ├── renderer.js     # Main Canvas rendering coordinator
│       ├── workshop.js     # Side-view benches, chasms, instruments, beams
│       └── hud.js          # Pressure gauge, tension meters, and prompts
└── README.md
```

## Running Locally
Because the project uses ES Modules (`type="module"`), serve the folder via a local static HTTP server (for example, `python -m http.server` or VS Code Live Server) rather than opening `index.html` directly via `file://`.

# G1311: Harvest Sound Tunnels

A single-screen 2D puzzle game about carrying a fragile signal through resonant chambers. Harvest fleeting echoes, charge paired sound tunnels, and guide the signal to the receiver before it fades.

## Run

Open `index.html` in a modern desktop browser. The game uses only HTML, CSS, Canvas, and the Web Audio API; no build step or external assets are required.

## Controls

- **WASD / Arrow keys** — move the carrier.
- **E / Space** — harvest a nearby echo or emit a buffered charge at a nearby tunnel inlet.
- **Mouse click** — click an echo or tunnel node to steer the carrier toward it; clicking a tunnel node emits a matching buffered charge when the carrier arrives. Click elsewhere in the chamber to steer to that point.
- **R** — restart the current room.
- **Enter / click** — start or continue past an overlay.

## Frequency rules

The three resonance bands are **low**, **mid**, and **high**. Distortion fields drain signal stability when the carrier's band is not shielded by an appropriate harvested tunnel. Matching a tunnel effect shifts the carrier to that frequency and protects it while traversing the tunnel. Reach the receiver and hold inside its dock ring to deliver the signal with stability above zero.

## 30-phase checklist

### Stage 1 — Foundation & Scene Setup
- [x] 01. Repository scaffold and README
- [x] 02. Single-screen canvas and scaling
- [x] 03. Clamped delta-time game loop
- [x] 04. Top-level state machine
- [x] 05. Hybrid keyboard and mouse input

### Stage 2 — Fragile Signal & Frequency System
- [x] 06. Carrier movement and physics
- [x] 07. Signal stability and frequency
- [x] 08. Frequency distortion zones
- [x] 09. Distortion matching and drain
- [x] 10. Emitter and receiver
- [x] 11. Delivery lock-in

### Stage 3 — Harvest-Driven Sound Tunnels
- [x] 12. Timed environmental effects
- [x] 13. Harvest collision and charge buffer
- [x] 14. Paired sound tunnel anchors
- [x] 15. Tunnel activation and lifespan
- [x] 16. Tunnel traversal and shielding
- [x] 17. Expiry warnings and respawn feedback

### Stage 4 — Level Construction
- [x] 18. Declarative level schema
- [x] 19. Level 1 starter layout
- [x] 20. Guided visual cues
- [x] 21. Level 2 multi-band layout
- [x] 22. Moving blockers
- [x] 23. Blocker collision and penalty

### Stage 5 — HUD, Audio & Overlays
- [x] 24. Compact HUD
- [x] 25. Restart button and reset
- [x] 26. Win, clear, and lose overlays
- [x] 27. Web Audio frequency cues

### Stage 6 — Polish, QA & Release
- [x] 28. Sprite polish and wave particles
- [x] 29. Balance and edge-case playtest
- [ ] 30. Cleanup and release

## QA notes

Verified in-browser from the standalone `index.html`: Level 1 delivery using keyboard controls, echo harvesting and tunnel traversal using mouse targeting, Level 2 loading, and keyboard restart. The browser reported no JavaScript runtime errors during these checks.

# G1311: Harvest Sound Tunnels

A single-screen 2D puzzle game about carrying a fragile signal through resonant chambers. Harvest fleeting echoes, charge paired sound tunnels, and guide the signal to the receiver before it fades.

## Run

Open `index.html` in a modern desktop browser. The game uses only HTML, CSS, Canvas, and the Web Audio API; no build step or external assets are required.

## Controls

- **WASD / Arrow keys** — move the carrier.
- **E / Space** — harvest a nearby echo or emit a buffered charge at a nearby tunnel inlet.
- **Mouse click** — click an echo to harvest it, or click near the carrier to pulse toward the nearest echo/tunnel.
- **R** — restart the current room.
- **Enter / click** — start or continue past an overlay.

## Frequency rules

The three resonance bands are **low**, **mid**, and **high**. Distortion fields drain signal stability when the carrier's band is not shielded by an appropriate harvested tunnel. Matching a tunnel effect shifts the carrier to that frequency and protects it while traversing the tunnel. Reach the receiver and hold inside its dock ring to deliver the signal with stability above zero.

## 30-phase checklist

### Stage 1 — Foundation & Scene Setup
- [ ] 01. Repository scaffold and README
- [ ] 02. Single-screen canvas and scaling
- [ ] 03. Clamped delta-time game loop
- [ ] 04. Top-level state machine
- [ ] 05. Hybrid keyboard and mouse input

### Stage 2 — Fragile Signal & Frequency System
- [ ] 06. Carrier movement and physics
- [ ] 07. Signal stability and frequency
- [ ] 08. Frequency distortion zones
- [ ] 09. Distortion matching and drain
- [ ] 10. Emitter and receiver
- [ ] 11. Delivery lock-in

### Stage 3 — Harvest-Driven Sound Tunnels
- [ ] 12. Timed environmental effects
- [ ] 13. Harvest collision and charge buffer
- [ ] 14. Paired sound tunnel anchors
- [ ] 15. Tunnel activation and lifespan
- [ ] 16. Tunnel traversal and shielding
- [ ] 17. Expiry warnings and respawn feedback

### Stage 4 — Level Construction
- [ ] 18. Declarative level schema
- [ ] 19. Level 1 starter layout
- [ ] 20. Guided visual cues
- [ ] 21. Level 2 multi-band layout
- [ ] 22. Moving blockers
- [ ] 23. Blocker collision and penalty

### Stage 5 — HUD, Audio & Overlays
- [ ] 24. Compact HUD
- [ ] 25. Restart button and reset
- [ ] 26. Win, clear, and lose overlays
- [ ] 27. Web Audio frequency cues

### Stage 6 — Polish, QA & Release
- [ ] 28. Sprite polish and wave particles
- [ ] 29. Balance and edge-case playtest
- [ ] 30. Cleanup and release

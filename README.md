# PROJECT NCR

**Tagline:** *Explore. Drive. Work. Earn. Build Your Empire.*

**PROJECT NCR** is a browser-based, open-world 3D urban game built with Next.js, TypeScript, Tailwind CSS, Zustand, Three.js, React Three Fiber, `@react-three/rapier` physics, and optional Firebase Spark-plan cloud sync — set across Noida & the National Capital Region (India).

---

## Playable Features (Current Build v0.1.0)

- **Branded Loading Screen & Live 3D Main Menu** orbiting the Noida Sector 18 skyline
- **Chunk-Streamed 3D World (`250m × 250m` chunks)** with Rapier static colliders, procedural PBR textures, instanced trees & night-glow streetlamps
- **Core Noida Landmarks**: Sector 18 Plaza, Atta Market, DLF Mall of India, The Great India Place, elevated Blue Line Metro station & viaduct, Botanical Garden, Noida Film City, NCR Fuel & EV Station, Sector 27 Medical Center, Sector 20 Traffic Post, Noida Expressway & DND approach
- **Third-Person Player Controller**: 3 original playable characters (Arjun Verma, Meera Nair, Kabir Singh), walk/run/sprint/jump/crouch, animated limbs, stamina & health, orbit/follow camera (mouse drag / pointer lock / touch swipe)
- **3 Drivable Original Vehicles**: NCR SwiftLine (hatchback), Noida Vectra S (sedan), Expressway Titan X (SUV) — Rapier physics, enter/exit (`E`), acceleration/braking/reverse/steering, fuel & refuel station (`F`), headlights (`L`), horn (`H`), camera views (`C`), reset (`R`), paint customization
- **Living City**: Ambient lane-following traffic, sidewalk-walking pedestrians, day/night cycle, sunrise/sunset, clear/cloudy/monsoon rain with wet-road reflections
- **10 Original Missions & Economy**: Story, driving, courier delivery, taxi, food delivery, Expressway sprint, hidden NCR tokens, ₹ wallet, XP/level, shop/inventory, property deeds, vehicle garage
- **Interactive GPS Map & Minimap**: Live rotating minimap + full Noida map showing real WGS84 coordinates (`© OpenStreetMap contributors`) for 30+ Noida sectors
- **Desktop & Android Controls**: Remappable keyboard bindings + responsive mobile virtual joystick, camera swipe pad, driving pedals, and PWA manifest/service worker
- **Local-First Saving + Optional Firebase**: Instant IndexedDB/LocalStorage saves + optional Firebase Auth (Email/Password, Google, password reset), Cloud Firestore sync, strict `firestore.rules`, and Next.js `/api/economy` validation route

---

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in Chrome, Edge, or Firefox (or your Android browser on the same LAN).

### Production Checks

```bash
npm run typecheck
npm run lint
npm run build
npm run start
```

---

## Controls

| Action | Desktop (PC) | Android / Touch |
|---|---|---|
| Move / Drive | `W` `A` `S` `D` | Left virtual joystick |
| Camera | Mouse drag | Right swipe pad |
| Jump | `Space` | Jump button |
| Sprint | `Shift` | Sprint button |
| Crouch | `Ctrl` | — |
| Enter / Exit Vehicle | `E` | Car button |
| Interact / Refuel | `F` | — |
| Horn | `H` | Speaker button |
| Headlights | `L` | Sun button |
| Cycle Camera | `C` | — |
| Reset Vehicle | `R` | — |
| Noida Map | `M` | Minimap / Map icon |
| Pause | `Esc` | Pause icon |

---

## Optional Firebase Setup

The game runs 100% offline with local IndexedDB saves out of the box. To enable free Spark-plan cloud login and saving, see [FIREBASE_SETUP.md](./FIREBASE_SETUP.md).

## Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — Engine, physics, chunking, and security architecture
- [DEVELOPMENT_ROADMAP.md](./DEVELOPMENT_ROADMAP.md) — Status matrix (Implemented / Partial / Planned)
- [ASSET_CREDITS.md](./ASSET_CREDITS.md) — Licenses & OpenStreetMap attribution
- [FIREBASE_SETUP.md](./FIREBASE_SETUP.md) — Spark-plan Firebase setup & rules deployment

# PROJECT NCR — Development Roadmap & Status

This document transparently distinguishes between **Implemented**, **Partially Implemented**, and **Planned** features.

## Implemented (v0.2.0)
- Next.js 16 App Router + TypeScript (strict) + Tailwind CSS v4 + Zustand foundation
- Three.js + React Three Fiber + Drei + `@react-three/rapier` physics scene
- Branded `PROJECT NCR` loading screen & live 3D orbiting main menu
- Character roster (3 original characters) & selection screen
- `250m × 250m` deterministic chunk streamer around player with instanced trees & night-glow lamps
- Playable core Noida hub (`1.5km × 1.5km`): Sector 18 Plaza, Atta Market, DLF Mall of India, GIP, Blue Line Metro viaduct & station, Botanical Garden, Film City, Fuel Station, Medical Center, Traffic Post, Expressway, DND approach
- **Living Noida Props**: Animated 3-coach **Blue Line Metro train** pausing at Sector 18 station, working **traffic signals** with AI cars stopping on red, zebra crossings, yellow-black speed breakers, overhead green Expressway directional gantry, and Sector 18 Auto Stand shelter
- Third-person character controller with WASD/mouse/mobile joystick, collision, sprint, stamina, jump, crouch, camera modes
- **6 Original Drivable Vehicles**: **NCR SwiftLine** (hatchback), **Noida Vectra S** (sedan), **Expressway Titan X** (SUV), **NCR Green Auto** (3-wheel auto-rickshaw), **MetroPulse 250** (motorcycle), **Noida Rapid Bus** (low-floor city bus) — with distinct 3D geometry, Rapier physics, gear indicator (`N`/`1`-`5`), fuel, headlights, horn shockwave (pedestrians react!), reset, paint customization & garage purchase
- Ambient traffic (stopping at red signals!) & sidewalk pedestrians with configurable density
- Day/night cycle, sunrise/sunset, clear/cloudy/monsoon rain + wet road reflections
- Procedural Web Audio engine (engine hum, horn, footsteps, rain, UI chimes)
- 10 reusable original missions with contextual 3D pickup props (waiting taxi commuters, glowing delivery crates) + hidden NCR tokens + economy + shop/inventory + property deeds
- Live rotating Canvas minimap + interactive full Noida GPS map with 30 real-coordinate sectors
- Android touch controls + upgraded PWA `manifest.json` (`fullscreen` + `landscape`) & service worker `v2`
- Local IndexedDB/LocalStorage save & load + automatic **Cloud Firestore checkpoint sync** when signed in (`Local`/`Cloud` status badge on HUD)
- Firebase client integration (`projectncr-21d4a`), Analytics (`isSupported()` guarded), AuthModal, strict `firestore.rules`, `.env.example`, and `/api/economy` validation route
- Offline Python OpenStreetMap processor (`scripts/process_osm_noida.py`) + `/api/world/chunk` automatic loader for processed `public/world/chunks/chunk_<cx>_<cz>.json`
- Deployment readiness: `vercel.json` (Mumbai `bom1`), `.github/workflows/ci.yml`, and [DEPLOYMENT.md](./DEPLOYMENT.md)

## Partially Implemented
- **Full Noida City Coverage**: Sector 18–Mall–Botanical–Expressway core is fully playable; outer sectors (50–150, 62, 63, etc.) appear with real coordinates on the map and await full OSM building footprint downloads via `scripts/process_osm_noida.py`.
- **Server-Side Economy Persistence**: `/api/economy` validates authoritative rewards/prices; wiring it to Firebase Admin SDK transactions requires a server-side service account JSON.

## Planned
- Full imported OpenStreetMap building footprints & road splines rendered in-world for all Noida sectors
- Dynamic vehicle-to-vehicle collision damage sparks & skid marks
- Blender-authored GLB hero landmarks & rigged character models
- Multiplayer / shared world events backed by free-tier services
- WebGPU progressive enhancement renderer when supported by browser

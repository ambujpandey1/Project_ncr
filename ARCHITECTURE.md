# PROJECT NCR — System Architecture

## High-Level Layers

1. **Presentation Layer (`src/components/ui/`, `src/app/`)**
   - Next.js App Router (`layout.tsx`, `page.tsx`, `globals.css`)
   - Cinematic Main Menu, Loading Screen, HUD, Minimap, Full Map Modal, Pause Menu, Settings Panel, Mobile Controls, Auth Modal
   - All game UI and code identify the application as **PROJECT NCR**

2. **Simulation Runtime Bridge (`src/game/runtime.ts`, `src/game/store.ts`)**
   - High-frequency simulation values (player position, velocity, vehicle transforms, camera yaw/pitch, mobile touch axes, pressed keys, FPS) live inside a mutable singleton (`runtime`) outside React/Zustand so the 60fps loop causes **zero unnecessary React re-renders**.
   - UI-relevant snapshots (`money`, `xp`, `level`, `mission`, `hud` at ~10Hz) live in Zustand (`useGameStore`).

3. **3D Engine & Physics Layer (`src/components/game3d/`)**
   - Three.js + React Three Fiber + Drei + `@react-three/rapier`
   - WebGL 2 reliable baseline with adaptive DPR and hardware-aware default graphics preset (`Low` / `Medium` / `High` / `Ultra`)
   - `NoidaWorld.tsx`: streams `250m × 250m` deterministic chunks around the player and renders iconic Noida landmarks & elevated Metro viaduct
   - `PlayerController.tsx`: dynamic Rapier capsule body with locked rotations, limb animation, stamina/sprint/jump/crouch, chase/wide/hood camera
   - `VehicleSystem.tsx`: 3 original vehicles with Rapier dynamic bodies, suspension body roll/pitch, rotating wheels, fuel/lights/horn/reset, and station refueling
   - `TrafficSystem.tsx` & `PedestrianSystem.tsx`: lightweight kinematic lane-following & sidewalk-walking AI without expensive per-NPC rigid bodies

4. **World & Geospatial Pipeline (`src/game/world/`, `scripts/process_osm_noida.py`)**
   - Anchored at real Noida Sector 18 coordinates (`28.5708° N, 77.3260° E`)
   - `geo.ts`: local tangent plane projection (`WGS84 lat/lon ↔ local 3D meters`)
   - `noidaData.ts`: real Noida landmark coordinates + compressed core playable corridor so iconic locations are immediately drivable
   - `process_osm_noida.py`: offline Python converter to turn free Overpass/OpenStreetMap JSON exports into `PROJECT NCR` chunk files

5. **Backend & Persistence (`src/app/api/`, `src/lib/firebase/`, `src/game/storage.ts`)**
   - Offline-first persistence via IndexedDB + LocalStorage
   - Optional Firebase Spark-plan Auth + Firestore sync + optional App Check
   - Strict `firestore.rules` preventing clients from mutating `money`, `level`, `experience`, `vehicles`, `missions`, or `inventory`
   - Server-side Route Handlers: `/api/health`, `/api/economy`, `/api/world/chunk`

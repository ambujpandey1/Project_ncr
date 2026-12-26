# PROJECT NCR — Personal AI Avatar Pipeline (`MY REAL AVATAR`)

## Overview
**MY REAL AVATAR — CREATE YOURSELF** is built with a clean, honest, replaceable architecture:
- **In-browser immediately (zero paid APIs):**
  - 5-angle photo upload slots (`front_face`, `left_face`, `right_face`, `front_body`, `side_body`).
  - Real on-device image quality & brightness validation + HTML5 Canvas skin/hair tone sampling.
  - Explicit privacy consent gate required before any photo leaves the browser.
  - Full Character Studio customization (hairstyle, hair color, skin tone, shirt/jacket, pants, shoes, cap, sunglasses, backpack, wristwatch) with **multiple saved outfits** and a live rotating 3D preview.
  - Direct **`.glb` custom character import** stored locally in **IndexedDB** (no paid Firebase Storage required!).

## Connecting an External GPU Image-to-3D Service (Optional)
Full photorealistic image-to-3D head/body reconstruction (e.g., **Hunyuan3D**, **Meshroom**, **Blender**, **Mixamo** auto-rig) cannot run directly inside standard browsers.

To connect your own replaceable GPU service:
1. Run a worker exposing `POST /generate` accepting `{ consentGranted, photoSlots, provider }` and returning `{ glbUrl }`.
2. Set in `.env.local` (server-side only — never prefix with `NEXT_PUBLIC_`):
   ```env
   AVATAR_GENERATION_API_URL=https://your-gpu-worker.example.com/generate
   ```
3. `src/app/api/avatar/generate/route.ts` forwards consented requests cleanly without changing any frontend code.

## Storage Policy (Spark Free Plan Safe)
- Firebase Storage requires Blaze pay-as-you-go billing on newly created projects, so **PROJECT NCR** does **not** require Firebase Storage.
- Avatar **metadata & outfits** fit cleanly inside Firestore (`users/{uid}/avatarProfile` & `users/{uid}/outfits`) and LocalStorage.
- Large **`.glb` binaries** stay inside browser **IndexedDB** (`project-ncr-assets`) or any external free-tier host URL you supply.

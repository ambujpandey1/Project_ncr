/**
 * Reusable GLTF/GLB asset loader registry for PROJECT NCR.
 * Drop Blender-authored .glb files into public/models/ (e.g. dlf_mall.glb, swiftline.glb)
 * and load them through this helper with automatic caching and graceful fallback.
 */
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

const loader = new GLTFLoader();
const gltfCache = new Map<string, Promise<GLTF | null>>();

export function loadOptionalGlb(url: string): Promise<GLTF | null> {
  const existing = gltfCache.get(url);
  if (existing) return existing;

  const promise = new Promise<GLTF | null>((resolve) => {
    loader.load(
      url,
      (gltf) => {
        gltf.scene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        resolve(gltf);
      },
      undefined,
      () => resolve(null) // Graceful fallback to procedural geometry when GLB isn't bundled yet
    );
  });

  gltfCache.set(url, promise);
  return promise;
}

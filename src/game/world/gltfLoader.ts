/**
 * Reusable GLTF/GLB asset loader registry for PROJECT NCR with optional
 * Draco & KTX2 compression hooks plus memory-safe disposal & caching.
 * Drop Blender-authored .glb files into public/models/ or pass an ObjectURL.
 */
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";

let loaderInstance: GLTFLoader | null = null;
const gltfCache = new Map<string, Promise<GLTF | null>>();

function getLoader(): GLTFLoader {
  if (loaderInstance) return loaderInstance;
  const loader = new GLTFLoader();

  // Optional Draco mesh compression decoder (only fetched if a compressed GLB specifies it)
  if (typeof window !== "undefined") {
    const draco = new DRACOLoader();
    draco.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
    loader.setDRACOLoader(draco);
  }

  loaderInstance = loader;
  return loader;
}

export function loadOptionalGlb(url: string): Promise<GLTF | null> {
  if (url.startsWith("blob:")) {
    return new Promise<GLTF | null>((resolve) => {
      getLoader().load(
        url,
        (gltf) => {
          prepareGlbScene(gltf.scene);
          resolve(gltf);
        },
        undefined,
        () => resolve(null)
      );
    });
  }

  const existing = gltfCache.get(url);
  if (existing) return existing;

  const promise = new Promise<GLTF | null>((resolve) => {
    getLoader().load(
      url,
      (gltf) => {
        prepareGlbScene(gltf.scene);
        resolve(gltf);
      },
      undefined,
      () => resolve(null)
    );
  });

  gltfCache.set(url, promise);
  return promise;
}

function prepareGlbScene(scene: THREE.Object3D) {
  scene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

export function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = mesh.material;
    if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
    else if (mat) mat.dispose();
  });
}

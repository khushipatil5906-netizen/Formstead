import * as THREE from "three";

export type LayerKey = "room" | "table" | "paper" | "site" | "gf" | "uf" | "roof";

export interface ClipPlanes {
  site: THREE.Plane;
  gf: THREE.Plane;
  uf: THREE.Plane;
  roof: THREE.Plane;
}

export function createClipPlanes(): ClipPlanes {
  // dot((0, -1, 0), p) + maxY >= 0  <=>  y <= maxY (reveals bottom-to-top, zero scaling!)
  return {
    site: new THREE.Plane(new THREE.Vector3(0, -1, 0), -1),
    gf: new THREE.Plane(new THREE.Vector3(0, -1, 0), -1),
    uf: new THREE.Plane(new THREE.Vector3(0, -1, 0), -1),
    roof: new THREE.Plane(new THREE.Vector3(0, -1, 0), -1),
  };
}

export function classifyMeshLayer(name: string): LayerKey {
  if (name.startsWith("Room_")) return "room";
  if (name.startsWith("Table_") || name.startsWith("DeskProp_")) return "table";
  if (name.startsWith("Paper_") || name.startsWith("Plot_Paper")) return "paper";
  if (name.startsWith("Roof_") || name.startsWith("UF_Ceiling")) return "roof";
  if (name.startsWith("UF_") || name.startsWith("Terrace") || name.startsWith("GF_Ceiling")) return "uf";
  if (
    name.startsWith("GF_") ||
    name.startsWith("MainDoor_") ||
    name.startsWith("Puja_Mandir_") ||
    name.startsWith("Stair_")
  ) {
    return "gf";
  }
  return "site";
}

const NO_SHADOW_SLOTS = new Set([
  "Mat_Tbl_LampShade",
  "Mat_Tbl_LampBulb",
  "Mat_Tbl_Trace",
  "Mat_Tbl_Paper",
  "Mat_Tbl_Tape",
  "Mat_Pool_Water",
  "Mat_Win_Glass",
  "Mat_Terrace_Glass",
  "Mat_Door_Terrace",
]);

const TRANSPARENT_SLOTS = new Map<string, number>([
  ["Mat_Tbl_Trace", 0.80],
  ["Mat_Tbl_Tape", 0.88],
  ["Mat_Tbl_Acrylic", 0.62],
  ["Mat_Pool_Water", 0.34],
  ["Mat_Win_Glass", 0.28],
  ["Mat_Terrace_Glass", 0.30],
  ["Mat_Door_Terrace", 0.34],
]);

export interface PreparedSceneLayers {
  buckets: Record<LayerKey, THREE.Mesh[]>;
  clonedMaterials: THREE.Material[];
  materialSlotNames: string[];
}

export function prepareSceneMaterials(scene: THREE.Object3D, planes: ClipPlanes): PreparedSceneLayers {
  const buckets: Record<LayerKey, THREE.Mesh[]> = {
    room: [],
    table: [],
    paper: [],
    site: [],
    gf: [],
    uf: [],
    roof: [],
  };
  const cache = new Map<string, THREE.Material>();
  const slotNames = new Set<string>();

  scene.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    const layer = classifyMeshLayer(mesh.name);
    buckets[layer].push(mesh);

    const src = mesh.material as THREE.MeshStandardMaterial | undefined;
    const slot = src?.name || "Unnamed";
    slotNames.add(slot);

    if (src) {
      const key = `${layer}:${slot}`;
      let mat = cache.get(key);
      if (!mat) {
        const c = src.clone();
        c.name = slot;
        if (layer === "paper") {
          c.transparent = true;
          c.opacity = 1;
        } else if (layer === "site" || layer === "gf" || layer === "uf" || layer === "roof") {
          c.clippingPlanes = [planes[layer]];
          c.clipShadows = true;
        }
        const alpha = TRANSPARENT_SLOTS.get(slot);
        if (alpha !== undefined) {
          c.transparent = true;
          c.opacity = alpha;
          if (alpha < 0.5) c.depthWrite = false;
        }
        cache.set(key, c);
        mat = c;
      }
      mesh.material = mat;
    }

    mesh.castShadow = layer !== "paper" && !NO_SHADOW_SLOTS.has(slot);
    mesh.receiveShadow = slot !== "Mat_Tbl_LampBulb";
  });

  return {
    buckets,
    clonedMaterials: [...cache.values()],
    materialSlotNames: [...slotNames].sort(),
  };
}

export function disposeSceneResources(root: THREE.Object3D, extraMaterials: THREE.Material[]) {
  const disposedGeo = new Set<THREE.BufferGeometry>();
  const disposedMat = new Set<THREE.Material>();
  const disposedTex = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.geometry && !disposedGeo.has(mesh.geometry)) {
      disposedGeo.add(mesh.geometry);
      mesh.geometry.dispose();
    }
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (!m || disposedMat.has(m)) continue;
      disposedMat.add(m);
      for (const val of Object.values(m)) {
        if (val instanceof THREE.Texture && !disposedTex.has(val)) {
          disposedTex.add(val);
          val.dispose();
        }
      }
      m.dispose();
    }
  });

  for (const m of extraMaterials) {
    if (!disposedMat.has(m)) {
      disposedMat.add(m);
      m.dispose();
    }
  }
}

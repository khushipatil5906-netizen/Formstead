import type { FurnitureAnchor } from "./types";

/**
 * Loader & registry for named empty furniture anchors exported by
 * scripts/villa/villa_furniture_anchors.py -> /assets/villa/furniture_anchors.json.
 * Zero furniture geometry is rendered in this foundation phase; ready for Phase 3 GLB mounting.
 */
export async function loadFurnitureAnchors(signal: AbortSignal): Promise<FurnitureAnchor[]> {
  const res = await fetch("/assets/villa/furniture_anchors.json", { signal });
  if (!res.ok) {
    throw new Error(`Failed to load furniture_anchors.json (${res.status})`);
  }
  return (await res.json()) as FurnitureAnchor[];
}

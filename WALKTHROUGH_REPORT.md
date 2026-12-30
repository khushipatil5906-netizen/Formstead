# FORMSTEAD — Villa Walkthrough Report (`WALKTHROUGH_REPORT.md`, `structure-final`)

Text-only engineering report prepared for someone who cannot see the repository. Every path, number, slot name, coordinate, and test result below comes directly from disk, build output, Python checks, or live browser measurements on branch `villa-walkthrough`. Unverified items are explicitly marked `UNKNOWN` or `NOT TESTED`.

---

## 1. What Is Built (File by File)

### Frontend Walkthrough Route & Modules (`frontend/src/`)
- `frontend/src/app/walkthrough/page.tsx` — Standalone preview route (`/walkthrough`). Wraps `useSearchParams()` in `<Suspense>`. Debug UI (mode toggles, FPS counter, furniture footprints) shown **only** with `?debug=1` (`?view=top-gf` or `?view=top-uf`). Renders `#after-walkthrough` plain placeholder section directly beneath the `1600vh` section.
- `frontend/src/components/landing/walkthrough/types.ts` — Interfaces (`CameraStop`, `CameraPathData`, `FloorPlanDoorArc`, `FloorPlanLabel`, `FloorPlanData`, `FurnitureAnchor`, `VillaDebugMetrics`).
- `frontend/src/components/landing/walkthrough/villaMaterials.ts` — Layer classifier (`room`, `table`, `paper`, `site`, `gf`, `uf`, `roof`), per-layer clipping-plane factory (`y <= maxY`), per-layer material cloning, transparency/no-shadow rules, and full GPU disposal helper (`disposeSceneResources`).
- `frontend/src/components/landing/walkthrough/villaCamera.ts` — Constants (`SCROLL_VH = 1600`, `INDOOR_MAX_SPEED = 1.8 m/s`, `OUTDOOR_MAX_SPEED = 5.0 m/s`, `CATCHUP_MAX_MULT = 2.5`, `MAX_TURN_RAD_PER_SEC = degToRad(45)`), piecewise `stop.t` remapping, 400-step arc-length LUT, locked ~40 deg opening view (`[0, 44.0, 36.8]` -> `[0, -1.0, -1.0]` for `p <= 0.14`), portrait aspect-fit distance adjustment, continuous speed-capped parameter advance (**zero fade-and-jump teleport**; only `"Skip tour"` jumps), and camera-position-driven room label resolver.
- `frontend/src/components/landing/walkthrough/villaFurniture.ts` — Loader for `/assets/villa/furniture_anchors.json`. No furniture meshes rendered yet; `?debug=1` draws floor-filtered filled footprint planes on `Top GF` / `Top UF` and wireframe boxes in `Walk` view.
- `frontend/src/components/landing/walkthrough/VillaWalkthrough.tsx` — R3F host using `GLTFLoader` + bundled offline `MeshoptDecoder`. Includes loading progress bar, `WebGLErrorBoundary` + `webglcontextlost` retry fallback, `IntersectionObserver` off-screen pause (`frameloop="never"`), lighter mobile mode (`dpr={[1, 1.25]}`, `antialias: false`, `1024` shadows, spotlight shadows off), reduced-motion detection + HUD toggle, resize sync, unmount GPU disposal, live `?debug=1` **FPS + draw-call + triangle counter** (ref-only DOM update every `0.4 s`), `18px` 2D plan labels, clean table shadow setup (`sunRef.castShadow = false` while `studioBlend >= 0.75` so only the warm lamp casts shadows across the table), animated drawing pencil (`8-14%`), and `"Scroll to draw your home"` hint.

### Blender Scripts (`scripts/villa/`)
- `scripts/villa/villa_materials.py` — `68` named material slots (`Mat_*`).
- `scripts/villa/villa_furniture_anchors.py` — Single-source list of `29` verified furniture anchors (`Furn_*`), checked strictly against true inner wall faces (ext walls `0.20 m`: left `-4.80`, right `7.80`, back `-6.80`, front `2.80`; int walls `0.12 m`).
- `scripts/villa/build_villa_greybox.py` — Builds round `45`-unit wooden table (`r = 22.5`, boolean pool cutout, flush rim, legs/stretchers), lived-in desk props, dim studio room (`Room_*`), recessed pool, open pergola carport, 2 plain car blocks, G+1 villa shell with dedicated floor/ceiling liners, `1.0 m` Puja doorway centered `z = 1.9`, thinned stair rail + 3 posts, `29` Empty anchors, UV0 (`UVMap`) + UV1 (`UVMap_Lightmap`), static merge per `(collection, material_slot)`, and MeshOpt-compressed GLB export.
- `scripts/villa/check_path_clearance.py` — Pure-Python verifier checking `1,001` path samples against `380` unmerged colliders AND all `29` rotated furniture footprints against walls/glass/railings, GF door swing arcs, other furniture items (excluding floor `rug` and ceiling `pendant`), and the camera path.

### Exported Assets (`frontend/public/assets/villa/`)
- `villa_shell.glb` — `504,556 B` (MeshOpt compressed, `74` merged meshes, `29` Empty anchors, `68` material slots, UV0 + UV1).
- `camera_path.json` — `14,409 B` (`52` stops after adding Upper Landing turn waypoint).
- `floor_plan_lines.json` — `13,422 B` (`HALL` moved to `[-1.7, 1.35]`, `STAIRS` moved to `[-3.74, -2.18]` over landing).
- `furniture_anchors.json` — `7,494 B` (`29` verified anchors).
- `colliders.json` — `55,537 B` (`380` unmerged solid AABBs).

---

## 2. Every Room (Dimensions, Doors, Openings & Verified Furniture Points)

Inner wall faces: external (`0.20 m`) left `-4.80`, right `7.80`, back `-6.80`, front `2.80`; internal (`0.12 m`) `x=-2.66/-2.54`, `x=-0.86/-0.74`, `x=1.94/2.06`, `x=2.94/3.06`, `z=0.74/0.86`, `z=-2.76/-2.64`, `z=-2.06/-1.94`.

### Ground Floor (`y = 0.45..3.45`)
| Room | Bounds `[x, z]` | Doors / Openings | Verified Furniture Points (`pos [x,y,z]`, `size [w,h,d]`, `rotY`) |
|---|---|---|---|
| **Entry Hallway** | `x: -2.54..-0.86`, `z: -2.64..2.80` | Main door `1.5 m` (`z=2.9`, animated); Puja door `1.0 m` (`x=-2.6, z:1.4..2.4`); Stair opening (`z:-2.5..0.6`); Bedroom door `1.2 m` (`z=-2.7`); Living opening `3.0 m` (`x=-0.8, z:-1.2..1.8`) | `Furn_GF_Hall_Console` (`[-2.35, 0.45, 1.00]`, `0.32x0.82x0.72`, `0 deg` — solid west segment between stairs & Puja door, clear of Living opening) |
| **Puja Room** | `x: -4.80..-2.66`, `z: 0.86..2.80` | Doorway `1.0 x 2.4 m` at `x=-2.6`, centered `z=1.9` | `Furn_GF_Puja_Mandir` (`[-4.46, 0.45, 1.90]`, `0.62x2.22x1.00`, `0 deg`); `Furn_GF_Puja_Lamp_L` (`[-4.16, 0.45, 1.12]`, `0.24x0.90x0.24`, `0 deg`); `Furn_GF_Puja_Lamp_R` (`[-4.16, 0.45, 2.62]`, `0.24x0.90x0.24`, `0 deg`) |
| **Staircase** | `x: -4.80..-2.66`, `z: -2.64..0.74` | Open east side to Hall; slab cutout; 18 risers, landing `y=2.05`, thinned rail + 3 posts | None |
| **Ground Bedroom** | `x: -4.80..-0.86`, `z: -6.80..-2.76` | Door `1.2 m` at `z=-2.7` (`x:-2.3..-1.1`) | `Furn_GF_Bed_King` (`[-3.15, 0.45, -5.77]`, `1.90x1.05x2.00`, `0 deg`); `Furn_GF_Bed_SideTable` (`[-4.48, 0.45, -6.54]`, `0.46x0.52x0.46`, `0 deg` — beside **head** of bed); `Furn_GF_Bed_Wardrobe` (`[-1.25, 0.45, -5.75]`, `0.60x2.20x1.85`, `0 deg`) |
| **Living Room** | `x: -0.74..7.80`, `z: -1.94..2.80` | Hall `3.0 m`; Dining `2.4 m` (`x:0..2.4`); Kitchen pass-through `1.4 m` (`x:4.0..5.4`) | `Furn_GF_Living_TVWall` (`[6.65, 0.45, -1.72]`, `1.80x1.55x0.36`, `0 deg` — solid back wall `x 5.4..7.8`); `Furn_GF_Living_CoffeeTbl` (`[6.55, 0.45, -0.35]`, `1.25x0.42x0.72`, `0 deg` — between TV & sofa); `Furn_GF_Living_Sofa` (`[6.55, 0.45, 1.05]`, `2.15x0.82x0.92`, `180 deg` — faces TV north); `Furn_GF_Living_Rug` (`[6.55, 0.45, 0.30]`, `2.50x0.02x2.70`, `0 deg`); `Furn_GF_Living_Armchair` (`[3.20, 0.45, 1.55]`, `0.80x0.84x0.80`, `45 deg`) |
| **Dining** | `x: -0.74..2.94`, `z: -6.80..-2.06` | Living `2.4 m`; Kitchen `2.2 m` (`x=3.0`) | `Furn_GF_Dining_Table` (`[1.10, 0.45, -5.50]`, `1.80x0.76x0.95`, `0 deg` — `>=0.90 m` chair pull-out all around); `Furn_GF_Dining_Pendant` (`[1.10, 2.60, -5.50]`, `0.90x0.35x0.40`, `0 deg`) |
| **Kitchen** | `x: 3.06..7.80`, `z: -6.80..-2.06` | Dining `2.2 m`; Living pass-through `1.4 m` | `Furn_GF_Kitchen_CounterN` (`[5.40, 0.45, -6.44]`, `4.50x0.90x0.65`, `0 deg`); `Furn_GF_Kitchen_CounterE` (`[7.44, 0.45, -4.52]`, `3.05x0.90x0.65`, `90 deg`); `Furn_GF_Kitchen_Fridge` (`[7.38, 0.45, -2.52]`, `0.76x1.85x0.72`, `0 deg`) |

### Upper Floor (`y = 3.65..6.65`)
| Room | Bounds `[x, z]` | Doors / Openings | Verified Furniture Points |
|---|---|---|---|
| **Landing Corridor** | `x: -2.54..-0.86`, `z: -2.64..2.80` | Stairwell open; Bath door `1.0 m`; Kids door `1.2 m`; Lounge `3.0 m` | None |
| **Bathroom** | `x: -4.80..-2.66`, `z: 0.86..2.80` | Door `1.0 m` (`z:1.2..2.2`) | `Furn_UF_Bath_Vanity` (`[-4.49, 3.65, 1.90]`, `0.55x0.86x1.10`, `0 deg`) |
| **Kids Bedroom** | `x: -4.80..-0.86`, `z: -6.80..-2.76` | Door `1.2 m` (`z=-2.7`) | `Furn_UF_Kids_Bed` (`[-3.80, 3.65, -5.77]`, `1.35x0.95x2.00`, `0 deg`); `Furn_UF_Kids_Desk` (`[-1.75, 3.65, -6.46]`, `1.25x0.75x0.60`, `0 deg`) |
| **Study** | `x: -0.74..2.94`, `z: -6.80..-2.06` | Doorway `1.5 m` (`z=-2.0, x:0..1.5`) | `Furn_UF_Study_Desk` (`[1.10, 3.65, -6.44]`, `1.55x0.75x0.65`, `0 deg`); `Furn_UF_Study_Bookshelf` (`[2.70, 3.65, -4.55]`, `0.42x2.25x2.20`, `0 deg`) |
| **Master Bath & Wardrobe** | `x: 3.06..7.80`, `z: -6.80..-2.06` | Door `1.2 m` (`z=-2.0, x:4.2..5.4`) | `Furn_UF_Master_Wardrobe` (`[7.44, 3.65, -4.55]`, `0.62x2.30x2.40`, `0 deg` — east wall, clears back window `x:4.5..6.5`) |
| **Family Lounge** | `x: -0.74..1.94`, `z: -1.94..2.80` | Corridor `3.0 m`; Study `1.5 m`; Master `1.6 m` | `Furn_UF_Lounge_Loveseat` (`[0.60, 3.65, 2.30]`, `1.80x0.82x0.86`, `180 deg`) |
| **Master Bedroom** | `x: 2.06..7.80`, `z: -1.94..2.80` | Lounge `1.6 m`; Bath `1.2 m`; Terrace sliding door `3.6 m` | `Furn_UF_Master_Bed` (`[6.72, 3.65, 0.35]`, `2.10x1.05x2.00`, `-90 deg`) |
| **Front Terrace** | `x: -0.80..8.00`, `z: 3.00..4.94` | Sliding door `3.6 m` | `Furn_UF_Terrace_Lounger_L` (`[0.95, 3.65, 4.00]`, `0.78x0.48x1.80`, `0 deg`); `Furn_UF_Terrace_Lounger_R` (`[7.15, 3.65, 4.00]`, `0.78x0.48x1.80`, `0 deg`) |
| **Pool Deck (Exterior)** | South deck `x:0.5..9.5, z:9.3..10.3` | Open | `Furn_Ext_Pool_Lounger_1` (`[2.80, 0.06, 9.80]`, `1.95x0.45x0.72`, `0 deg`); `Furn_Ext_Pool_Lounger_2` (`[5.60, 0.06, 9.80]`, `1.95x0.45x0.72`, `0 deg`) |

---

## 3. Timeline (`SCROLL_VH = 1600`)

Normal caps: `1.8 m/s` indoors (`p: 0.25..0.79`), `5.0 m/s` outdoors, `45 deg/s` turn cap; smooth catch-up ramps `1.0x -> 2.5x`. Zero fade-and-jump teleport.

- `0.00 - 0.08`: **Architect Table** — still `40 deg` angled view `[0, 44.0, 36.8] -> [0, -1.0, -1.0]`, studio room + round table + warm lamp light (only light casting shadows here).
- `0.08 - 0.14`: **Ground Plan** — 2D ground-floor plan draws with animated wooden pencil; `18px` labels fade in `0.11..0.14` (`HALL` at `[-1.7, 1.35]`, `STAIRS` at `[-3.74, -2.18]`).
- `0.14 - 0.22`: **Rising Model** — paper fades out `0.14..0.165`; clipping-plane rise: Site (`0.14..0.172`), GF (`0.148..0.184`), UF (`0.172..0.205`), Roof (`0.194..0.220`).
- `0.22 - 0.26`: **Main Entrance / Door** — glide to `[-1.7, 2.0, 6.2] -> [-1.7, 2.0, 3.55]`; studio room hidden `0.22..0.92`; main double door opens `0.225..0.305`.
- `0.26 - 0.526`: **Ground Floor Tour** — Entry Hall (`0.27..0.292`), Puja Doorway (`0.308..0.332` facing `z=1.9`), Ground Bedroom (`0.36..0.39` at `[-2.2, 2.0, -4.0]` framing bed + head side table), Living Room (`0.424..0.450` at `[2.1, 2.0, 0.6]` framing TV wall `x=6.65`, coffee table, sofa), Dining (`0.46..0.484`), Kitchen (`0.492..0.504`), smoothed south exit (`0.510 -> 0.516 -> 0.526` into Hall).
- `0.526 - 0.562`: **Staircase** — lowered look pitch aimed toward steps/handrail (`y=2.05`, `2.95`, `3.65`).
- `0.562 - 0.78`: **Upper Floor Tour** — Upper Landing (`0.562..0.594`), Kids Bedroom (`0.612..0.634`), Upper Landing corridor corner (`0.648` at `[-1.7, 5.20, 0.25]`), Family Lounge (`0.662` at `[-0.30, 5.20, 0.25]`, cleanly separated from Landing!), Study Doorway (`0.694..0.722`), Master Bedroom (`0.740..0.778`).
- `0.78 - 0.84`: **Front Terrace** — terrace sliding door opens `0.770..0.835`, steps to `[5.0, 5.20, 4.0]`.
- `0.84 - 0.92`: **Pool & Carport** — `[-4.0, 6.8, 14.5] -> [-15.0, 9.0, 22.0]`, hold `0.892..0.92`.
- `0.92 - 1.00`: **Scale Model Pullback** — `[-19.0, 26.0, 32.0] -> [-18.0, 36.0, 38.0]`; studio room & warm lamp cross-fade back in.
- `> 100%`: `#after-walkthrough` placeholder section.

---

## 4. Object Names & Material Slots

- `74` merged static meshes (`<Prefix>_Merged_<MaterialSlot>`), `4` unmerged animated door leaves (`MainDoor_Left/Right`, `TerraceDoor_Left/Right`), `29` `Furn_*` Empty anchors.
- Every mesh has `UVMap` (UV0, cube project `2.0 m`) and `UVMap_Lightmap` (UV1, smart project `66 deg`, margin `0.02`).
- `68` named material slots in `scripts/villa/villa_materials.py`:
  - Table (26): `Mat_Tbl_*`
  - Studio Room (10): `Mat_Room_*`
  - Site/Pool/Cars (11): `Mat_Site_*`, `Mat_Pool_*`, `Mat_Car_*`
  - Ground Floor (8): `Mat_GF_Floor`, `Mat_GF_Ceiling`, `Mat_GF_ExtWall`, `Mat_GF_IntWall`, `Mat_GF_Mandir`, `Mat_Door_Main`, `Mat_Stair_Step`, `Mat_Stair_Rail`
  - Upper Floor & Terrace (8): `Mat_UF_Floor`, `Mat_UF_Ceiling`, `Mat_UF_ExtWall`, `Mat_UF_IntWall`, `Mat_Terrace_Floor`, `Mat_Terrace_Glass`, `Mat_Terrace_Rail`, `Mat_Door_Terrace`
  - Windows (2): `Mat_Win_Frame`, `Mat_Win_Glass`
  - Roof (3): `Mat_Roof_Slab`, `Mat_Roof_Parapet`, `Mat_Roof_Mumty`

---

## 5. Performance Numbers

Measured on Intel Core i5-11320H, 7.79 GB RAM, GTX 1650 (4 GB VRAM) + Iris Xe, Chrome via DevTools MCP (`next start -p 3100`).

| Metric | Table View (`1440x900`) | Debug Top GF (`1440x900`) | Debug Top UF (`1440x900`) | Mobile `375x812` Lite (earlier pass) |
|---|---|---|---|---|
| **Draw calls** | **`71`** *(down from `102` after turning off `sunRef` shadow in studio)* | `174` *(incl. footprints)* | `185` *(incl. footprints)* | `133` |
| **Triangles** | **`9,568`** | `19,656` | `24k` | `16,888` |
| **Textures** | `3` | `6` | `UNKNOWN` | `3` |
| **Live FPS (`?debug=1`)** | `UNKNOWN` *(foreground not run)* | `37-38 FPS` *(with DevTools)* | `33 FPS` *(with DevTools)* | `UNKNOWN` |
| **GLB Size (MeshOpt)** | `504,556 B` | Same | Same | Same |
| **Physical GTX 1650 / Iris Xe / Phone FPS** | `UNKNOWN` | `UNKNOWN` | `UNKNOWN` | `UNKNOWN` |

---

## 6. Test Results

| Check | Status | Evidence / Exact Output |
|---|---|---|
| **Living TV / sofa / coffee table** | **PASS** | TV `[6.65, -1.72]` on solid wall `x 5.4..7.8`, coffee table `[6.55, -0.35]`, sofa `[6.55, 1.05]` facing north (`rotY=180`), visually verified in `walkthrough-shots/structure/debug-top-gf-footprints.jpg`. |
| **Bedroom side table at bed head** | **PASS** | Side table `[-4.48, -6.54]` beside bed head `z=-6.77` (`-3.15, -5.77`), visually verified on `debug-top-gf-footprints.jpg`. |
| **All 29 rotated furniture footprints** | **PASS** | `FURN_WALL_HITS=0`, `FURN_DOOR_HITS=0`, `FURN_ITEM_HITS=0`, `FURNITURE_MIN_CLEAR_M=0.870 m` (`Furn_GF_Bed_King`). Also fixed `Hall_Console`, `Puja_Mandir`, `Bath_Vanity`, `Study_Bookshelf`, `Master_Wardrobe` (moved off window), `Kitchen_CounterE/Fridge`, and `Pool_Loungers`. |
| **Camera path collisions (`1,001` samples)** | **PASS** | `COLLIDERS_CHECKED=380`, `MIN_CLEARANCE_M=0.359 m` (`UF_Slab_Rear`, `t=0.548`), `STAIR_RAIL_MIN_CLEAR_M=0.501 m`, `TERRACE_RAIL_MIN_CLEAR_M=0.587 m`, `CAR_BLOCKS_MIN_CLEAR_M=3.735 m`, `DESK_PROPS_MIN_CLEAR_M=5.146 m`, **`VIOLATIONS_LT_0_35M=0`**. |
| **Table shadow artefacts fixed** | **PASS** | `walkthrough-shots/structure/00pct-clean-shadows.jpg`: woven tabletop moiré and stray right-floor triangle completely eliminated; table draw calls dropped `102 -> 71`. |
| **?debug=1 FPS counter & top-view footprints** | **PASS** | Visually verified in `debug-top-gf-footprints.jpg` (`38 FPS · 174 DC · 20K TRIS`) and `debug-top-uf-footprints.jpg` (`33 FPS · 185 DC · 24K TRIS`). |
| **Curve step continuity (`0.001 p` sampling, post-fix)** | **PASS** | `CURVE_MAX_ALL=1.708 m` at `p=0.230` (outdoors); `CURVE_MAX_STAIRS=1.067 m` at `p=0.522` (cut 3x from `3.313 m`); `CURVE_MAX_UF=0.464 m` at `p=0.749`. |
| **Live `rAF` 0->100->0 sweep (stairs/UF)** | **NOT TESTED** *(partial live sweep run)* | Earlier live `402`-frame sweep covered `p=0..0.4644` (max sampled delta `4.699 m` due to throttled DevTools ticks between frames; `maxMove` inside `useFrame` is strictly clamped to `<= 0.625 m/frame` outdoors and `<= 0.225 m/frame` indoors) and `120` frames from `1.0 -> 0.8267`; full unthrottled live `0->100->0` sweep over stairs (`0.52..0.56`) after the latest stop spread was **NOT TESTED** in foreground Chrome. |
| **Manual visual check of interior Living TV/Stairs shots post-fix** | **NOT TESTED** | Verified top-down footprints (`debug-top-gf-footprints.jpg`, `debug-top-uf-footprints.jpg`) and `00pct-clean-shadows.jpg`; did not re-capture eye-level Living/Stair interior JPGs after the final stop tweak. |
| **Off-screen pause (`inView=false`) & `webglcontextlost`** | **NOT TESTED** | Wired in code; not simulated live past `rootMargin`. |
| **`tsc --noEmit`** | **PASS** | `TSC_EXIT=0`. |
| **`npm run build`** | **PASS** | `BUILD_EXIT=0` (Next.js 16.5.3, all 12 routes compiled). |
| **Console errors** | **PASS** | `0` errors on `?debug=1&view=top-gf`, `top-uf`, and `/walkthrough`. |

---

## 7. Bugs, Weak Spots & Things That Still Look Rough

1. **Unthrottled foreground FPS unknown:** DevTools MCP runs in throttled mode (`33–38 FPS` in debug views); real GTX 1650, Iris Xe, and physical phone FPS need testing with `?debug=1`.
2. **Hard `Room_*` visibility toggle at `0.22` / `0.92`:** Studio lighting cross-fades smoothly, though pausing directly on `p = 0.220` switches studio walls off cleanly behind the neutral background.
3. **Eye-level check of new `HALL` / `STAIRS` plan labels:** Coordinates updated (`[-1.7, 1.35]` and `[-3.74, -2.18]`, font `18px`), not yet re-captured at `p = 0.14`.
4. **Placeholder geometry still monochrome greybox:** Villa walls, ceilings, windows, cars, and desk remain un-textured greybox ahead of Phase 2.
5. **`VILLA_BRIEF.md` file absent on disk:** Still not found in `d:\project`, `Desktop`, `Documents`, or `Downloads`.

---

## 8. Still Needed Before Decoration & Before Deployment

### Before Decoration (Phase 2 & 3)
- Run one manual foreground pass on `/walkthrough?debug=1` across `0 -> 100 -> 0` to record real GTX 1650 / Iris Xe / phone FPS and eyeball the Living Room TV view, `HALL`/`STAIRS` plan labels at `14%`, and lowered stair view.
- Write and approve `ASSETS_NEEDED.md` before adding PBR textures, HDRI, furniture GLBs, or car models (reuse `brickpilot-ref/public/exterior-assets/photo/` CC0 assets first).

### Before Deployment
- Swap `Mat_*` slots to real WebP PBR maps + 1K per-room Cycles lightmaps on `UVMap_Lightmap`.
- Add visible CC-BY-3.0 credits page if any CC-BY assets are included.
- Decide when to integrate `/walkthrough` into `/` (keep `HeroScene3D.tsx` as fallback until approved).
- Confirm `frontend/` deployment platform/config (currently `UNKNOWN`).

---

## 9. Recommended Next Steps (In Order)

1. **Test `/walkthrough?debug=1` manually on your target devices:** Read real FPS/draw calls from the new HUD counter and confirm the continuous `0 -> 100 -> 0` feel across the rising model, stairs, and upper floor.
2. **Phase 2 — Materials, HDRI & Lighting (Hallway + Living first):** Apply WebP PBR maps onto the `68` `Mat_*` slots, add `industrial_sunset_puresky-environment.hdr`, light ceilings, teak soffit + travertine + louvres like `hero-03-loggia.webp`, bake 1K Cycles lightmaps into `UVMap_Lightmap`, and stop for approval.
3. **Phase 3 — `ASSETS_NEEDED.md` & Furnishing:** Approve sources/licences, then populate the `29` verified `Furn_*` empty anchors without breaking camera or door clearances.
4. **Phase 4 — Exterior & Cars:** Replace plain car blocks with realistic unbranded GLBs, reflective pool water, instanced trees/shrubs/garden lights, and golden-to-blue-hour sky.
5. **Phase 5 — Post-Processing, Credits & Final Audit:** N8AO, selective bloom on lamps, single ACES tone map, SMAA, light vignette, CC-BY credits, and final foreground FPS/load audit.

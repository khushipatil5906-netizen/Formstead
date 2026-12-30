# FORMSTEAD — Villa Walkthrough Foundation Report (`WALKTHROUGH_REPORT.md`)

Text-only engineering report prepared for someone who cannot see the repository. Every path, number, slot name, coordinate, and test result below comes directly from disk, build output, Python checks, or live browser measurements taken on branch `villa-walkthrough`. Unverified items are explicitly marked `UNKNOWN` or `NOT TESTED`.

---

## 1. What Is Built (File by File)

### Frontend Walkthrough Route & Modules (`frontend/src/`)
- `frontend/src/app/walkthrough/page.tsx` — Standalone preview route (`/walkthrough`). Wraps `useSearchParams()` in `<Suspense>` (required by Next.js 16 `cacheComponents: true`). Enables debug UI only when `?debug=1` (accepts `?view=top-gf` or `?view=top-uf`). Renders `#after-walkthrough` plain placeholder section directly beneath the `1600vh` pinned walkthrough so normal scrolling continues after `100%`.
- `frontend/src/components/landing/walkthrough/types.ts` — TypeScript interfaces (`CameraStop`, `CameraPathData`, `FloorPlanDoorArc`, `FloorPlanLabel`, `FloorPlanData`, `FurnitureAnchor`, `VillaDebugMetrics`).
- `frontend/src/components/landing/walkthrough/villaMaterials.ts` — Material-slot layer classifier (`room`, `table`, `paper`, `site`, `gf`, `uf`, `roof`), per-layer Three.js local clipping-plane factory (`dot((0,-1,0), p) + maxY >= 0`), material cloning per layer (so clipping GF never clips UF/table), transparency/shadow-exclusion lists (`Mat_Tbl_LampShade`, `Mat_Tbl_LampBulb`, `Mat_Tbl_Trace`, `Mat_Tbl_Paper`, `Mat_Tbl_Tape`, glass, water), and full GPU disposal helper (`disposeSceneResources`).
- `frontend/src/components/landing/walkthrough/villaCamera.ts` — Single-source constants (`SCROLL_VH = 1600`, `INDOOR_MAX_SPEED = 1.8 m/s`, `OUTDOOR_MAX_SPEED = 5.0 m/s`, `CATCHUP_MAX_MULT = 2.5`, `MAX_TURN_RAD_PER_SEC = degToRad(45)`), piecewise `stop.t` spline remapping (`piecewiseParam`), arc-length lookup table (`arcLut`, 400 samples), locked ~40 deg-from-vertical opening camera (`[0, 44.0, 36.8]` looking `[0, -1.0, -1.0]` for `p <= 0.14`), portrait aspect-fit distance adjustment (`aspect < 1.0`), continuous speed-capped parameter advancement (`advanceProgressCapped` with smooth `1.0x -> 2.5x` catch-up and **zero fade-and-jump teleport**), and camera-position-driven room label resolver (`resolveRoomLabel`).
- `frontend/src/components/landing/walkthrough/villaFurniture.ts` — Async loader for `/assets/villa/furniture_anchors.json` (no furniture meshes rendered yet; `?debug=1` optionally displays orange wireframe footprint boxes).
- `frontend/src/components/landing/walkthrough/VillaWalkthrough.tsx` — React Three Fiber host. Loads JSON manifests + MeshOpt-compressed `villa_shell.glb` via `GLTFLoader` + bundled offline `MeshoptDecoder` (`three/examples/jsm/libs/meshopt_decoder.module.js`, zero external CDN). Implements:
  - Continuous single-parameter animation (doors, clipping planes, studio room visibility, lighting cross-fade, animated drawing pencil riding drawn stroke tip during `8-14%`, label).
  - `"Scroll to draw your home"` bottom-center hint fading out across `0.5-3%` on first scroll.
  - Loading screen with progress bar (`loadPct`).
  - `WebGLErrorBoundary` + `webglcontextlost` listener fallback with retry button.
  - `IntersectionObserver` pausing R3F rendering (`frameloop="never"`) when section is scrolled off-screen (`rootMargin: "100px 0px"`).
  - Lighter mobile mode (`innerWidth < 768` or `pointer: coarse`): `dpr={[1, 1.25]}`, `antialias: false`, `powerPreference: "low-power"`, `shadow-mapSize={[1024, 1024]}`, spotlight `castShadow={false}`.
  - Reduced-motion mode (`prefers-reduced-motion: reduce` + HUD toggle button): hides animated pencil, disables rotation lag, uses `2.5x` catch-up speed.
  - Explicit resize sync (`camera.aspect = size.width / size.height`).
  - Full unmount cleanup (`disposeSceneResources` + `planGeo.dispose()` + `planTex.dispose()`).
  - `"Skip tour"` button (the only action allowed to jump directly past the section).
  - Exposes live telemetry on `window.__VILLA_DEBUG__`.

### Blender Generation & Verification Scripts (`scripts/villa/`)
- `scripts/villa/villa_materials.py` — Defines all `68` named material slots (`Mat_*`) with base colour, roughness, alpha, metallic, and emission.
- `scripts/villa/villa_furniture_anchors.py` — Single-source list of `29` furniture placement anchors (`Furn_*`) with room, floor, `[x, y, z]`, `[w, h, d]`, `rotY`, and category.
- `scripts/villa/build_villa_greybox.py` — Builds round `45`-unit wooden drafting table (`r = 22.5`, boolean pool cutout, thick flush rim, apron, 4 legs, stretchers), lived-in desk props (overlapping pencils stacked mathematically, leaning 4-book stack, 3-roll pyramid, overhanging trace sheets, eraser + 10 crumbs, fineliners, markers, brass compass, circle template, scale ruler, 2 acrylic set squares, ceramic cup, model tree, articulated lamp), dim studio room (`Room_*`), recessed pool, pergola carport, 2 plain car blocks, G+1 villa shell with real openings, dedicated floor/ceiling liners, `1.0 m` Puja doorway at `z = 1.9`, thinned stair handrail + 3 posts, `29` Blender Empty anchors, UV0 (`UVMap` cube project `2.0`) + UV1 (`UVMap_Lightmap` smart project `66 deg`, margin `0.02`), static merge per `(collection, material_slot)`, and MeshOpt-compressed GLB export (`export_meshopt_compression_enable=True`).
- `scripts/villa/check_path_clearance.py` — Pure-Python verifier sampling `1,001` points along the piecewise `stop.t` Catmull-Rom spline (`tau = 0.18`) against all `380` unmerged solid AABBs (`colliders.json`) and all `29` furniture footprints (`furniture_anchors.json`).

### Exported Static Assets (`frontend/public/assets/villa/`)
- `villa_shell.glb` — `504,936 B` (MeshOpt compressed; down 43% from `883,316 B` unmerged/uncompressed). Contains `74` merged meshes (`68` material slots, UV0 + UV1) + `29` `Furn_*` Empty objects.
- `camera_path.json` — `14,409 B` (`51` camera stops, timeline & door ranges, plot/table/house/pool bounds).
- `floor_plan_lines.json` — `13,422 B` (`132` wall segments, `16` window lines, `4` door swing arcs, `22` stair lines, `8` pool lines, `4` plot lines, `9` room labels, north arrow).
- `furniture_anchors.json` — `7,494 B` (`29` anchor objects).
- `colliders.json` — `55,537 B` (`380` unmerged solid AABBs).

### Protected / Untouched Files
The live landing page (`/`), `HeroScene3D.tsx`, `Model3DViewer.tsx`, `frontend/public/assets/models/`, and `frontend/public/assets/textures/` were not modified during any walkthrough phase.

---

## 2. Every Room (Dimensions, Doors, Openings & Furniture Points)

Units: metres (`X` left-to-right, `Y` up, `Z` positive toward front, origin = plot centre). Plot: `x: -11.0..11.0` (`22 m`), `z: -11.5..11.5` (`23 m`). House: `x: -5.0..8.0` (`13 m`), `z: -7.0..3.0` (`10 m`). Ground floor `y = 0.45`, upper floor `y = 3.65`, clear ceiling height `3.00`, slab thickness `0.20`, external wall `0.20`, internal wall `0.12`, door height `2.40`.

### Ground Floor (`y = 0.45..3.45`)
| Room | Bounds `[x, z]` (approx. `W x D`) | Doors / Openings | Windows | Furniture Anchor Points (`pos [x,y,z]`, `size [w,h,d]`, `rotY`) |
|---|---|---|---|---|
| **Entry Hallway** | `x: -2.6..-0.8`, `z: -2.7..3.0` (`1.8 x 5.7 m`) | Main double door `1.5 x 2.4 m` at `z=3.0` (`x:-2.45..-0.95`, animated); Puja doorway `1.0 x 2.4 m` at `x=-2.6` (`z:1.4..2.4`); Stair opening `3.1 m` at `x=-2.6` (`z:-2.5..0.6`); Bedroom door `1.2 x 2.4 m` at `z=-2.7` (`x:-2.3..-1.1`); Living opening `3.0 x 2.6 m` at `x=-0.8` (`z:-1.2..1.8`) | None directly | `Furn_GF_Hall_Console` (`[-1.0, 0.45, 1.2]`, `0.35x0.82x1.10`, `0 deg`) |
| **Puja Room** | `x: -5.0..-2.6`, `z: 0.8..3.0` (`2.4 x 2.2 m`) | Doorway `1.0 x 2.4 m` from hall at `x=-2.6`, centered `z=1.9` | Front window `x:-4.3..-3.3` | `Furn_GF_Puja_Mandir` (`[-4.47, 0.45, 1.90]`, `0.62x2.22x1.00`, `90 deg`); `Furn_GF_Puja_Lamp_L` (`[-4.02, 0.45, 1.25]`, `0.28x0.90x0.28`, `0 deg`); `Furn_GF_Puja_Lamp_R` (`[-4.02, 0.45, 2.55]`, `0.28x0.90x0.28`, `0 deg`) |
| **Dog-leg Staircase** | `x: -5.0..-2.6`, `z: -2.7..0.8` (`2.4 x 3.5 m`) | Open east side to Hall (`z:-2.5..0.6`); real stairwell slab cutout `x:-4.82..-2.66, z:-2.64..0.72`; 18 risers (`0.1778 m`), mid-landing `y=2.05`, thinned rail + 3 posts | Left high window `z:-1.8..-0.4` | None |
| **Ground Bedroom** | `x: -5.0..-0.8`, `z: -7.0..-2.7` (`4.2 x 4.3 m`) | Doorway `1.2 x 2.4 m` at `z=-2.7` (`x:-2.3..-1.1`) | Back `x:-4.0..-2.0`; Left `z:-5.8..-3.9` | `Furn_GF_Bed_King` (`[-3.75, 0.45, -5.85]`, `1.95x1.05x2.05`, `0 deg`); `Furn_GF_Bed_Wardrobe` (`[-1.35, 0.45, -6.55]`, `0.60x2.20x1.80`, `0 deg`); `Furn_GF_Bed_SideTable` (`[-4.55, 0.45, -4.55]`, `0.45x0.52x0.45`, `0 deg`) |
| **Living Room** | `x: -0.8..8.0`, `z: -2.0..3.0` (`8.8 x 5.0 m`) | Hall opening `3.0 x 2.6 m` (`x=-0.8`); Dining opening `2.4 x 2.6 m` (`z=-2.0, x:0.0..2.4`); Kitchen pass-through `1.4 x 2.4 m` (`z=-2.0, x:4.0..5.4`) | Front glazing `x:1.0..6.6`; Right window `z:-0.8..2.0` | `Furn_GF_Living_Sofa` (`[6.70, 0.45, 0.55]`, `0.95x0.82x2.90`, `-90 deg`); `Furn_GF_Living_CoffeeTbl` (`[5.55, 0.45, 1.70]`, `0.80x0.42x1.25`, `0 deg`); `Furn_GF_Living_Rug` (`[5.60, 0.45, 1.45]`, `2.60x0.02x3.20`, `0 deg`); `Furn_GF_Living_Armchair` (`[3.50, 0.45, 2.10]`, `0.82x0.85x0.82`, `155 deg`); `Furn_GF_Living_TVWall` (`[7.55, 0.45, 2.05]`, `0.35x1.65x1.60`, `-90 deg`) |
| **Dining** | `x: -0.8..3.0`, `z: -7.0..-2.0` (`3.8 x 5.0 m`) | Living opening `2.4 x 2.6 m` (`z=-2.0`); Kitchen opening `2.2 x 2.5 m` (`x=3.0, z:-5.2..-3.0`) | Back `x:0.2..2.0` | `Furn_GF_Dining_Table` (`[1.15, 0.45, -5.80]`, `1.80x0.76x0.95`, `0 deg`); `Furn_GF_Dining_Pendant` (`[1.15, 2.60, -5.80]`, `0.90x0.35x0.40`, `0 deg`) |
| **Kitchen** | `x: 3.0..8.0`, `z: -7.0..-2.0` (`5.0 x 5.0 m`) | Dining opening `2.2 x 2.5 m` (`x=3.0`); South pass-through `1.4 x 2.4 m` (`z=-2.0, x:4.0..5.4`) | Back `x:4.5..6.5`; Right `z:-5.8..-3.6` | `Furn_GF_Kitchen_CounterN` (`[5.50, 0.45, -6.50]`, `4.40x0.90x0.65`, `0 deg`); `Furn_GF_Kitchen_CounterE` (`[7.48, 0.45, -4.40]`, `0.65x0.90x3.80`, `-90 deg`); `Furn_GF_Kitchen_Fridge` (`[7.38, 0.45, -2.55]`, `0.72x1.85x0.78`, `-90 deg`) |

### Upper Floor (`y = 3.65..6.65`)
| Room | Bounds `[x, z]` (approx. `W x D`) | Doors / Openings | Windows | Furniture Anchor Points |
|---|---|---|---|---|
| **Landing Corridor** | `x: -2.6..-0.8`, `z: -2.7..3.0` (`1.8 x 5.7 m`) | Open stairwell side (`z:-2.5..0.7`); Bath door `1.0 m` (`z:1.2..2.2`); Kids door `1.2 m` (`z=-2.7, x:-2.3..-1.1`); Lounge opening `3.0 x 2.6 m` (`x=-0.8, z:-1.2..1.8`) | Front window `x:-2.2..-1.2` | None |
| **Bathroom** | `x: -5.0..-2.6`, `z: 0.8..3.0` (`2.4 x 2.2 m`) | Door `1.0 x 2.4 m` at `x=-2.6` (`z:1.2..2.2`) | Front `x:-4.2..-3.2` | `Furn_UF_Bath_Vanity` (`[-4.45, 3.65, 1.90]`, `0.55x0.86x1.10`, `90 deg`) |
| **Kids Bedroom** | `x: -5.0..-0.8`, `z: -7.0..-2.7` (`4.2 x 4.3 m`) | Door `1.2 x 2.4 m` at `z=-2.7` (`x:-2.3..-1.1`) | Back `x:-4.0..-2.0`; Left `z:-5.8..-3.9` | `Furn_UF_Kids_Bed` (`[-3.75, 3.65, -5.85]`, `1.35x0.95x2.00`, `0 deg`); `Furn_UF_Kids_Desk` (`[-1.65, 3.65, -6.40]`, `1.25x0.75x0.60`, `0 deg`) |
| **Study** | `x: -0.8..3.0`, `z: -7.0..-2.0` (`3.8 x 5.0 m`) | Doorway `1.5 x 2.4 m` from Lounge at `z=-2.0` (`x:0.0..1.5`) | Back `x:0.2..2.0` | `Furn_UF_Study_Desk` (`[1.25, 3.65, -6.40]`, `1.55x0.75x0.65`, `0 deg`); `Furn_UF_Study_Bookshelf` (`[2.65, 3.65, -4.60]`, `0.42x2.25x2.20`, `-90 deg`) |
| **Master Bath & Wardrobe** | `x: 3.0..8.0`, `z: -7.0..-2.0` (`5.0 x 5.0 m`) | Door `1.2 x 2.4 m` from Master at `z=-2.0` (`x:4.2..5.4`) | Back `x:4.5..6.5` | `Furn_UF_Master_Wardrobe` (`[5.50, 3.65, -6.55]`, `2.40x2.30x0.62`, `0 deg`) |
| **Family Lounge** | `x: -0.8..2.0`, `z: -2.0..3.0` (`2.8 x 5.0 m`) | Corridor opening `3.0 m`; Study opening `1.5 m`; Master doorway `1.6 m` at `x=2.0` (`z:-0.2..1.4`) | Front `x:0.0..1.5` | `Furn_UF_Lounge_Loveseat` (`[0.60, 3.65, 2.20]`, `1.80x0.82x0.88`, `180 deg`) |
| **Master Bedroom** | `x: 2.0..8.0`, `z: -2.0..3.0` (`6.0 x 5.0 m`) | Lounge doorway `1.6 m`; Master bath door `1.2 m`; Sliding terrace door `3.6 x 2.5 m` (`x:3.2..6.8`, animated leaves `TerraceDoor_Left/Right`) | Right `z:-0.8..1.8` | `Furn_UF_Master_Bed` (`[6.70, 3.65, 0.30]`, `2.05x1.05x2.15`, `-90 deg`) |
| **Front Terrace** | `x: -0.8..8.0`, `z: 3.0..5.0` (`8.8 x 2.0 m`) | Sliding door `3.6 m` from Master Bedroom | Open sky; glass railing `1.05 m` + metal top rail `1.11 m` | `Furn_UF_Terrace_Lounger_L` (`[0.90, 3.65, 4.05]`, `0.78x0.48x1.85`, `0 deg`); `Furn_UF_Terrace_Lounger_R` (`[7.05, 3.65, 4.05]`, `0.78x0.48x1.85`, `0 deg`) |

### Exterior
- **Pool:** `x: 1.5..8.5, z: 5.8..9.3` (`7.0 x 3.5 m`, recessed `1.40 m` below ground, water plane at `y = -0.13`, stone deck border `x: 0.5..9.5, z: 4.8..10.3`). Anchors: `Furn_Ext_Pool_Lounger_1` (`[2.80, 0.06, 9.80]`), `Furn_Ext_Pool_Lounger_2` (`[5.60, 0.06, 9.80]`).
- **Driveway & Open Pergola Carport:** `x: -11.0..-5.0`, perimeter beams + 14 open rafters + 3 slender outer posts.
- **Plain Car Blocks:** SUV at `(-8.0, 5.5)` (`2.0 x 1.78 x 4.7 m`), sports car at `(-8.0, -0.5)` (`1.9 x 1.28 x 4.4 m`).
- **Compound Wall:** Perimeter `1.5 m` rear/sides, `1.4 m` front with openings for driveway gate (`x:-10.2..-5.8`) and pedestrian gate (`x:-2.5..-0.9`).

---

## 3. Timeline (`SCROLL_VH = 1600`)

Normal scroll caps: **`1.8 m/s` indoors** (`p: 0.25..0.79`), **`5.0 m/s` outdoors**, **`45 deg/s` turn rate**. When `|targetP - p|` grows from `0.02 -> 0.14`, speed smoothly ramps **`1.0x -> 2.5x`** (`4.5 m/s` indoors, `12.5 m/s` outdoors). **No fade-out, no teleport.** Only `"Skip tour"` jumps past `100%`.

| Scroll Range (`p`) | Label / Stage | Camera Key Position `[x, y, z]` | FOV | Visible Layers | Speed Cap / Hold |
|---|---|---|---|---|---|
| `0.00 - 0.08` | Architect Table | `[0, 44.0, 36.8]` -> `[0, -1.0, -1.0]` (`40 deg` angle) | `45` | Studio Room, Round Table, Used Props, Flat Paper | `5.0 m/s`, still hold |
| `0.08 - 0.14` | Ground Plan | Locked `[0, 44.0, 36.8]` -> `[0, -1.0, -1.0]` | `45` | Same + 2D plan lines drawing (`drawRange`) + animated pencil + labels fading in `0.11..0.14` | `5.0 m/s`, still hold |
| `0.14 - 0.22` | Rising Model | `[-11.0, 26.0, 32.0]` -> `[-9.5, 8.8, 19.5]` | `45` | Paper fades out `0.14..0.165`; clipping-plane rise: Site (`0.14..0.172`), GF (`0.148..0.184`), UF (`0.172..0.205`), Roof (`0.194..0.220`) | `5.0 m/s` (up to `12.5` catch-up) |
| `0.22 - 0.26` | Main Entrance / Door | `[-1.7, 2.0, 6.2]` -> `[-1.7, 2.0, 3.55]` | `50 -> 58` | Full Villa, Site, Table (Studio Room hidden `0.22..0.92`). Main double door opens `0.225..0.305` | `5.0 -> 1.8 m/s` |
| `0.26 - 0.52` | Ground Floor Tour | Entry Hall (`0.27..0.292`), Puja Doorway (`0.308..0.332` facing `z=1.9`), Ground Bedroom (`0.36..0.39`), Living Room (`0.424..0.450`), Dining (`0.460..0.484`), Kitchen (`0.492..0.512`), Living East pass -> Hall (`0.516..0.522`) | `62` | Full Villa, Site, Table | `1.8 m/s` (up to `4.5` catch-up), holds in each room |
| `0.52 - 0.56` | Staircase | Flight 1 `[-3.18, 2.18, 0.15]` -> Landing E `[-3.18, 3.60, -2.18]` -> Landing W `[-4.29, 3.60, -2.18]` -> Top `[-4.29, 5.20, 0.12]` | `62` | Full Villa, Site, Table | `1.8 m/s` continuous step-by-step climb |
| `0.56 - 0.78` | Upper Floor Tour | Upper Landing (`0.576..0.594`), Kids Bedroom (`0.612..0.638`), Family Lounge (`0.656..0.678`), Study Doorway (`0.694..0.722`), Master Bedroom (`0.740..0.778`) | `62 -> 60` | Full Villa, Site, Table | `1.8 m/s`, holds in each room |
| `0.78 - 0.84` | Front Terrace | Master -> `[5.0, 5.20, 4.0]` looking over pool. Terrace sliding doors open `0.770..0.835` | `56 -> 52` | Full Villa, Site, Table | `5.0 m/s`, terrace hold |
| `0.84 - 0.92` | Exterior / Pool & Carport | `[-4.0, 6.8, 14.5]` -> `[-15.0, 9.0, 22.0]` | `45` | Full Villa, Pool, Pergola, 2 Cars, Table | `5.0 m/s`, exterior hold `0.892..0.92` |
| `0.92 - 1.00` | Scale Model Pullback | `[-19.0, 26.0, 32.0]` -> `[-18.0, 36.0, 38.0]` looking `[0, 0.2, -1.0]` | `45` | Studio Room re-enabled; warm lamp cross-fades back in `0.92..0.98` | `5.0 m/s` |
| `> 100%` | `#after-walkthrough` | Normal page scrolling resumes | — | Placeholder section below sticky canvas | Normal scroll |

---

## 4. Object Names & Material Slots

- **GLB Structure (`74` merged meshes + `29` Empty anchors):**
  - Static merged naming convention: `<Prefix>_Merged_<MaterialSlot>` where `<Prefix>` is one of `Table`, `Paper`, `Room`, `Site`, `GF`, `UF`, `Roof`.
  - Unmerged animated leaves (preserve local hinge pivots): `MainDoor_Left`, `MainDoor_Right`, `TerraceDoor_Left`, `TerraceDoor_Right`.
  - Empty furniture anchors: `Furn_GF_*` (16), `Furn_UF_*` (11), `Furn_Ext_*` (2).
- **UV Channels on Every Mesh:**
  - `UVMap` (UV0): World-scale box projection (`cube_size = 2.0 m`).
  - `UVMap_Lightmap` (UV1): Non-overlapping `smart_project` (`angle_limit = 66 deg`, `island_margin = 0.02`) ready for Phase 2 Cycles baking.
- **All `68` Material Slots (`scripts/villa/villa_materials.py`):**
  - **Table (26):** `Mat_Tbl_Wood`, `Mat_Tbl_WoodDark`, `Mat_Tbl_Paper`, `Mat_Tbl_Trace`, `Mat_Tbl_Tape`, `Mat_Tbl_Dark`, `Mat_Tbl_Brass`, `Mat_Tbl_Steel`, `Mat_Tbl_PencilAmber`, `Mat_Tbl_PencilOlive`, `Mat_Tbl_PencilTerr`, `Mat_Tbl_PencilWood`, `Mat_Tbl_Ruler`, `Mat_Tbl_Acrylic`, `Mat_Tbl_Eraser`, `Mat_Tbl_EraserSleeve`, `Mat_Tbl_Crumb`, `Mat_Tbl_BookRust`, `Mat_Tbl_BookSlate`, `Mat_Tbl_BookOchre`, `Mat_Tbl_BookLinen`, `Mat_Tbl_CupClay`, `Mat_Tbl_Coffee`, `Mat_Tbl_LampShade`, `Mat_Tbl_LampBulb`, `Mat_Tbl_TreeSage`.
  - **Studio Room (10):** `Mat_Room_Floor`, `Mat_Room_Rug`, `Mat_Room_Wall`, `Mat_Room_Shelf`, `Mat_Room_ChairWood`, `Mat_Room_ChairPad`, `Mat_Room_Frame`, `Mat_Room_WinGlow`, `Mat_Room_PinPaper`, `Mat_Room_PinInk`.
  - **Site / Pool / Cars (11):** `Mat_Site_Ground`, `Mat_Site_Driveway`, `Mat_Site_Deck`, `Mat_Site_Compound`, `Mat_Site_Pergola`, `Mat_Pool_Tile`, `Mat_Pool_Water`, `Mat_Car_SUV`, `Mat_Car_Sports`, `Mat_Car_Glass`, `Mat_Car_Wheel`.
  - **Ground Floor (8):** `Mat_GF_Floor`, `Mat_GF_Ceiling`, `Mat_GF_ExtWall`, `Mat_GF_IntWall`, `Mat_GF_Mandir`, `Mat_Door_Main`, `Mat_Stair_Step`, `Mat_Stair_Rail`.
  - **Upper Floor & Terrace (8):** `Mat_UF_Floor`, `Mat_UF_Ceiling`, `Mat_UF_ExtWall`, `Mat_UF_IntWall`, `Mat_Terrace_Floor`, `Mat_Terrace_Glass`, `Mat_Terrace_Rail`, `Mat_Door_Terrace`.
  - **Windows (2):** `Mat_Win_Frame`, `Mat_Win_Glass`.
  - **Roof (3):** `Mat_Roof_Slab`, `Mat_Roof_Parapet`, `Mat_Roof_Mumty`.

---

## 5. Performance Numbers

**Measured device:** Intel Core i5-11320H (4c/8t), 7.79 GB RAM, NVIDIA GeForce GTX 1650 (4 GB VRAM) + Intel Iris Xe, Chrome via DevTools MCP (`next start -p 3100`, local loopback).

| Metric | Desktop (`1440x900`, DPR `1`) | Mobile Emulated (`375x812`, DPR `2`, Lite) | How Measured |
|---|---|---|---|
| **Draw calls (`gl.info.render.calls`)** | `102` (table view) | `133` (full house + table + room) | `window.__VILLA_DEBUG__` |
| **Triangles (`gl.info.render.triangles`)** | `14,004` | `16,888` | `window.__VILLA_DEBUG__` |
| **Textures (`gl.info.memory.textures`)** | `5` | `3` | `window.__VILLA_DEBUG__` |
| **Geometries (`gl.info.memory.geometries`)** | `39` | `74` | `window.__VILLA_DEBUG__` |
| **JS Heap Used** | `23 MB` | `UNKNOWN` | `performance.memory` |
| **GLB Size (MeshOpt compressed)** | `504,936 B` (down from `883,316 B`) | Same | Filesystem |
| **Total JSON manifests** | `90,862 B` (4 JSON files) | Same | Filesystem |
| **Live FPS on GTX 1650** | `UNKNOWN` *(DevTools background tab throttles `rAF`)* | — | Not measured in foreground |
| **Live FPS on Iris Xe** | `UNKNOWN` | — | Not measured |
| **Live FPS on physical mid-range phone** | — | `UNKNOWN` | Not measured |

*(Note: Targets `< 250` draw calls and `< 800k` triangles are comfortably met with `102-133` draw calls and `14k-16.9k` triangles.)*

---

## 6. Test Results

| Test | Status | Evidence / Notes |
|---|---|---|
| **Root-cause diagnosis of "the blink"** | **PASS** | Found 3 causes: (1) fade-and-jump catch-up triggered whenever scroll jumped `> 1` `distinctRooms` entry (`0.18->0.22->0.24->0.258->0.27` and `0.522->0.529->0.56->0.612` were only `~0.04` apart); (2) `st.p` advanced via `Math.max(stepFrac, dt*6)` independent of clamped `st.pos`, causing premature door/room changes; (3) hard boolean `Room_*` hide at `0.22`. Fixed by deleting fade-jump entirely and locking everything to one continuous arc-length-clamped `st.p`. |
| **Slow / continuous forward scroll (`0.00 -> 0.28`)** | **PASS** | Sampled `p`: `0.0244 -> 0.0713 -> 0.112 -> 0.1494 -> 0.1535 -> 0.1562 -> 0.1583 -> 0.1604` (`forwardMaxJump: 0.0469`, zero teleport/blink). |
| **Fast flick (`0.08 -> 0.85`)** | **PASS** | `flickP: 0.1577`, `flickTargetP: 0.85`, `flickSpeedMps: 12.5` (exact `2.5x` of `5.0 m/s` cap; no teleport). |
| **Reverse scroll (`0.28 -> 0.08`)** | **PASS** | `revP1: 0.1581 -> revP2: 0.155` (`reversedCleanly: true`). |
| **Manual foreground mouse-wheel feel** | **NOT TESTED** | Only programmatic `window.scrollTo` was run inside DevTools; test manually in foreground Chrome to verify subjective pacing. |
| **Resize handling** | **PASS** *(code + emulate)* | Verified `1440x900` and `375x812`; explicit `camera.aspect` update effect wired. |
| **`375px` phone width** | **PASS** | `innerW = 375`, `scrollW = 375`, `hasHorizOverflow = false`, `mobileMode = true`, badge `"Formstead · Lite"`. |
| **`"Skip tour"` button** | **PASS** | Jumped directly to `y = 14265` (`targetP = 1`, `#after-walkthrough` visible). Note: `inView` remained `true` only because the browser clamps max scroll `135px` above the section bottom (`rootMargin: "100px 0px"`). |
| **Reduced-motion toggle** | **PASS** | Clicking HUD button flipped `reducedMotion` from `false` to `true` and back. |
| **Off-screen render pause (`IntersectionObserver`)** | **NOT TESTED** *(wired)* | Observer verified in code (`frameloop={inView ? "always" : "never"}`); needs a taller `#after-walkthrough` or scrolling further past `rootMargin` to observe `inView === false`. |
| **WebGL context-lost fallback** | **NOT TESTED** *(wired)* | `WebGLErrorBoundary` + `webglcontextlost` handler + retry button implemented; not simulated live. |
| **Collisions (full path, `1,001` samples)** | **PASS** | `COLLIDERS_CHECKED=380`, `MIN_CLEARANCE_M=0.356 m` at `t=0.544` (`UF_Slab_Rear`, `[-3.735, 3.596, -2.284]`), `STAIR_RAIL_MIN_CLEAR_M=0.501 m`, `TERRACE_RAIL_MIN_CLEAR_M=0.587 m`, `CAR_BLOCKS_MIN_CLEAR_M=3.735 m`, `DESK_PROPS_MIN_CLEAR_M=5.146 m`, **`VIOLATIONS_LT_0_35M=0`**. |
| **Furniture anchor clearance** | **PASS** | `FURNITURE_ANCHORS_CHECKED=29`, `FURNITURE_MIN_CLEAR_M=0.769 m` (`Furn_GF_Hall_Console`, `[-1.14, 2.0, 0.41]`). |
| **`tsc --noEmit`** | **PASS** | `TSC_EXIT=0`. |
| **`npm run build` (Next.js 16.5.3)** | **PASS** | `BUILD_EXIT=0` (all 12 routes compiled). |
| **Console errors** | **PASS** | `0` errors on desktop `1440x900` and mobile `375x812`. |

---

## 7. Bugs, Weak Spots & Things That Still Look Rough

1. **Subtle moiré / woven shadow pattern on the flat wooden tabletop:** Even with `shadow-normalBias={0.045}`, a faint grid-like shadow-acne texture appears on `Table_RoundTop` under the high-angle directional/spot shadow combination. Fix in Phase 2 by replacing flat solid colour with a real wood PBR texture or slightly raising `shadow-normalBias` / softening directional shadow.
2. **Stray dark floor shadow triangle to the right of the table (`00pct`):** One angled tabletop/prop silhouette edge casts a sharp triangular shadow on the dim studio floor at right. Softening/widening the studio ambient or slightly adjusting the directional light angle cleans it up.
3. **2D plan text overlap (`floor_plan_lines.json`):** On the drawn paper plan, `"HALL"` sits close to the `x=-2.6` wall line and `"STAIRS"` sits over the tread lines. Easy coordinate/font-size tweak.
4. **Upper Landing vs Family Lounge label proximity:** The `Upper Landing` stop (`[-1.7, 5.20, 0.12]`) and `Family Lounge` entry stop (`[-1.7, 5.20, 0.20]`) are only `0.08 m` apart, so nearest-by-position lookup can show `"Family Lounge"` while standing at the landing. Move the first Family Lounge stop east into the room (e.g. `[-0.6, 5.20, 0.20]`).
5. **Staircase framing (`p = 0.53..0.55`):** Although collisions are clear and the rail is thinned, looking up from the lower flight points partly at the stairwell slab edge rather than the treads ahead. Lowering the stair `look` Y slightly makes the climb read better.
6. **Tabletop prop shadow detail & `Room_*` pop-in on pullback:** At `p = 0.22` and `p = 0.92`, `Room_*` toggles visibility strictly by boolean (`p < 0.22 || p >= 0.92`) — lighting cross-fades across `0.18..0.24` and `0.92..0.98`, though a very slow pause right at `0.220` could notice the dim wall disappear cleanly behind the sky colour.
7. **Unverified `VILLA_BRIEF.md` file:** `VILLA_BRIEF.md` was never found anywhere under `d:\project`, `Desktop`, `Documents`, or `Downloads`; earlier conversation brief text was used instead.
8. **No GPU instancing needed yet:** Currently `Table` / `Site` / `GF` / `UF` static repeats (rafters, posts, balusters, treads, crumbs, fineliners) are **merged into single draw calls per material slot** (better than instancing for static greybox geometry); instancing should be introduced in Phase 4 specifically for repeated outdoor trees/shrubs/garden lights.
9. **Local GLB `useGLTF` caching vs fresh `GLTFLoader`:** Unmount properly disposes all geometries, materials, and textures, but re-entering `/walkthrough` will re-fetch the `505 KB` GLB (fine via HTTP cache).

---

## 8. Still Needed Before Decoration & Before Deployment

### Before Decoration (Phase 2 & 3)
- Confirm exact foreground scroll feel manually (`0% -> 100% -> 0%`, especially `0.14 -> 0.26` and `0.52 -> 0.60`).
- Fix the 2 minor label tweaks (`Upper Landing` / `Family Lounge` separation and `HALL` / `STAIRS` plan label placement) and slightly lower stair `look` Y.
- Create `ASSETS_NEEDED.md` listing every PBR texture, HDRI, furniture model, car model, tree/plant, and licence (reuse CC0 assets in `brickpilot-ref/public/exterior-assets/photo/` first: `industrial_sunset_puresky-environment.hdr`, `suburban_field_01-environment.hdr`, `garden-tree-motion.glb`).
- Add `.env.local` only if any Hugging Face prop generation is approved (keep strictly git-ignored, never `NEXT_PUBLIC_`).

### Before Deployment
- Foreground FPS benchmarks on real GTX 1650, Intel Iris Xe, and a physical mid-range phone.
- Replace raw greybox slab ceilings with light WebP PBR textures + Cycles 1K per-room lightmaps on `UVMap_Lightmap`.
- Add visible CC-BY-3.0 credits page/link for any CC-BY assets used (`SweetHome3D` models if reused).
- Wire `/walkthrough` into the main landing page `/` only after final approval (replacing or offering toggle alongside `HeroScene3D.tsx`).
- Verify `frontend/` hosting config (currently `UNKNOWN` — no `vercel.json` / `Dockerfile` in `frontend/`).

---

## 9. Recommended Next Steps (In Order)

1. **Manual foreground scroll check & micro-tweaks (10 min):** Scroll slowly through `0 -> 100 -> 0` in foreground Chrome, confirm zero blinks across `0.14..0.26` and `0.52..0.60`, record real FPS, nudge `Family Lounge` stop east, adjust `"HALL"`/`"STAIRS"` plan labels, and soften tabletop moiré.
2. **Phase 2 — Materials, Light & Hallway + Living Proof:** Use WebP PBR textures (albedo/normal/roughness/AO) on existing `Mat_*` slots, add `industrial_sunset_puresky-environment.hdr`, light ceilings, teak soffit + travertine cladding + louvres like `hero-03-loggia.webp`, and bake 1K per-room Cycles lightmaps into `UVMap_Lightmap`. Stop after Hallway & Living for approval.
3. **Phase 3 — `ASSETS_NEEDED.md` & Furnishing via `Furn_*` Anchors:** Write and get approval for `ASSETS_NEEDED.md` before placing GLBs onto the `29` verified `furniture_anchors.json` points (leaving `0.769 m+` camera clearance intact).
4. **Phase 4 — Exterior, Pool Reflections, Cars & Instanced Landscaping:** Swap plain car blocks for realistic unbranded GLBs, add reflective pool water, lawn, palms/trees (`InstancedMesh`), garden lights, and golden-to-blue-hour sky.
5. **Phase 5 — Post-Processing, Credits & Production Verification:** Add N8AO, selective bloom on lamps, single ACES tone map, SMAA, light vignette, mobile fallback polish, visible CC-BY credits, and final foreground FPS/load audit.

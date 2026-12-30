# FORMSTEAD — Exact 3D Scene & Landing-Page Audit (`SCENE_AUDIT.md`)

> **Audit scope:** Read-only inspection of `d:\project\Formstead` as of local working tree (HEAD `8d2e378`, uncommitted local redesign changes present). **Zero code files were modified, added, or deleted.** Every path, number, dimension, and snippet is quoted directly from disk or live tool output; unverified items are explicitly marked `MISSING` or `UNKNOWN`.

---

## 1. STACK

Installed exact versions read from `d:\project\Formstead\frontend\node_modules\<pkg>\package.json`:

| Package | Installed Version | Role |
| :--- | :--- | :--- |
| `next` | `16.5.3` | App Router framework (`cacheComponents: true`, `partialPrefetching: true`, Turbopack) |
| `react` | `19.3.1` | UI runtime |
| `react-dom` | `19.3.1` | DOM renderer |
| `three` | `0.188.0` | Core WebGL 3D engine |
| `@react-three/fiber` | `9.8.2` | React renderer for Three.js |
| `@react-three/drei` | `10.7.9` | Helpers (`Environment`, `Lightformer`, `Line`, `OrbitControls`, `Sky`, `ContactShadows`, `useGLTF`) |
| `@react-three/postprocessing` | **MISSING** | Not installed in `frontend/` *(present only in separate `brickpilot-ref/package.json`)* |
| `postprocessing` | **MISSING** | Not installed in `frontend/` |
| `gsap` | `3.15.1` | Installed in `frontend/package.json` (**currently unused** by `HeroScene3D.tsx` / `CinematicHero.tsx` / `SmoothScrollProvider.tsx`) |
| `lenis` | `1.3.32` | Installed in `frontend/package.json` (**currently disabled** — `SmoothScrollProvider.tsx` is a pass-through wrapper) |
| `framer-motion` | `15.0.3` | Installed in `frontend/package.json` (**currently unused** on `page.tsx` landing components) |
| `motion` | **MISSING** | Not installed |
| `tailwindcss` | `4.3.3` | Utility CSS (`@tailwindcss/turbopack: 4.3.3`) |
| `typescript` | `5.9.3` | Type checking |
| `lucide-react` | `1.96.0` | UI iconography |
| `eslint` | `10.17.0` | Linter (`eslint-config-next: 16.5.3`) |

**Backend stack** (`d:\project\Formstead\backend\requirements.txt`): FastAPI, Uvicorn, SQLAlchemy (SQLite `formstead.db`), Pydantic v2, `python-jose`, `email-validator`, `reportlab`, `pytest`, `httpx`.
**Note on `brickpilot-ref/`:** Separate Vite/React/Supabase/Blender reference subproject in the same repo. It contains `three-gpu-pathtracer`, `three-mesh-bvh`, `@react-three/postprocessing`, `postprocessing`, and Blender scripts, none of which are wired into `frontend/`.

---

## 2. FILES

Tree of all 3D, landing-page, layout, and relevant studio files in `d:\project\Formstead\frontend\src\`:

```text
frontend/src/
├── app/
│   ├── layout.tsx                              # Loads Unbounded, Instrument_Serif, Inter, JetBrains_Mono fonts & wraps AuthProvider.
│   ├── globals.css                             # Semantic CSS tokens (alabaster/charcoal/dusk), drafting grids, marquee, gradient blends.
│   ├── page.tsx                                # Landing page orchestrating Hero, Premise, PlotUnitBar, PlotToVillaSlider, Marquee, ShowcaseReel, TypologyIndex, Compare/FAQ, Dusk Finale.
│   ├── login/page.tsx                          # Split editorial sign-in page with safe same-origin ?next= redirect.
│   ├── signup/page.tsx                         # Split editorial sign-up page with safe same-origin ?next= redirect.
│   ├── dashboard/page.tsx                      # Authenticated workspace dashboard + seed sample 5-Guntha Pune Villa.
│   ├── projects/page.tsx                       # Saved project archive table with search, duplicate, delete.
│   ├── projects/new/page.tsx                   # 3-step project wizard with ?typology= preset pre-fill inside <Suspense>.
│   ├── projects/[id]/page.tsx                  # 8-tab studio host with URL-first ?tab= sync and AbortController fetch.
│   └── settings/page.tsx                       # User profile, preferred region, and preferred land unit settings.
├── components/
│   ├── landing/
│   │   ├── HeroScene3D.tsx                     # Real-time R3F continuous spline-camera G+1 Indian villa flythrough (landing hero).
│   │   ├── CinematicHero.tsx                   # Pinned h-[420vh] scroll container binding scrollY to progressRef, HUD, chapter rail, and typography.
│   │   ├── SmoothScrollProvider.tsx            # Pass-through wrapper (Lenis removed in favor of native scroll + useFrame damping).
│   │   ├── ArchitecturalCursor.tsx             # Desktop-only custom ring cursor driven via direct DOM refs + rAF (no React state).
│   │   ├── ViewfinderHUD.tsx                   # Corner viewfinder L-bracket ticks & formatTimecode(progress) helper.
│   │   ├── PlotUnitBar.tsx                     # Interactive Sq.ft / Sq.m / Guntha / Acres land unit converter bar.
│   │   ├── PlotToVillaSlider.tsx               # Draggable before/after shutter comparing hero-01-plot.webp and hero-03-loggia.webp.
│   │   ├── ShowcaseReel.tsx                    # Interactive 4-tab alabaster gallery showing brickpilot-ref showcase WebP plates.
│   │   └── TypologyIndex.tsx                   # Matte charcoal hairline list (4 presets) with sticky preview image linking to /projects/new?typology=.
│   ├── layout/
│   │   └── Navbar.tsx                          # Fixed h-16 header; transparent light-ink across pinned #process hero, frosted alabaster below.
│   ├── studio/
│   │   ├── Model3DViewer.tsx                   # Dynamic /projects/[id] 3D viewer (builds rooms from floor_plan_json + PBR maps + GLBs + MEP X-ray + Explode).
│   │   ├── WebGLErrorBoundary.tsx              # React ErrorBoundary showing static fallback image & retry on WebGL failure.
│   │   ├── FloorPlan2DEditor.tsx               # Interactive drag-and-validate 2D SVG floor plan editor.
│   │   ├── MEPPlanner.tsx                      # Interactive 2D SVG electrical/water/drainage layer & clash viewer.
│   │   ├── MaterialStudio.tsx                  # Material finish picker with blended PBR texture swatch headers.
│   │   ├── BOQEstimator.tsx                    # Editable 13-category INR BOQ table + cost distribution bars + CSV export.
│   │   ├── SustainabilityPanel.tsx             # Water, solar, embodied carbon, and accessibility readiness cards.
│   │   └── ReportPanel.tsx                     # ReportLab PDF feasibility dossier download trigger & snapshot.
│   └── ui/
│       └── Primitives.tsx                      # Shared Button, Card, Input, Select, Badge primitives.
├── context/AuthContext.tsx                     # JWT auth state context (localStorage token).
└── lib/
    ├── api.ts                                  # API wrapper targeting NEXT_PUBLIC_API_URL || http://localhost:8000.
    ├── format.ts                               # INR formatting, date formatting, and convertUnitToSqft.
    └── types.ts                                # TypeScript interfaces for Project, FloorPlanData, MEPData, BOQData, etc.
```

---

## 3. SCENE

**Source file:** `d:\project\Formstead\frontend\src\components\landing\HeroScene3D.tsx`

### Construction Method
**Hybrid — mostly procedural Three.js box/cylinder/plane/dodecahedron primitives + 4 GLB props (`shrub.glb`, `suv-luxury.glb`, `coffee-table.glb`, `lamp.glb`).**
Units are **arbitrary scene units (roughly `1 unit ≈ 1 metre`)** — *not* converted from feet or linked to `backend/app/services/floorplan_engine.py`.

### Complete Object, Floor & Dimension Inventory

| Layer / Group | Object | Geometry | Dimensions `[W, H, D]` / Args | Position `[x, y, z]` | Reveal Window (`smoothstep` on `p`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Terrain | Ground plane | `planeGeometry` | `[190, 190]` | `[0, -0.04, 0]` | Always visible |
| Terrain | Lawn pad | `planeGeometry` | `[20.4, 19.4]` | `[0, 0.0, 0.5]` | Always visible |
| Terrain | Granite driveway | `planeGeometry` | `[4.4, 9.6]` | `[-4.5, 0.02, 5.2]` | Always visible |
| Terrain | 3× Plateau ridges | `cylinderGeometry` | `args=[0.72, 1.0, 1, 5]` scaled `[34,4,14]`, `[44,5.2,16]`, `[30,3.6,12]` | `[-26,1.8,-44]`, `[6,2.4,-54]`, `[34,1.5,-42]` | Always visible |
| Guides | Plot perimeter line | drei `<Line>` dashed | `[-10.2..10.2, 0.04, -9.2..10.2]` | World | Always visible |
| Guides | Setback line | drei `<Line>` solid | `[-8.0..8.0, 0.06, -6.0..6.2]` | World | Always visible |
| `pegGroupRef` | 4× Survey pegs | `boxGeometry` | `[0.18, 0.5, 0.18]` | `[±10.2, 0.25, 10.2/-9.2]` | Visible `p < 0.30` |
| `compoundRef` | Rear wall | `boxGeometry` | `[20.4, 1.3, 0.26]` | `[0, 0.65, -9.1]` | `0.05 → 0.18` |
| `compoundRef` | Left & right walls | `boxGeometry` | `[0.26, 1.3, 19.4]` | `[±10.1, 0.65, 0.5]` | `0.05 → 0.18` |
| `compoundRef` | Front wall (right / left of gate) | `boxGeometry` | `[12.6, 1.16, 0.26]` / `[3.4, 1.16, 0.26]` | `[3.8, 0.58, 10.1]` / `[-8.4, 0.58, 10.1]` | `0.05 → 0.18` |
| `compoundRef` | 2× Gate pillars | `boxGeometry` | `[0.48, 1.56, 0.48]` | `[-6.7, 0.78, 10.1]`, `[-2.4, 0.78, 10.1]` | `0.05 → 0.18` |
| Landscaping | 3× `CourtyardTree` | `cylinder` trunk + 3× `dodecahedron` | Scales `0.95`, `1.08`, `1.12` | `[7.8,0,5.2]`, `[-8.2,0,-4.6]`, `[8.1,0,-6.2]` | Always visible |
| Landscaping | 3× `shrub.glb` | GLB (`3,500 tris` each) | Normalized maxDim `1.6`, `1.5`, `1.4` | `[6.2,0,7.6]`, `[-8.0,0,7.2]`, `[8.2,0,0.6]` | Always visible |
| `plinthRef` | Main plinth | `boxGeometry` | `[12.8, 0.36, 8.6]` | `[0.4, 0.18, -0.3]` | `0.08 → 0.20` |
| `plinthRef` | Front entry steps | `boxGeometry` | `[2.8, 0.18, 0.8]` | `[-0.9, 0.09, 4.35]` | `0.08 → 0.20` |
| `groundRef` (`y=0.36`) | Interior travertine floor | `boxGeometry` | `[10.0, 0.04, 7.8]` | `[1.4, 0.02, -0.3]` | `0.14 → 0.30` |
| `groundRef` | 2× Carport columns | `boxGeometry` | `[0.32, 2.76, 0.32]` | `[-5.75, 1.38, 3.65]` & `[-5.75, 1.38, -3.95]` | `0.14 → 0.30` |
| `groundRef` | `suv-luxury.glb` | GLB (`2,086 tris`) | Normalized maxDim `3.7` | `[-4.5, 0.02, 0.1]` | `0.14 → 0.30` |
| `groundRef` | Back wall (teak) | `boxGeometry` | `[10.4, 2.76, 0.3]` | `[1.6, 1.38, -4.05]` | `0.14 → 0.30` |
| `groundRef` | Right wall (plaster) | `boxGeometry` | `[0.32, 2.76, 7.8]` | `[6.55, 1.38, -0.3]` | `0.14 → 0.30` |
| `groundRef` | Left carport divider wall | `boxGeometry` | `[0.3, 2.76, 7.8]` | `[-2.9, 1.38, -0.3]` | `0.14 → 0.30` |
| `groundRef` | Front pier (carport–door) | `boxGeometry` | `[1.2, 2.76, 0.32]` | `[-2.25, 1.38, 3.5]` | `0.14 → 0.30` |
| `groundRef` | Double-leaf teak main door + 2 brass pulls | `boxGeometry` | `[1.5, 2.36, 0.14]` | `[-0.9, 1.18, 3.5]` | `0.14 → 0.30` |
| `groundRef` | Door header | `boxGeometry` | `[1.55, 0.4, 0.32]` | `[-0.9, 2.56, 3.5]` | `0.14 → 0.30` |
| `groundRef` | Front right masonry pier | `boxGeometry` | `[1.9, 2.76, 0.32]` | `[5.65, 1.38, 3.5]` | `0.14 → 0.30` |
| `groundRef` | Lintel over French doors | `boxGeometry` | `[4.95, 0.36, 0.32]` | `[2.25, 2.58, 3.5]` | `0.14 → 0.30` |
| `groundRef` | **Living room French doors (3-pane, `seeThrough`)** | `ResidentialWindow` (frame + mullions + transparent `planeGeometry`) | `[4.6, 2.34, 0.22]` | `[2.25, 1.2, 3.52]` | `0.14 → 0.30` |
| `groundRef` | Side dining window (2-pane, opaque glow) | `ResidentialWindow` | `[2.6, 1.6, 0.22]` | `[6.72, 1.45, -1.2]` rotY `π/2` | `0.14 → 0.30` |
| `groundRef` | L-sectional sofa (2 boxes) | `boxGeometry` | `[2.8,0.56,0.95]` & `[0.92,0.56,1.9]` | `[1.4,0.32,-1.4]` & `[0.35,0.32,-0.4]` | `0.14 → 0.30` |
| `groundRef` | Living rug | `planeGeometry` | `[3.4, 2.6]` | `[1.5, 0.045, -0.4]` | `0.14 → 0.30` |
| `groundRef` | Floating staircase (8 treads) | 8× `boxGeometry` | `[1.25, 0.08, 0.34]` each | `[5.2, 0.2 + i*0.28, -2.2 + i*0.36]` | `0.14 → 0.30` |
| `groundRef` | `coffee-table.glb` | GLB (`220 tris`) | Normalized maxDim `1.4` | `[1.6, 0.05, -0.25]` | `0.14 → 0.30` |
| `groundRef` | `lamp.glb` (pendant, ceiling-hung) | GLB (`3,800 tris`) | Normalized maxDim `1.42` | `[1.6, 1.28, -0.25]` | `0.14 → 0.30` |
| `firstSlabRef` | First floor slab + teak soffit | `boxGeometry` | `[13.2, 0.34, 9.6]` / `[12.8, 0.06, 9.2]` | `[0.4, 3.12, 0.4]` (lifts `1.8→3.12`) | `0.22 → 0.36` |
| `firstSlabRef` | Glass balcony balustrade + teak rail | `boxGeometry` | `[8.4, 0.96, 0.04]` / `[8.5, 0.06, 0.09]` | local `[1.8, 0.65/1.15, 4.58]` | `0.22 → 0.36` |
| `upperRef` (`y=3.29`) | **Solid enclosed box** (no interior rooms!) | `boxGeometry` | `[11.8, 2.8, 7.2]` | local `[0, 1.4, 0]` (world `[0.4, 4.69, -0.5]`) | `0.28 → 0.44` |
| `upperRef` | Travertine accent cladding | `boxGeometry` | `[3.4, 2.8, 0.12]` | local `[-4.2, 1.4, 3.63]` | `0.28 → 0.44` |
| `upperRef` | 4× Bedroom windows (opaque emissive planes) | `ResidentialWindow` | `[2.1,1.95]`, `[3.2,2.25]`, `[2.1,1.85]`, `[2.2,1.65]` | Front & right exterior faces | `0.28 → 0.44` |
| `upperRef` | 8× Vertical teak louver slats | `boxGeometry` | `[0.06, 2.8, 0.14]` | local `[-2.15 + i*0.22, 1.4, 3.74]` | `0.28 → 0.44` |
| `roofRef` | Roof canopy + teak soffit + 2 parapets + Mumty | `boxGeometry` | Canopy `[13.2,0.28,9.2]`; Mumty `[2.9,1.85,3.0]` | `[0.4, 6.22, -0.1]` (drops `7.9→6.22`) | `0.34 → 0.48` |
| `solarRef` | 4× Rooftop solar panels | `boxGeometry` | `[1.25, 0.05, 2.1]` rotX `-0.22` | `[-2.2 + i*1.45, 6.56, -1.2]` | `0.42 → 0.56` |

**Rooms inside `HeroScene3D.tsx`:** Only **1 combined hollow ground-floor space** (living/foyer/staircase). There are **no interior partition walls** separating foyer, kitchen, dining, bedrooms, or bathrooms. **First floor (`upperRef`) is a solid closed box** with zero interior.

### Camera Pass-Through Feasibility
- **CAN pass through cleanly:**
  - Open driveway gap between gate pillars (`x: -6.7` to `-2.4`, `z: 10.1`) — no gate leaf exists.
  - **Living room 3-pane French doors** (`x: -0.05` to `4.55`, `y: 0.36` to `2.70`, `z: 3.52`) — transparent `planeGeometry` with `depthWrite={false}` *(note: visually passes right through static vertical mullions/glass; doors do NOT slide open)*.
  - Carport opening (open front & sides).
- **CANNOT pass through cleanly (would clip solid meshes):**
  - **Double-leaf Burma teak main door** (`[-0.9, 1.18, 3.5]`) — static closed solid box, no hinge/open animation.
  - **All exterior ground-floor walls** (back, right, carport divider, front piers) — solid closed boxes.
  - **All first-floor windows & balcony door** — opaque emissive planes pasted *in front* of a **solid closed `upperRef` box**.
  - **Wooden floating staircase** (`x: 5.2`) — **no stairwell cutout hole** in `firstSlabRef` (`[13.2, 0.34, 9.6]` solid slab); ascending the stairs would pass straight through solid ceiling slab and into the solid `upperRef` box.
  - **Mumty headroom** — solid box on roof, no stair connection or terrace door.

---

## 4. CAMERA AND SCROLL

No GSAP, no Lenis, no Framer Motion are currently active for camera movement. **Native browser `window.scrollY`** writes a normalized `[0, 1]` scalar into a mutable React ref (`progressRef`). R3F's `useFrame` applies **exponential damping (`dt * 6.5`)** and samples two `THREE.CatmullRomCurve3` splines (`tension: 0.5`, `"catmullrom"`, non-closed).

- **Pinned scroll height:** `420vh` (`h-[420vh]`) — roughly `2,304 px` scroll travel on a `720 px`-tall viewport.
- **FOV:** `44` (`near: 0.1`, `far: 130`).
- **Chapter text anchor offsets (`at`):** `0.00` (Plot), `0.30` (Form), `0.56` (Loggia), `0.80` (Interior); inset card shrink starts at `p > 0.88`.
- **Pointer parallax:** `camera.x += pointer.x * 0.4`, `camera.y -= pointer.y * 0.18`.

### Full Code — Scroll Driver (`frontend/src/components/landing/CinematicHero.tsx`, lines 77–139)

```ts
  useEffect(() => {
    const update = () => {
      const el = sectionRef.current;
      if (!el) return;
      const max = Math.max(1, el.offsetHeight - window.innerHeight);
      const p = Math.max(0, Math.min(1, (window.scrollY - el.offsetTop) / max));
      progressRef.current = p;

      // Active chapter
      let activeIdx = 0;
      for (let i = 0; i < CHAPTERS.length; i++) {
        if (Math.abs(p - CHAPTERS[i].at) < Math.abs(p - CHAPTERS[activeIdx].at)) {
          activeIdx = i;
        }
      }

      // Final gentle rounded-frame pullback (pure GPU scale, zero clip-path rasterization)
      const insetT = Math.max(0, Math.min(1, (p - 0.88) / 0.12));
      if (frameRef.current) {
        const sc = 1 - insetT * 0.085;
        frameRef.current.style.transform = `scale(${sc.toFixed(4)})`;
        frameRef.current.style.borderRadius = insetT > 0.01 ? `${(insetT * 20).toFixed(0)}px` : "0px";
      }

      // Crisp non-overlapping chapter typography reveals
      textRefs.current.forEach((node, i) => {
        if (!node) return;
        const dist = Math.abs(p - CHAPTERS[i].at);
        const op = insetT > 0.2 ? 0 : Math.max(0, Math.min(1, 1.2 - dist * 8.2));
        const ty = (p - CHAPTERS[i].at) * -90;
        node.style.opacity = op.toFixed(2);
        node.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0)`;
      });

      // Final CTA overlay
      if (ctaRef.current) {
        const ctaOp = Math.max(0, (insetT - 0.2) / 0.8);
        ctaRef.current.style.opacity = ctaOp.toFixed(2);
        ctaRef.current.style.pointerEvents = ctaOp > 0.35 ? "auto" : "none";
      }

      if (kickerRef.current) kickerRef.current.textContent = CHAPTERS[activeIdx].kicker;
      if (timecodeRef.current) timecodeRef.current.textContent = formatTimecode(p);
      if (statusRef.current) {
        statusRef.current.textContent =
          p < 0.05 ? "SCROLL TO FLY INSIDE ↓" : `${Math.round(p * 100)}% · CAMERA DOLLY`;
      }
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${Math.max(0.02, p).toFixed(4)})`;
      }
      railRefs.current.forEach((btn, i) => {
        if (btn) btn.style.opacity = i === activeIdx ? "1" : "0.42";
      });
      railLineRefs.current.forEach((line, i) => {
        if (!line) return;
        line.style.width = i === activeIdx ? "26px" : "10px";
        line.style.backgroundColor = i === activeIdx ? "#D9A86C" : "rgba(244,241,235,0.4)";
      });
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
```

### Full Code — Camera Curves, Damping & Timeline (`frontend/src/components/landing/HeroScene3D.tsx`, lines 183–315)

```ts
  // One unbroken residential arrival path:
  // Surveyed Plot → Rising G+1 Villa → Living Room Terrace Approach → Inside Living Room → Clean Exit → Twilight Blue-Hour Villa Hero
  const { camCurve, lookCurve } = useMemo(() => {
    const cam = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0.0, 2.8, 22.8),   // 0.00 Establishing wide across surveyed plot
        new THREE.Vector3(10.8, 4.4, 16.5),  // 0.25 Sweeping 3/4 orbit as compound & villa rise
        new THREE.Vector3(3.4, 2.1, 10.8),   // 0.46 Approaching front veranda & living room doors
        new THREE.Vector3(1.6, 1.85, 4.6),   // 0.60 Gliding straight into the furnished living room
        new THREE.Vector3(0.8, 1.75, 2.0),   // 0.72 Inside serene living room looking at teak wall & stairs
        new THREE.Vector3(2.8, 2.0, 9.6),    // 0.85 Clean exit out front veranda
        new THREE.Vector3(11.6, 4.6, 16.2),  // 1.00 Full G+1 residential villa hero in twilight blue hour
      ],
      false,
      "catmullrom",
      0.5
    );
    const look = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, 1.4, 0),
        new THREE.Vector3(0, 2.6, 0),
        new THREE.Vector3(1.4, 1.9, 1.5),
        new THREE.Vector3(1.4, 1.65, -1.6),
        new THREE.Vector3(1.2, 1.6, -3.5),
        new THREE.Vector3(0.5, 2.4, -0.5),
        new THREE.Vector3(0, 2.6, 0),
      ],
      false,
      "catmullrom",
      0.5
    );
    return { camCurve: cam, lookCurve: look };
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    smoothed.current += (progressRef.current - smoothed.current) * Math.min(1, dt * 6.5);
    const p = smoothed.current;

    camCurve.getPointAt(Math.max(0, Math.min(1, p)), tmpCam);
    lookCurve.getPointAt(Math.max(0, Math.min(1, p)), tmpLook);
    camera.position.set(
      tmpCam.x + pointer.current.x * 0.4,
      tmpCam.y - pointer.current.y * 0.18,
      tmpCam.z
    );
    camera.lookAt(tmpLook);
    ...
    // Staged residential construction sequence rising smoothly from the surveyed plot
    const tCompound = smoothstep(0.05, 0.18, p);
    const tPlinth = smoothstep(0.08, 0.20, p);
    const tGround = smoothstep(0.14, 0.30, p);
    const tSlab1 = smoothstep(0.22, 0.36, p);
    const tUpper = smoothstep(0.28, 0.44, p);
    const tRoof = smoothstep(0.34, 0.48, p);
    const tSolar = smoothstep(0.42, 0.56, p);
```

---

## 5. ASSETS

All binaries inspected directly via Python `struct`/GLB JSON parser and Pillow; licenses verified from `brickpilot-ref/public/interior-assets/ATTRIBUTION.txt`, `brickpilot-ref/public/exterior-assets/free-cars/SOURCE.md`, `brickpilot-ref/public/exterior-assets/photo/CREDITS.md`, `brickpilot-ref/public/exterior-assets/photo/motion-vegetation-manifest.json`, `brickpilot-ref/public/materials/water/sources.json`, and `brickpilot-ref/blender/assets/LICENSES.md`.

### 3D Models (`frontend/public/assets/models/`)

| Path | Size | Triangles | Vertices | Embedded Textures | Compression / Extensions | Source | Licence |
| :--- | ---: | ---: | ---: | ---: | :--- | :--- | :--- |
| `models/coffee-table.glb` | 11.1 KB | 220 | 292 | 0 | None (uncompressed); `KHR_materials_specular`, `KHR_materials_ior` | nikitron / SweetHome3D | CC-BY-3.0 |
| `models/dining-table.glb` | 49.6 KB | 396 | 864 | 1 | None (uncompressed) | Jay-Artist / SweetHome3D | CC-BY-3.0 |
| `models/kitchen-base.glb` | 26.6 KB | 984 | 749 | 0 | None (uncompressed); `KHR_materials_specular`, `KHR_materials_ior` | Jay-Artist / SweetHome3D | CC-BY-3.0 |
| `models/lamp.glb` | 74.2 KB | 3,800 | 1,985 | 0 | None (uncompressed); `KHR_materials_specular`, `KHR_materials_ior` | Jay-Artist / SweetHome3D | CC-BY-3.0 |
| `models/sedan.glb` | 125.1 KB | 2,032 | 3,192 | 1 | None (uncompressed); `KHR_materials_clearcoat` | Kenney Car Kit 3.1 | CC0-1.0 |
| `models/shrub.glb` | 145.8 KB | 3,500 | 3,966 | 0 | None (uncompressed) | Poly Haven `shrub_04` (from `garden-shrub-motion.glb`) | CC0-1.0 |
| `models/suv-luxury.glb` | 128.9 KB | 2,086 | 3,304 | 1 | None (uncompressed); `KHR_materials_clearcoat` | Kenney Car Kit 3.1 | CC0-1.0 |
| `models/wardrobe.glb` | 75.5 KB | 1,564 | 1,403 | 1 | None (uncompressed); `KHR_materials_specular`, `KHR_materials_ior` | SirOccor / SweetHome3D | CC-BY-3.0 |

*(Note: Draco/meshopt compression is **MISSING** on all GLBs. Total CC-BY-3.0 attribution notice is NOT yet surfaced in `frontend/` UI.)*

### Textures (`frontend/public/assets/textures/`)

All converted from `brickpilot-ref` JPGs to **lossy WebP (q=82)**. **AO maps: MISSING across all materials.**

| Path | Size | Resolution | Map Type Present | Source | Licence |
| :--- | ---: | :--- | :--- | :--- | :--- |
| `textures/travertine.webp` | 85.6 KB | 1024×1024 | Albedo only | ambientCG `Travertine009` | CC0-1.0 |
| `textures/white_plaster.webp` | 286.2 KB | 1024×1024 | Albedo only | Poly Haven `white_plaster_02` | CC0-1.0 |
| `textures/lime_plaster.webp` | 313.7 KB | 1024×1024 | Albedo only | Poly Haven `rough_plaster_03` | CC0-1.0 |
| `textures/exposed_concrete.webp` | 36.1 KB | 1024×1024 | Albedo only | Poly Haven `concrete_wall_005` | CC0-1.0 |
| `textures/concrete_normal.webp` | 60.9 KB | **1024×512** *(non-square)* | Normal (GL) | ambientCG `Concrete034` | CC0-1.0 |
| `textures/concrete_roughness.webp` | 22.3 KB | **1024×512** *(non-square)* | Roughness | ambientCG `Concrete034` | CC0-1.0 |
| `textures/teak_wood.webp` | 71.8 KB | 1024×1024 | Albedo only | Poly Haven `teak_veneer` | CC0-1.0 |
| `textures/dark_wood.webp` | 127.7 KB | 1024×1024 | Albedo only | Poly Haven `dark_wood` | CC0-1.0 |
| `textures/floor_tiles_02.webp` | 70.4 KB | 1024×1024 | Albedo only | Poly Haven `floor_tiles_02` | CC0-1.0 |
| `textures/granite_paving.webp` | 313.2 KB | 1024×1024 | Albedo only | Poly Haven `granite_tile_03` | CC0-1.0 |
| `textures/grass.webp` | 202.7 KB | 1024×1024 | Albedo only | Poly Haven `grass_ground` | CC0-1.0 |
| `textures/gravel.webp` | 424.4 KB | 1024×1024 | Albedo only | Poly Haven `gravel_floor_02` | CC0-1.0 |
| `textures/grey_stone.webp` | 101.0 KB | 1024×1024 | Albedo only | Poly Haven `stone_tile_wall` | CC0-1.0 |
| `textures/sandstone.webp` | 251.0 KB | 1024×1024 | Albedo only | Poly Haven `sandstone_blocks_05` | CC0-1.0 |
| `textures/terracotta_tile.webp` | 187.8 KB | 1024×1024 | Albedo only | Poly Haven `clay_roof_tiles_02` | CC0-1.0 |

*(Note: `HeroScene3D.tsx` uses **ONLY albedo maps** — zero normal, zero roughness, zero AO maps. `Model3DViewer.tsx` applies `concrete_normal.webp` and `concrete_roughness.webp` only on walls, mismatched with `white_plaster.webp` albedo.)*

### 2D Editorial Plates (`frontend/public/assets/{hero,typologies,showcase}/`)

| Path | Size | Resolution | Source | Licence |
| :--- | ---: | :--- | :--- | :--- |
| `hero/hero-01-plot.webp` | 216.3 KB | 1344×756 | Generated via session `image-generator` | Project-generated |
| `hero/hero-03-loggia.webp` | 106.0 KB | 1344×756 | Generated via session `image-generator` | Project-generated |
| `hero/hero-04-interior.webp` | 124.4 KB | 1344×756 | Generated via session `image-generator` | Project-generated |
| `hero/elevation-plate.webp` | 39.4 KB | 1344×756 | Generated via session `image-generator` | Project-generated |
| `typologies/bungalow.webp` | 243.8 KB | 1152×864 | Generated via session `image-generator` | Project-generated |
| `typologies/joint-family.webp` | 172.7 KB | 1152×864 | Generated via session `image-generator` | Project-generated |
| `typologies/farmhouse.webp` | 297.4 KB | 1152×864 | Generated via session `image-generator` | Project-generated |
| `showcase/06-validated-2d-plan.webp` | 53.3 KB | 1440×900 | Copied from `brickpilot-ref/public/showcase/` | Project repo asset |
| `showcase/08-3d-exterior.webp` | 52.6 KB | 1440×900 | Copied from `brickpilot-ref/public/showcase/` | Project repo asset |
| `showcase/10-3d-cutaway.webp` | 41.5 KB | 1440×900 | Copied from `brickpilot-ref/public/showcase/` | Project repo asset |
| `showcase/11-exploded-view.webp` | 39.4 KB | 1440×900 | Copied from `brickpilot-ref/public/showcase/` | Project repo asset |

### HDRIs

- **In `frontend/`:** **MISSING** (uses procedural drei `<Environment>` + 2 `<Lightformer>` rects/rings instead).
- **Available unused inside `brickpilot-ref/public/exterior-assets/photo/`:**
  - `industrial_sunset_puresky-environment.hdr` — `4,242.8 KB` (Poly Haven, CC0-1.0)
  - `suburban_field_01-environment.hdr` — `6,326.0 KB` (Poly Haven, CC0-1.0)

*(Also available unused in `brickpilot-ref/public/exterior-assets/photo/`: `garden-tree-motion.glb` (`1,185 KB`, Poly Haven `tree_small_02`, 10K tri budget, CC0-1.0), plus `painted_plaster_wall-nor_gl.jpg` / `Rough.jpg`, `lawn-nor_gl.jpg` / `Rough.jpg`, and `concrete_floor_02-nor_gl.jpg` / `Rough.jpg`!)*

---

## 6. RENDERING

### Landing Hero (`frontend/src/components/landing/HeroScene3D.tsx`)

- **Color space:** `THREE.SRGBColorSpace` on all 5 textures; Three.js default linear working space.
- **Tone mapping:** `THREE.ACESFilmicToneMapping`, `toneMappingExposure: 1.04`.
- **DPR:** `[1, 1.75]`, `antialias: true`, `powerPreference: "high-performance"`.
- **Shadows:** `<Canvas shadows>` (Three.js PCFSoftShadowMap default), 1 shadow-casting `directionalLight` at `1024×1024`, ortho bounds `±20`, `shadow-bias: -0.0005`.
- **Reflections / Environment:** Procedural `<Environment resolution={128} frames={1} environmentIntensity={0.72}>` with 2 `<Lightformer>`s. **No real HDRI, no `MeshReflectorMaterial`, no planar reflections, no PMREM sky map.**
- **Fog:** Linear `THREE.Fog` (`near: 20`, `far: 72`), color lerped Golden `#E5C7A5` → Dusk `#8B95A8` → Blue Hour `#364D69`.
- **Post-processing:** **MISSING** (no Bloom, no SSAO/N8AO, no DepthOfField, no Vignette, no ChromaticAberration).

```tsx
      <color attach="background" args={["#E5C7A5"]} />
      <fog attach="fog" args={["#E5C7A5", 20, 72]} />

      <Environment resolution={128} frames={1} environmentIntensity={0.72}>
        <Lightformer
          form="rect"
          intensity={2.4}
          position={[0, 14, 12]}
          rotation={[Math.PI / 2.5, 0, 0]}
          scale={[26, 12, 1]}
          color="#FFE5C2"
        />
        <Lightformer form="ring" intensity={0.95} position={[-12, 6, -12]} scale={14} color="#7DA0C4" />
      </Environment>

      <hemisphereLight ref={hemiRef} args={["#FFEBD2", "#837665", 1.1]} />
      <directionalLight
        ref={sunRef}
        position={[18, 10, 15]}
        intensity={2.2}
        color="#FFD59E"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-bias={-0.0005}
      />
```

```tsx
        <Canvas
          shadows
          dpr={[1, 1.75]}
          gl={{
            antialias: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.04,
          }}
          camera={{ position: [0.0, 2.8, 22.8], fov: 44, near: 0.1, far: 130 }}
        >
```

### Studio 3D Viewer (`frontend/src/components/studio/Model3DViewer.tsx`)

- **Tone mapping:** `THREE.ACESFilmicToneMapping`, `exposure: 1.15` (evening) / `1.0` (day/golden).
- **DPR:** `[1, 2]`, `antialias: true`.
- **Lights:** `hemisphereLight`, `ambientLight`, 1 `directionalLight` (`2048×2048` shadow map, bounds `±22`, `shadow-bias: -0.0004`), plus per-living/dining-room `pointLight` in `golden`/`evening`.
- **Environment:** `<Environment resolution={256} frames={1}>` with 2 `<Lightformer>`s + `<Sky>` (non-evening) + `<ContactShadows>` + `OrbitControls` + linear `fog` (`38–95`).
- **Post-processing:** **MISSING**.

---

## 7. PERFORMANCE

Measured on local production build (`next start -p 3100`, served over loopback) + static binary calculation:

| Metric | Desktop (`1536×720`, DPR `1.25`) | Mobile (`375×812`) | How Measured |
| :--- | :--- | :--- | :--- |
| **Live FPS** | **UNKNOWN** *(Chrome DevTools background-tab `rAF` throttled to `1 Hz` / `1002.7 ms`)* | **UNKNOWN** *(background-tab throttled + screenshot call timed out)* | `requestAnimationFrame` delta loop in DevTools |
| **Draw calls** | **UNKNOWN** *(not exposed directly via `gl.info` from DOM; estimated **~105–130** from scene mesh count + 4 GLB multi-prim scenes + 2 `shadowMap` passes)* | **UNKNOWN** | Code count (static estimate) |
| **GLB Triangles (Hero)** | **16,606 tris** (`3×3500` shrubs + `2086` SUV + `220` coffee-table + `3800` lamp) | Same (16,606 tris) | Exact GLB binary JSON header parse |
| **Procedural Triangles (Hero)** | **~1,500–2,000 tris** (boxes, cylinders, planes, dodecahedra, `<Line>`) | Same | Static code count |
| **Hero Texture Memory (VRAM)** | **~26.66 MB** uncompressed RGBA8 w/ mipmaps (`5 × 1024×1024 × 4 B × 1.333`) + `128×128` PMREM + `1024×1024` shadow map | Same (**~27 MB+**) | Calculated from texture dimensions |
| **JS Heap Used / Total** | `32 MB / 34 MB` | **UNKNOWN** | `performance.memory` in Chrome |
| **Canvas Buffer Size** | `1750 × 823` px (CSS `1400 × 659`) | **UNKNOWN** | DOM `canvas.width/height` |
| **Total Hero Assets on Disk** | `4.47 MB` total `frontend/public/assets/` (`~368.6 KB` unique hero GLBs + `~960.5 KB` unique hero WebP textures) | Same | Filesystem + GLB/WebP inspection |
| **Initial Page Transfer / Resources** | `401 KB` transfer (`1,069 KB` encoded body), `46` resources *(cached reload hits for GLBs/textures reported `0 KB` transfer)* | **UNKNOWN** | `PerformanceNavigationTiming` + `resource` entries |
| **DOMContentLoaded / Load** | `5,031 ms` / `5,517 ms` *(local Next.js + DevTools attached, `GLB` fetch durations: `6–36 ms`)* | **UNKNOWN** | `PerformanceNavigationTiming` |

*(No GPU frame-time profiling / Lighthouse / real-device mobile benchmark has been run yet; report any live target FPS as `UNKNOWN` until measured in a foreground browser window.)*

---

## 8. DUPLICATION

**`HeroScene3D.tsx` and `Model3DViewer.tsx` are COMPLETELY SEPARATE implementations — ZERO shared 3D geometry, materials, lights, or scene components.**

- **`HeroScene3D.tsx` (landing `/`):** Hardcoded procedural G+1 Indian villa with custom `ResidentialWindow`, `CourtyardTree`, `SoftProp`, `useTex`, compound wall, driveway, stair treads, roof mumty, solar panels, and spline camera.
- **`Model3DViewer.tsx` (`/projects/[id]?tab=3d`):** Data-driven builder looping over `floorPlan.rooms` from FastAPI (`backend/app/services/floorplan_engine.py`) with `ArchitecturalRoom`, `GLBProp`, `usePBRTexture`, `MEP3DOverlay`, `Explode`, `Cutaway`, `Solar Azimuth`, and `OrbitControls`.
- **What IS shared:** `WebGLErrorBoundary.tsx` and the static files under `frontend/public/assets/{models,textures}/`.
- **What would break if you edit `HeroScene3D.tsx`:** **Nothing** in `/projects/[id]`, `/dashboard`, or backend APIs breaks — it is completely isolated to `CinematicHero.tsx`. Note: changing `frontend/public/assets/models/*.glb` or `textures/*.webp` paths or orientations *would* affect both `HeroScene3D.tsx` and `Model3DViewer.tsx` (and `MaterialStudio.tsx` texture swatches).

---

## 9. PROBLEMS (Why It Currently Looks Fake)

Every issue below is verified from the source files and captured screenshots in `/audit-screenshots`:

1. **Toy-like low-poly trees (`HeroScene3D.tsx`, `CourtyardTree`)** — Built from a bare `cylinderGeometry` trunk and 3 flat `dodecahedronGeometry` blobs (`detail = 0`). Meanwhile, a real 10K-tri textured Poly Haven tree (`garden-tree-motion.glb`) is already sitting unused in `brickpilot-ref/public/exterior-assets/photo/`.
2. **Flat polygonal desert plateaus (`HeroScene3D.tsx`, `hillPositions`)** — 3 stretched 5-sided `cylinderGeometry` shapes fading into uniform solid fog color (`#E5C7A5` → `#364D69`), with no sky dome gradient, clouds, sun disc, stars, or real distant urban/foliage horizon.
3. **Missing PBR maps (no normal, roughness, AO, or bump) (`HeroScene3D.tsx`)** — Every surface uses a single flat albedo WebP with a constant scalar `roughness`, so travertine, teak, plaster, grass, and granite catch light uniformly with zero micro-relief, specular breakup, or contact darkening at wall-to-floor seams.
4. **Mismatched normal/roughness maps (`Model3DViewer.tsx`)** — Uses `concrete_normal.webp` / `concrete_roughness.webp` (`1024×512`, non-square, from `Concrete034`) on top of `white_plaster.webp` (`1024×1024`, from `white_plaster_02`).
5. **No real HDRI or IBL reflections (`HeroScene3D.tsx`, `Model3DViewer.tsx`)** — 2 flat `<Lightformer>` shapes provide minimal specular reflection. Real glass, brass door pulls, solar panels, and travertine floors look flat/matte compared to the two unused CC0 HDRIs already inside `brickpilot-ref/public/exterior-assets/photo/`.
6. **Zero post-processing (`frontend/package.json`, `HeroScene3D.tsx`)** — No SSAO/N8AO (so corners and plinth reveals lack contact shadows/ambient occlusion), no subtle Bloom on warm interior lamps/windows, and no atmospheric color grading.
7. **Opaque solid yellow rectangle windows on upper floor & dining side (`HeroScene3D.tsx`, `ResidentialWindow`)** — All windows except the living room French doors render flat opaque emissive orange-beige planes pasted in front of a **solid closed box (`upperRef`)**, with no curtains, glass reflection, interior depth, or parallax room boxes behind them.
8. **Empty/blocky ground-floor interior (`HeroScene3D.tsx`)** — Sofa is two plain untextured rectangular boxes (`roughness: 0.92`) with no cushions, pillows, seams, or fabric weave; no dining table, artwork, TV console, curtains, ceiling coves/downlights, or baseboards/skirting. Staircase floats with zero stringer/railing and terminates straight into a solid concrete ceiling slab with no opening.
9. **Static closed doors & instant construction scaling (`HeroScene3D.tsx`)** — The villa "builds" via crude `scale.y` stretching (making textures visibly squash/stretch during `0.05–0.44`), and the camera passes straight through closed glass mullions rather than sliding doors opening.
10. **No real exterior grounding / ambient shadows (`HeroScene3D.tsx`)** — Missing `<ContactShadows>` or baked AO around the compound wall base, tree trunks, SUV tires, and entry steps. Also missing front sliding gate leaf (empty opening between pillars).
11. **Missing GLB compression & CC-BY attribution (`frontend/public/assets/models/`)** — All GLBs are raw uncompressed binaries, and CC-BY-3.0 credits for SweetHome3D models (`coffee-table`, `dining-table`, `kitchen-base`, `lamp`, `wardrobe`) are not displayed in the `frontend/` UI.
12. **Flat hero inset morph at `96%` (`CinematicHero.tsx`, `audit-screenshots/05-hero-twilight-96pct.jpg`)** — Right matte charcoal border appears slightly wider than left during scaling because the WebGL canvas right edge and centered wrapper transform sit slightly off during resize/scroll transitions.

---

## 10. SCREENSHOTS

Saved in `d:\project\Formstead\audit-screenshots\` (12 JPG captures covering every beat and section):

1. `01-hero-plot-00pct.jpg` (`133.6 KB`) — Hero `0%`: golden-hour surveyed 3D plot, pegs, setback lines, Deccan plateaus
2. `02-hero-rising-30pct.jpg` (`154.3 KB`) — Hero `30%`: G+1 villa constructing out of ground
3. `03-hero-veranda-46pct.jpg` (`201.2 KB`) — Hero `46%`: front veranda arrival *(note: captured right before `seeThrough` glass patch was rebuilt; `05-hero-twilight-96pct.jpg` shows final `seeThrough` glass)*
4. `04-hero-interior-64pct.jpg` (`160.6 KB`) — Hero `64%`: inside living room (ceiling pendant lamp, sofa, coffee table, staircase)
5. `05-hero-twilight-96pct.jpg` (`172.6 KB`) — Hero `96%`: final twilight blue-hour G+1 villa pullback with see-through French doors
6. `06-premise-unit-converter.jpg` (`188.5 KB`) — Premise manifesto + live Indian land unit converter (`PlotUnitBar`)
7. `07-before-after-shutter.jpg` (`242.9 KB`) — Draggable `PlotToVillaSlider` (`Raw Plot` ↔ `Built Villa`)
8. `08-marquee-blend-and-modules.jpg` (`111.6 KB`) — Outlined engineering marquee + gradient blend into Warm Alabaster
9. `09-module-showcase-reel.jpg` (`116.7 KB`) — `01–04` interactive Warm Alabaster module showcase (`ShowcaseReel`)
10. `10-typology-index.jpg` (`144.5 KB`) — Matte Charcoal `TypologyIndex` with sticky preview plate
11. `11-comparison-and-faq.jpg` (`140.4 KB`) — Traditional vs. Formstead comparison table & editorial FAQ
12. `12-dusk-finale-elevation.jpg` (`102.1 KB`) — Dusk Slate Blue finale with `elevation-plate.webp` drafting card

*(Desktop captures of `/projects/1?tab=3d`, `?tab=materials`, `?tab=boq` exist earlier in session logs but are outside the landing scroll sections listed above.)*

---

## 11. LIMITS

### Local Development Machine (measured via `Win32_VideoController` / `Win32_ComputerSystem` / `Win32_Processor`)
- **Primary Dedicated GPU:** `NVIDIA GeForce GTX 1650` (`4 GB VRAM`, Driver `32.0.15.7680`)
- **Integrated GPU:** `Intel(R) Iris(R) Xe Graphics` (`1 GB` reported AdapterRAM, Driver `31.0.101.4502`)
- **System RAM:** `7.79 GB`
- **CPU:** `11th Gen Intel(R) Core(TM) i5-11320H @ 3.20GHz` (`4 cores / 8 logical processors`)
- **OS:** Windows 10/11 (build `10.0.26200`)

### Hosting & Deployment
- **Git remote:** `https://github.com/khushipatil5906-netizen/Formstead.git` (`origin`)
- **`frontend/` hosting:** **UNKNOWN** (no `vercel.json`, `netlify.toml`, `Dockerfile`, or `render.yaml` inside `frontend/`; only `next.config.ts` exists)
- **`backend/` hosting:** **UNKNOWN** (SQLite local DB; no deploy manifest inside `backend/`)
- **`brickpilot-ref/` hosting manifests (reference subproject only):** `brickpilot-ref/vercel.json`, `brickpilot-ref/render.yaml`, `brickpilot-ref/Dockerfile`

### Local CLI Tools Available
- **Available:** `node` (`v22.24.0` via `fnm` default; system `v26.7.0` has a broken `npm@11.19.0` `minipass-sized` bug), `npx`, `python` (`3.12` with Pillow `13.0.0`, FastAPI, SQLAlchemy, ReportLab, pytest)
- **MISSING:** `blender`, `ffmpeg`, `gltf-transform`, `draco_encoder`, `magick` (ImageMagick)
- **Asset download capability:** Internet access exists on the host machine (and local CC0 HDRIs, PBR normal/roughness maps, `garden-tree-motion.glb`, and additional furniture GLBs like `sofa`, `armchair`, `bed`, `dining-chair`, `toilet`, `basin`, `fan` already exist locally inside `brickpilot-ref/public/`).

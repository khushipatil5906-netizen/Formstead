"""
Exact mathematical clearance / collision verifier for villa_shell.glb + camera_path.json.
Samples 500 points along the piecewise stop.t-remapped spline and computes 3D AABB distance
to every mesh (walls, closed doors, glass, stair railing, terrace railing, slabs),
ignoring MainDoor_* while open and TerraceDoor_* while open.

Run inside Blender:
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python scripts/villa/check_path_clearance.py
"""
import json, math, os, sys
import bpy
from mathutils import Vector

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
GLB = os.path.join(REPO, "frontend", "public", "assets", "villa", "villa_shell.glb")
JSON_PATH = os.path.join(REPO, "frontend", "public", "assets", "villa", "camera_path.json")

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=GLB)
with open(JSON_PATH, "r", encoding="utf-8") as f:
    meta = json.load(f)

stops = meta["stops"]
m0, m1 = meta["doors"]["mainDoorRange"]
t0, t1 = meta["doors"]["terraceDoorRange"]

def aabb_three(obj):
    # Blender world (x, y, z) -> Three.js (x, z, -y)
    corners = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    xs = [c.x for c in corners]
    ys = [c.z for c in corners]
    zs = [-c.y for c in corners]
    return (min(xs), max(xs), min(ys), max(ys), min(zs), max(zs))

def point_to_aabb(px, py, pz, b):
    dx = max(b[0] - px, 0.0, px - b[1])
    dy = max(b[2] - py, 0.0, py - b[3])
    dz = max(b[4] - pz, 0.0, pz - b[5])
    return math.sqrt(dx*dx + dy*dy + dz*dz)

def sample_piecewise_catmull(stops, p, key="pos"):
    n = len(stops)
    if p <= stops[0]["t"]:
        return stops[0][key]
    if p >= stops[-1]["t"]:
        return stops[-1][key]
    i = 0
    for idx in range(n - 1):
        if stops[idx]["t"] <= p <= stops[idx + 1]["t"]:
            i = idx
            break
    ta, tb = stops[i]["t"], stops[i + 1]["t"]
    k = (p - ta) / max(1e-6, tb - ta)
    # Smooth ease within segment (mirrors VillaWalkthrough.tsx)
    e = k * k * (3 - 2 * k)
    def g(j):
        j = max(0, min(n - 1, j))
        return stops[j][key]
    # Standard uniform-like Catmull-Rom with tight tension=0.18
    p0, p1, p2, p3 = g(i - 1), g(i), g(i + 1), g(i + 2)
    tau = 0.18
    out = []
    for c in range(3):
        m1v = tau * (p2[c] - p0[c])
        m2v = tau * (p3[c] - p1[c])
        e2, e3 = e * e, e * e * e
        val = (2*e3 - 3*e2 + 1)*p1[c] + (e3 - 2*e2 + e)*m1v + (-2*e3 + 3*e2)*p2[c] + (e3 - e2)*m2v
        out.append(val)
    return out

colliders = []
for obj in bpy.data.objects:
    if obj.type != "MESH":
        continue
    name = obj.name
    # Skip flat ground/driveway/pool deck/water floor checks from vertical camera clearance noise, keep ALL walls/doors/glass/slabs/stairs/railings/pergola!
    if name.startswith(("Plot_", "Driveway", "Entry_Path", "Pool_Deck", "Pool_Floor", "Pool_Water", "Pool_Wall", "GF_Plinth", "Entry_Step")):
        continue
    colliders.append((name, aabb_three(obj)))

min_clear = 999.0
worst = None
violations = []
stair_min = 999.0
terrace_min = 999.0

for step in range(501):
    p = step / 500.0
    pos = sample_piecewise_catmull(stops, p, "pos")
    px, py, pz = pos
    main_open = m0 <= p <= m1
    ter_open = t0 <= p <= t1
    for name, b in colliders:
        if main_open and name.startswith("MainDoor_"):
            continue
        if ter_open and name.startswith("TerraceDoor_"):
            continue
        d = point_to_aabb(px, py, pz, b)
        if d < min_clear:
            min_clear = d
            worst = (p, name, [round(v, 3) for v in pos], [round(v, 3) for v in b])
        if name.startswith("Stair_Rail") and d < stair_min:
            stair_min = d
        if name.startswith("Terrace_Glass") or name.startswith("Terrace_Rail"):
            if d < terrace_min:
                terrace_min = d
        if d < 0.35:
            violations.append((round(p, 3), name, round(d, 3), [round(v, 2) for v in pos]))

print(f"COLLIDERS_CHECKED={len(colliders)}")
print(f"MIN_CLEARANCE_M={min_clear:.3f} AT={worst}")
print(f"STAIR_RAIL_MIN_CLEAR_M={stair_min:.3f}")
print(f"TERRACE_RAIL_MIN_CLEAR_M={terrace_min:.3f}")
print(f"VIOLATIONS_LT_0_35M={len(violations)}")
seen = set()
for v in violations:
    key = (v[1], round(v[0], 1))
    if key not in seen:
        seen.add(key)
        print("  TIGHT:", v)

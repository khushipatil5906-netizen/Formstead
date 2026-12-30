"""
Pure-Python collision verifier against unmerged colliders.json + furniture_anchors.json + camera_path.json.
Runs in <0.2s (no Blender import needed!) and checks EVERY single solid obstacle AND every furniture footprint!
"""
import json, math, os

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
VILLA_DIR = os.path.join(REPO, "frontend", "public", "assets", "villa")

with open(os.path.join(VILLA_DIR, "camera_path.json"), "r", encoding="utf-8") as f:
    meta = json.load(f)
with open(os.path.join(VILLA_DIR, "colliders.json"), "r", encoding="utf-8") as f:
    colliders = json.load(f)
with open(os.path.join(VILLA_DIR, "furniture_anchors.json"), "r", encoding="utf-8") as f:
    anchors = json.load(f)

stops = meta["stops"]
m0, m1 = meta["doors"]["mainDoorRange"]
t0, t1 = meta["doors"]["terraceDoorRange"]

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
    e = k * k * (3 - 2 * k)
    def g(j):
        return stops[max(0, min(n - 1, j))][key]
    p0, p1, p2, p3 = g(i - 1), g(i), g(i + 1), g(i + 2)
    tau = 0.18
    out = []
    for c in range(3):
        m1v = tau * (p2[c] - p0[c])
        m2v = tau * (p3[c] - p1[c])
        e2, e3 = e * e, e * e * e
        out.append((2*e3 - 3*e2 + 1)*p1[c] + (e3 - 2*e2 + e)*m1v + (-2*e3 + 3*e2)*p2[c] + (e3 - e2)*m2v)
    return out

min_clear = 999.0
worst = None
violations = []
stair_min = terrace_min = car_min = prop_min = furn_min = 999.0
furn_worst = None

# Convert furniture anchors to AABBs (swap w/d if rotated ~90 deg)
furn_boxes = []
for a in anchors:
    x, y, z = a["pos"]
    w, h, d = a["size"]
    if abs(a["rotY"]) in (90, 270):
        w, d = d, w
    furn_boxes.append((a["name"], [x - w*0.5, x + w*0.5, y, y + h, z - d*0.5, z + d*0.5]))

for step in range(1001):
    p = step / 1000.0
    pos = sample_piecewise_catmull(stops, p, "pos")
    px, py, pz = pos
    main_open = m0 <= p <= m1
    ter_open = t0 <= p <= t1
    for c in colliders:
        name, b = c["name"], c["box"]
        if main_open and name.startswith("MainDoor_"):
            continue
        if ter_open and name.startswith("TerraceDoor_"):
            continue
        d = point_to_aabb(px, py, pz, b)
        if d < min_clear:
            min_clear = d
            worst = (round(p, 4), name, [round(v, 3) for v in pos], b)
        if name.startswith("Stair_Rail") and d < stair_min:
            stair_min = d
        if (name.startswith("Terrace_Glass") or name.startswith("Terrace_Rail")) and d < terrace_min:
            terrace_min = d
        if name.startswith("Car_") and d < car_min:
            car_min = d
        if name.startswith("DeskProp_") and d < prop_min:
            prop_min = d
        if d < 0.35:
            violations.append((round(p, 4), name, round(d, 3), [round(v, 2) for v in pos]))
    for fname, fb in furn_boxes:
        d = point_to_aabb(px, py, pz, fb)
        if d < furn_min:
            furn_min = d
            furn_worst = (round(p, 4), fname, round(d, 3), [round(v, 2) for v in pos])

print(f"COLLIDERS_CHECKED={len(colliders)}")
print(f"FURNITURE_ANCHORS_CHECKED={len(furn_boxes)}")
print(f"MIN_CLEARANCE_M={min_clear:.3f} AT={worst}")
print(f"STAIR_RAIL_MIN_CLEAR_M={stair_min:.3f}")
print(f"TERRACE_RAIL_MIN_CLEAR_M={terrace_min:.3f}")
print(f"CAR_BLOCKS_MIN_CLEAR_M={car_min:.3f}")
print(f"DESK_PROPS_MIN_CLEAR_M={prop_min:.3f}")
print(f"FURNITURE_MIN_CLEAR_M={furn_min:.3f} AT={furn_worst}")
print(f"VIOLATIONS_LT_0_35M={len(violations)}")
seen = set()
for v in violations:
    key = (v[1], round(v[0], 2))
    if key not in seen:
        seen.add(key)
        print("  TIGHT:", v)

"""
Pure-Python full structural verifier:
  1. Camera path vs all 380 unmerged colliders (walls, doors, glass, rails, cars, props)
  2. Camera path vs all rotated furniture footprints
  3. Every rotated furniture footprint vs: walls/glass/railings, door swing arcs, AND every other furniture item!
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
with open(os.path.join(VILLA_DIR, "floor_plan_lines.json"), "r", encoding="utf-8") as f:
    plan = json.load(f)

stops = meta["stops"]
m0, m1 = meta["doors"]["mainDoorRange"]
t0, t1 = meta["doors"]["terraceDoorRange"]

def point_to_aabb(px, py, pz, b):
    dx = max(b[0] - px, 0.0, px - b[1])
    dy = max(b[2] - py, 0.0, py - b[3])
    dz = max(b[4] - pz, 0.0, pz - b[5])
    return math.sqrt(dx*dx + dy*dy + dz*dz)

def aabb_overlap(a, b, tol=1e-3):
    return (a[0] < b[1] - tol and a[1] > b[0] + tol and
            a[2] < b[3] - tol and a[3] > b[2] + tol and
            a[4] < b[5] - tol and a[5] > b[4] + tol)

def rotated_aabb(a):
    x, y, z = a["pos"]
    w, h, d = a["size"]
    rad = math.radians(a["rotY"])
    cw, sw = abs(math.cos(rad)), abs(math.sin(rad))
    ew = cw * w + sw * d
    ed = sw * w + cw * d
    return [x - ew * 0.5, x + ew * 0.5, y, y + h, z - ed * 0.5, z + ed * 0.5]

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
    return [
        (2*e**3 - 3*e**2 + 1)*p1[c] + (e**3 - 2*e**2 + e)*tau*(p2[c]-p0[c])
        + (-2*e**3 + 3*e**2)*p2[c] + (e**3 - e**2)*tau*(p3[c]-p1[c])
        for c in range(3)
    ]

# ─── 1 & 2. Camera path checks ───────────────────────────────────────────────
furn_boxes = [(a, rotated_aabb(a)) for a in anchors]
min_clear = 999.0
worst = None
violations = []
stair_min = terrace_min = car_min = prop_min = furn_min = 999.0
furn_worst = None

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
    for a, fb in furn_boxes:
        if a["category"] == "rug":
            continue
        d = point_to_aabb(px, py, pz, fb)
        if d < furn_min:
            furn_min = d
            furn_worst = (round(p, 4), a["name"], round(d, 3), [round(v, 2) for v in pos])

# ─── 3. Furniture footprint checks (walls, door swings, item-vs-item) ────────
wall_hits = []
item_hits = []
door_hits = []

for a, fb in furn_boxes:
    if a["category"] in ("rug", "pendant"):
        continue
    # vs solid walls, frames, glass, railings (ignore mandir placeholder matching Furn_GF_Puja_Mandir!)
    for c in colliders:
        cn = c["name"]
        if cn.startswith(("DeskProp_", "Car_", "MainDoor_", "TerraceDoor_", "Puja_Mandir_")):
            continue
        if aabb_overlap(fb, c["box"], tol=0.01):
            wall_hits.append((a["name"], cn, [round(v, 2) for v in fb], [round(v, 2) for v in c["box"]]))
    # vs GF door swing quarter-circles (for GF items!)
    if a["floor"] == 0:
        for d in plan["doors"]:
            hx, hz = d["hinge"]
            r = d["radius"]
            # Check exact XZ AABB vs circle centered at hinge! (strictest conservative check)
            cx = max(fb[0], min(hx, fb[1]))
            cz = max(fb[4], min(hz, fb[5]))
            dist = math.hypot(cx - hx, cz - hz)
            # Only flag if inside the swept quadrant side (inward into room!)
            if dist < r - 0.02:
                # Filter by door swing side: main/bedroom swing toward -Z, puja swings toward -X
                in_swing = False
                if abs(hz - 2.90) < 0.05 and fb[4] < 2.90:
                    in_swing = True
                elif abs(hz + 2.70) < 0.05 and fb[4] < -2.70:
                    in_swing = True
                elif abs(hx + 2.60) < 0.05 and fb[0] < -2.60:
                    in_swing = True
                if in_swing:
                    door_hits.append((a["name"], d["hinge"], round(dist, 2)))

for i in range(len(furn_boxes)):
    a, fa = furn_boxes[i]
    if a["category"] in ("rug", "pendant"):
        continue
    for j in range(i + 1, len(furn_boxes)):
        b, fb = furn_boxes[j]
        if b["category"] in ("rug", "pendant"):
            continue
        if aabb_overlap(fa, fb, tol=0.01):
            item_hits.append((a["name"], b["name"]))

print(f"COLLIDERS_CHECKED={len(colliders)}")
print(f"FURNITURE_ANCHORS_CHECKED={len(furn_boxes)}")
print(f"MIN_CLEARANCE_M={min_clear:.3f} AT={worst}")
print(f"STAIR_RAIL_MIN_CLEAR_M={stair_min:.3f}")
print(f"TERRACE_RAIL_MIN_CLEAR_M={terrace_min:.3f}")
print(f"CAR_BLOCKS_MIN_CLEAR_M={car_min:.3f}")
print(f"DESK_PROPS_MIN_CLEAR_M={prop_min:.3f}")
print(f"FURNITURE_MIN_CLEAR_M={furn_min:.3f} AT={furn_worst}")
print(f"VIOLATIONS_LT_0_35M={len(violations)}")
print(f"FURN_WALL_HITS={len(wall_hits)}")
for h in wall_hits:
    print("  WALL_HIT:", h)
print(f"FURN_DOOR_HITS={len(door_hits)}")
for h in door_hits:
    print("  DOOR_HIT:", h)
print(f"FURN_ITEM_HITS={len(item_hits)}")
for h in item_hits:
    print("  ITEM_HIT:", h)

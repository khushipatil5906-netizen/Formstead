"""
FORMSTEAD — Villa Walkthrough Greybox Generator (Phase 1)
Single source of truth for dimensions, real openings, dog-leg staircase,
slab cutout, animated door leaves, and exported Three.js camera_path.json.

Run headless:
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python scripts/villa/build_villa_greybox.py

Coordinate convention:
  Three.js (target):  X = left->right, Y = up, Z = positive front, origin = plot centre.
  Blender (internal): (X, -Z, Y) so glTF export_yup=True maps 1:1 to Three.js (X, Y, Z).
"""

import json
import math
import os
import bpy
from mathutils import Vector

# ─── SINGLE-SOURCE CONSTANTS (metres) ────────────────────────────────────────
PLOT_X = (-11.0, 11.0)    # 22 m wide
PLOT_Z = (-11.5, 11.5)    # 23 m deep

HOUSE_X = (-5.0, 8.0)     # 13 m wide
HOUSE_Z = (-7.0, 3.0)     # 10 m deep

GF_Y = 0.45               # ground floor finish level
UF_Y = 3.65               # upper floor finish level
CEIL_H = 3.00             # exact clear ceiling height
SLAB_T = 0.20             # floor slab thickness (UF slab: 3.45..3.65; Roof slab: 6.65..6.85)
GF_CEIL_Y = UF_Y - SLAB_T # 3.45
UF_CEIL_Y = UF_Y + CEIL_H # 6.65
ROOF_TOP_Y = UF_CEIL_Y + SLAB_T  # 6.85

EXT_W = 0.20              # external wall thickness
INT_W = 0.12              # internal wall thickness
DOOR_H = 2.40             # minimum doorway height
EYE_H = 1.55              # camera eye height above current floor

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "frontend", "public", "assets", "villa")
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "villa_shell.glb")
OUT_PATH_JSON = os.path.join(OUT_DIR, "camera_path.json")

# ─── HELPERS ─────────────────────────────────────────────────────────────────
def t2b(x, y, z):
    """Three.js (X, Y, Z) -> Blender (X, -Z, Y)."""
    return (x, -z, y)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, rgba=(0.76, 0.75, 0.73, 1.0), rough=0.82, alpha=1.0, metal=0.0):
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = rough
        bsdf.inputs["Metallic"].default_value = metal
        if "Alpha" in bsdf.inputs:
            bsdf.inputs["Alpha"].default_value = alpha
    if alpha < 1.0:
        mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else "OPAQUE"
    return mat


def get_collection(name):
    col = bpy.data.collections.get(name)
    if not col:
        col = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(col)
    return col


def add_box(name, x0, x1, y0, y1, z0, z1, mat, col_name="Shell", pivot=None):
    """Create an axis-aligned box in Three.js coordinates (x0..x1, y0..y1, z0..z1)."""
    sx = abs(x1 - x0)
    sy = abs(y1 - y0)
    sz = abs(z1 - z0)
    if sx < 1e-4 or sy < 1e-4 or sz < 1e-4:
        return None
    cx = (x0 + x1) * 0.5
    cy = (y0 + y1) * 0.5
    cz = (z0 + z1) * 0.5
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(cx, cy, cz))
    obj = bpy.context.active_object
    obj.name = name
    # In Blender: X=sx, Y=sz, Z=sy (because Y/Z swapped!)
    obj.scale = (sx, sz, sy)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if pivot is not None:
        pb = Vector(t2b(*pivot))
        bpy.context.scene.cursor.location = pb
        bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    obj.data.materials.append(mat)
    # Move into named collection
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    get_collection(col_name).objects.link(obj)
    return obj


def add_wall_x(name, x0, x1, z_center, thickness, y0, y1, openings, mat, col_name="Shell"):
    """
    Wall running along X axis at z_center.
    openings: list of (ox0, ox1, oy0, oy1) in Three.js coords.
    Builds segmented solid boxes around openings — zero booleans, crisp UVs, watertight edges.
    """
    z0 = z_center - thickness * 0.5
    z1 = z_center + thickness * 0.5
    ops = sorted(openings, key=lambda o: o[0])
    cur_x = x0
    idx = 0
    for ox0, ox1, oy0, oy1 in ops:
        ox0 = max(ox0, x0)
        ox1 = min(ox1, x1)
        if ox0 > cur_x + 1e-3:
            add_box(f"{name}_seg{idx}", cur_x, ox0, y0, y1, z0, z1, mat, col_name)
            idx += 1
        # Sill below opening
        if oy0 > y0 + 1e-3:
            add_box(f"{name}_sill{idx}", ox0, ox1, y0, oy0, z0, z1, mat, col_name)
            idx += 1
        # Lintel above opening
        if y1 > oy1 + 1e-3:
            add_box(f"{name}_lin{idx}", ox0, ox1, oy1, y1, z0, z1, mat, col_name)
            idx += 1
        cur_x = max(cur_x, ox1)
    if x1 > cur_x + 1e-3:
        add_box(f"{name}_seg{idx}", cur_x, x1, y0, y1, z0, z1, mat, col_name)


def add_wall_z(name, z0, z1, x_center, thickness, y0, y1, openings, mat, col_name="Shell"):
    """
    Wall running along Z axis at x_center.
    openings: list of (oz0, oz1, oy0, oy1) in Three.js coords.
    """
    x0 = x_center - thickness * 0.5
    x1 = x_center + thickness * 0.5
    ops = sorted(openings, key=lambda o: o[0])
    cur_z = z0
    idx = 0
    for oz0, oz1, oy0, oy1 in ops:
        oz0 = max(oz0, z0)
        oz1 = min(oz1, z1)
        if oz0 > cur_z + 1e-3:
            add_box(f"{name}_seg{idx}", x0, x1, y0, y1, cur_z, oz0, mat, col_name)
            idx += 1
        if oy0 > y0 + 1e-3:
            add_box(f"{name}_sill{idx}", x0, x1, y0, oy0, oz0, oz1, mat, col_name)
            idx += 1
        if y1 > oy1 + 1e-3:
            add_box(f"{name}_lin{idx}", x0, x1, oy1, y1, oz0, oz1, mat, col_name)
            idx += 1
        cur_z = max(cur_z, oz1)
    if z1 > cur_z + 1e-3:
        add_box(f"{name}_seg{idx}", x0, x1, y0, y1, cur_z, z1, mat, col_name)


def add_window_frame(name, axis, center_coord, a0, a1, y0, y1, mat_frame, mat_glass, col_name="Frames", panes=2, include_glass=True):
    ft = 0.05
    fd = 0.14
    if axis == "x":
        # Running along X at z = center_coord
        z0, z1 = center_coord - fd * 0.5, center_coord + fd * 0.5
        add_box(f"{name}_top", a0, a1, y1 - ft, y1, z0, z1, mat_frame, col_name)
        add_box(f"{name}_bot", a0, a1, y0, y0 + ft, z0, z1, mat_frame, col_name)
        add_box(f"{name}_l", a0, a0 + ft, y0, y1, z0, z1, mat_frame, col_name)
        add_box(f"{name}_r", a1 - ft, a1, y0, y1, z0, z1, mat_frame, col_name)
        for i in range(1, panes):
            mx = a0 + (a1 - a0) * (i / panes)
            add_box(f"{name}_m{i}", mx - 0.02, mx + 0.02, y0 + ft, y1 - ft, z0 + 0.02, z1 - 0.02, mat_frame, col_name)
        if include_glass:
            add_box(f"{name}_glass", a0 + ft, a1 - ft, y0 + ft, y1 - ft, center_coord - 0.01, center_coord + 0.01, mat_glass, "Glass")
    else:
        x0, x1 = center_coord - fd * 0.5, center_coord + fd * 0.5
        add_box(f"{name}_top", x0, x1, y1 - ft, y1, a0, a1, mat_frame, col_name)
        add_box(f"{name}_bot", x0, x1, y0, y0 + ft, a0, a1, mat_frame, col_name)
        add_box(f"{name}_l", x0, x1, y0, y1, a0, a0 + ft, mat_frame, col_name)
        add_box(f"{name}_r", x0, x1, y0, y1, a1 - ft, a1, mat_frame, col_name)
        for i in range(1, panes):
            mz = a0 + (a1 - a0) * (i / panes)
            add_box(f"{name}_m{i}", x0 + 0.02, x1 - 0.02, y0 + ft, y1 - ft, mz - 0.02, mz + 0.02, mat_frame, col_name)
        if include_glass:
            add_box(f"{name}_glass", center_coord - 0.01, center_coord + 0.01, y0 + ft, y1 - ft, a0 + ft, a1 - ft, mat_glass, "Glass")


def build_villa():
    clear_scene()

    # Clean monochrome Phase 1 greybox materials
    m_ext = make_mat("Greybox_ExtWall", (0.80, 0.79, 0.76, 1.0), 0.85)
    m_int = make_mat("Greybox_IntWall", (0.86, 0.85, 0.82, 1.0), 0.85)
    m_slab = make_mat("Greybox_Slab", (0.64, 0.63, 0.60, 1.0), 0.88)
    m_floor = make_mat("Greybox_Floor", (0.74, 0.72, 0.68, 1.0), 0.72)
    m_stair = make_mat("Greybox_Stair", (0.58, 0.52, 0.46, 1.0), 0.70)
    m_frame = make_mat("Greybox_Frame", (0.14, 0.14, 0.15, 1.0), 0.45, metal=0.4)
    m_door = make_mat("Greybox_Door", (0.42, 0.31, 0.22, 1.0), 0.55)
    m_glass = make_mat("Greybox_Glass", (0.72, 0.83, 0.90, 1.0), 0.12, alpha=0.28)
    m_ground = make_mat("Greybox_Ground", (0.54, 0.56, 0.52, 1.0), 0.95)
    m_drive = make_mat("Greybox_Driveway", (0.45, 0.45, 0.44, 1.0), 0.88)
    m_pool = make_mat("Greybox_PoolTile", (0.30, 0.55, 0.68, 1.0), 0.35)
    m_deck = make_mat("Greybox_Deck", (0.68, 0.65, 0.60, 1.0), 0.80)
    m_rail = make_mat("Greybox_Rail", (0.18, 0.18, 0.20, 1.0), 0.35, metal=0.7)

    # ─── SITE, COMPOUND, DRIVEWAY & RECESSED POOL ────────────────────────────
    # Ground segmented around recessed pool (x: 1.5..8.5, z: 5.8..9.3) so pool is genuinely carved into ground!
    px0, px1, pz0, pz1 = 1.5, 8.5, 5.8, 9.3
    add_box("Plot_SouthOfPool", PLOT_X[0], PLOT_X[1], -0.15, 0.0, pz1, PLOT_Z[1], m_ground, "Site")
    add_box("Plot_NorthOfPool", PLOT_X[0], PLOT_X[1], -0.15, 0.0, PLOT_Z[0], pz0, m_ground, "Site")
    add_box("Plot_WestOfPool", PLOT_X[0], px0, -0.15, 0.0, pz0, pz1, m_ground, "Site")
    add_box("Plot_EastOfPool", px1, PLOT_X[1], -0.15, 0.0, pz0, pz1, m_ground, "Site")

    # Recessed Pool Basin (carved 1.4 m deep!)
    add_box("Pool_Floor", px0, px1, -1.55, -1.40, pz0, pz1, m_pool, "Pool")
    add_box("Pool_Wall_N", px0, px1, -1.40, 0.02, pz0 - 0.15, pz0, m_pool, "Pool")
    add_box("Pool_Wall_S", px0, px1, -1.40, 0.02, pz1, pz1 + 0.15, m_pool, "Pool")
    add_box("Pool_Wall_W", px0 - 0.15, px0, -1.40, 0.02, pz0, pz1, m_pool, "Pool")
    add_box("Pool_Wall_E", px1, px1 + 0.15, -1.40, 0.02, pz0, pz1, m_pool, "Pool")
    add_box("Pool_Water", px0 + 0.02, px1 - 0.02, -0.14, -0.12, pz0 + 0.02, pz1 - 0.02, m_glass, "PoolWater")

    # Stone deck border around pool
    add_box("Pool_Deck_N", 0.5, 9.5, 0.0, 0.06, 4.8, pz0, m_deck, "Site")
    add_box("Pool_Deck_S", 0.5, 9.5, 0.0, 0.06, pz1, 10.3, m_deck, "Site")
    add_box("Pool_Deck_W", 0.5, px0, 0.0, 0.06, pz0, pz1, m_deck, "Site")
    add_box("Pool_Deck_E", px1, 9.5, 0.0, 0.06, pz0, pz1, m_deck, "Site")

    # Driveway & Slim Open Architectural Pergola Carport (left side: x -11..-5)
    add_box("Driveway", -11.0, -5.0, 0.0, 0.04, -5.0, 11.5, m_drive, "Site")
    # Slim outer steel pergola ring beams (2.92..3.10 m) — light, open, reveals villa facade behind!
    add_box("Carport_Beam_W", -10.75, -10.59, 2.92, 3.10, -2.2, 7.2, m_frame, "Site")
    add_box("Carport_Beam_E", -5.18, -5.02, 2.92, 3.10, -2.2, 7.2, m_frame, "Site")
    add_box("Carport_Beam_S", -10.75, -5.02, 2.92, 3.10, 7.04, 7.2, m_frame, "Site")
    add_box("Carport_Beam_N", -10.75, -5.02, 2.92, 3.10, -2.2, -2.04, m_frame, "Site")
    # Slim open transverse pergola rafters
    for r_idx in range(14):
        rz = -1.6 + r_idx * 0.65
        add_box(f"Carport_Rafter_{r_idx}", -10.70, -5.06, 2.95, 3.09, rz - 0.03, rz + 0.03, m_frame, "Site")
    # Slender posts (only 3 on outer edge + 2 wall-side)
    for cx, cz in [(-10.67, 7.12), (-10.67, 2.5), (-10.67, -2.12)]:
        add_box(f"Carport_Col_{cx}_{cz}", cx - 0.07, cx + 0.07, 0.0, 2.92, cz - 0.07, cz + 0.07, m_frame, "Site")

    # Entry footpath from front gate to main door (x -1.7, z 3.0)
    add_box("Entry_Path", -2.5, -0.9, 0.0, 0.06, 3.4, 11.5, m_deck, "Site")
    # Entry plinth steps
    add_box("Entry_Step_1", -2.7, -0.7, 0.0, 0.225, 3.4, 3.9, m_deck, "Site")
    add_box("Entry_Step_2", -2.7, -0.7, 0.225, 0.45, 3.0, 3.45, m_deck, "Site")

    # Compound wall + gate opening (x: -10.2..-6.0 driveway gate, -2.5..-0.9 pedestrian gate)
    add_box("Comp_Back", PLOT_X[0], PLOT_X[1], 0.0, 1.5, PLOT_Z[0], PLOT_Z[0] + 0.22, m_ext, "Site")
    add_box("Comp_Left", PLOT_X[0], PLOT_X[0] + 0.22, 0.0, 1.5, PLOT_Z[0], PLOT_Z[1], m_ext, "Site")
    add_box("Comp_Right", PLOT_X[1] - 0.22, PLOT_X[1], 0.0, 1.5, PLOT_Z[0], PLOT_Z[1], m_ext, "Site")
    add_wall_x("Comp_Front", PLOT_X[0], PLOT_X[1], PLOT_Z[1] - 0.11, 0.22, 0.0, 1.4, [
        (-10.2, -5.8, 0.0, 1.4),
        (-2.5, -0.9, 0.0, 1.4),
    ], m_ext, "Site")

    # ─── PLINTH & GROUND FLOOR SLAB ──────────────────────────────────────────
    add_box("GF_Plinth", HOUSE_X[0], HOUSE_X[1], 0.0, GF_Y, HOUSE_Z[0], HOUSE_Z[1], m_slab, "GroundFloor")

    # ─── GROUND FLOOR EXTERIOR WALLS (y: 0.45..3.45) ─────────────────────────
    # Front wall (z = 3.0): Main door 1.5m wide at x=-1.7 (-2.45..-0.95), Living wide slider (1.2..6.8), Puja window (-4.2..-3.1)
    add_wall_x("GF_Wall_Front", HOUSE_X[0], HOUSE_X[1], HOUSE_Z[1] - EXT_W * 0.5, EXT_W, GF_Y, GF_CEIL_Y, [
        (-4.3, -3.3, GF_Y + 1.0, GF_Y + 2.3),
        (-2.45, -0.95, GF_Y, GF_Y + DOOR_H),      # Main door 1.5 m wide x 2.4 m high
        (1.0, 6.6, GF_Y, GF_Y + 2.5),             # Living front glazing to pool deck
    ], m_ext, "GroundFloor")
    add_window_frame("GF_Win_Puja", "x", HOUSE_Z[1] - EXT_W * 0.5, -4.3, -3.3, GF_Y + 1.0, GF_Y + 2.3, m_frame, m_glass, panes=2)
    add_window_frame("GF_Win_LivingFront", "x", HOUSE_Z[1] - EXT_W * 0.5, 1.0, 6.6, GF_Y, GF_Y + 2.5, m_frame, m_glass, panes=4)

    # Animated Main Entrance Double Door (pivots at outer jambs!)
    add_box("MainDoor_Left", -2.45, -1.705, GF_Y, GF_Y + DOOR_H, 2.86, 2.94, m_door, "Doors", pivot=(-2.45, GF_Y, 2.90))
    add_box("MainDoor_Right", -1.695, -0.95, GF_Y, GF_Y + DOOR_H, 2.86, 2.94, m_door, "Doors", pivot=(-0.95, GF_Y, 2.90))

    # Rear wall (z = -7.0): Bedroom window, Dining window, Kitchen window
    add_wall_x("GF_Wall_Back", HOUSE_X[0], HOUSE_X[1], HOUSE_Z[0] + EXT_W * 0.5, EXT_W, GF_Y, GF_CEIL_Y, [
        (-4.0, -2.0, GF_Y + 0.9, GF_Y + 2.3),
        (0.2, 2.0, GF_Y + 0.9, GF_Y + 2.3),
        (4.5, 6.5, GF_Y + 1.1, GF_Y + 2.3),
    ], m_ext, "GroundFloor")
    add_window_frame("GF_Win_BedBack", "x", HOUSE_Z[0] + EXT_W * 0.5, -4.0, -2.0, GF_Y + 0.9, GF_Y + 2.3, m_frame, m_glass, panes=2)
    add_window_frame("GF_Win_DiningBack", "x", HOUSE_Z[0] + EXT_W * 0.5, 0.2, 2.0, GF_Y + 0.9, GF_Y + 2.3, m_frame, m_glass, panes=2)
    add_window_frame("GF_Win_KitchenBack", "x", HOUSE_Z[0] + EXT_W * 0.5, 4.5, 6.5, GF_Y + 1.1, GF_Y + 2.3, m_frame, m_glass, panes=2)

    # Left wall (x = -5.0): high ventilation window at stairs & bedroom window
    add_wall_z("GF_Wall_Left", HOUSE_Z[0], HOUSE_Z[1], HOUSE_X[0] + EXT_W * 0.5, EXT_W, GF_Y, GF_CEIL_Y, [
        (-1.8, -0.4, GF_Y + 1.2, GF_Y + 2.6),
        (-5.8, -3.9, GF_Y + 0.9, GF_Y + 2.3),
    ], m_ext, "GroundFloor")
    add_window_frame("GF_Win_Stair", "z", HOUSE_X[0] + EXT_W * 0.5, -1.8, -0.4, GF_Y + 1.2, GF_Y + 2.6, m_frame, m_glass, panes=2)
    add_window_frame("GF_Win_BedLeft", "z", HOUSE_X[0] + EXT_W * 0.5, -5.8, -3.9, GF_Y + 0.9, GF_Y + 2.3, m_frame, m_glass, panes=2)

    # Right wall (x = 8.0): wide living window + kitchen window
    add_wall_z("GF_Wall_Right", HOUSE_Z[0], HOUSE_Z[1], HOUSE_X[1] - EXT_W * 0.5, EXT_W, GF_Y, GF_CEIL_Y, [
        (-0.8, 2.0, GF_Y + 0.3, GF_Y + 2.5),
        (-5.8, -3.6, GF_Y + 1.1, GF_Y + 2.3),
    ], m_ext, "GroundFloor")
    add_window_frame("GF_Win_LivingSide", "z", HOUSE_X[1] - EXT_W * 0.5, -0.8, 2.0, GF_Y + 0.3, GF_Y + 2.5, m_frame, m_glass, panes=3)
    add_window_frame("GF_Win_KitchenSide", "z", HOUSE_X[1] - EXT_W * 0.5, -5.8, -3.6, GF_Y + 1.1, GF_Y + 2.3, m_frame, m_glass, panes=2)

    # ─── GROUND FLOOR INTERNAL PARTITIONS (0.12 m thick, real >=1.0x2.4m doorways) ──
    # Wall x = -2.6 separating (Puja / Stairs) from (Entry Hallway)
    add_wall_z("GF_Int_X_m26", -2.7, 3.0, -2.6, INT_W, GF_Y, GF_CEIL_Y, [
        (1.2, 2.3, GF_Y, GF_Y + DOOR_H),      # Puja doorway (1.1 m wide)
        (-2.5, 0.6, GF_Y, GF_CEIL_Y),         # Open wide access to dog-leg staircase bottom
    ], m_int, "GroundFloor")

    # Wall x = -0.8 separating (Entry Hallway / Bedroom) from (Living / Dining)
    add_wall_z("GF_Int_X_m08", -7.0, 3.0, -0.8, INT_W, GF_Y, GF_CEIL_Y, [
        (-4.5, -3.3, GF_Y, GF_Y + DOOR_H),    # Ground bedroom doorway (1.2 m wide)
        (-1.2, 1.8, GF_Y, GF_Y + 2.6),        # Wide hall -> living opening (3.0 m)
    ], m_int, "GroundFloor")

    # Wall z = 0.8 separating Puja from Staircase
    add_wall_x("GF_Int_Z_08", -5.0, -2.6, 0.8, INT_W, GF_Y, GF_CEIL_Y, [], m_int, "GroundFloor")

    # Greybox Mandir placeholder inside Puja Room (west wall, centered on doorway z=1.75)
    add_box("Puja_Mandir_Base", -4.78, -4.16, GF_Y, GF_Y + 0.82, 1.25, 2.25, m_door, "Placeholders")
    add_box("Puja_Mandir_Back", -4.78, -4.64, GF_Y + 0.82, GF_Y + 2.15, 1.25, 2.25, m_door, "Placeholders")
    add_box("Puja_Mandir_ArchTop", -4.78, -4.16, GF_Y + 2.02, GF_Y + 2.22, 1.20, 2.30, m_door, "Placeholders")

    # Wall z = -2.7 separating (Stairs + Hall) from Ground Bedroom
    add_wall_x("GF_Int_Z_m27", -5.0, -0.8, -2.7, INT_W, GF_Y, GF_CEIL_Y, [
        (-2.3, -1.1, GF_Y, GF_Y + DOOR_H),    # Hall -> Ground Bedroom doorway (1.2 m wide)
    ], m_int, "GroundFloor")

    # Wall z = -2.0 separating Living from Dining/Kitchen (wide cased opening into Dining!)
    add_wall_x("GF_Int_Z_m20", -0.8, 8.0, -2.0, INT_W, GF_Y, GF_CEIL_Y, [
        (0.0, 2.4, GF_Y, GF_Y + 2.6),         # Living <-> Dining wide opening (2.4 m)
        (4.0, 5.4, GF_Y, GF_Y + DOOR_H),      # Optional Living <-> Kitchen pass opening
    ], m_int, "GroundFloor")

    # Wall x = 3.0 separating Dining from Kitchen (wide open pass-through!)
    add_wall_z("GF_Int_X_30", -7.0, -2.0, 3.0, INT_W, GF_Y, GF_CEIL_Y, [
        (-5.2, -3.0, GF_Y, GF_Y + 2.5),       # Dining <-> Kitchen wide opening (2.2 m)
    ], m_int, "GroundFloor")

    # ─── DOG-LEG STAIRCASE (x: -5..-2.6, z: -2.7..0.8, 18 risers: 0.45 -> 3.65) ─
    # Total rise = 3.20 m -> 18 risers @ 0.1778 m each
    # Flight 1 (west? no: east inner flight x: -3.72..-2.68, z: 0.65 heading -> -1.43): 9 risers to landing at y = 2.05
    # Landing (x: -4.8..-2.68, z: -2.64..-1.43) at y = 2.05
    # Flight 2 (outer flight x: -4.8..-3.76, z: -1.43 heading -> 0.65): 9 risers reaching UF_Y = 3.65!
    riser_h = (UF_Y - GF_Y) / 18.0
    tread_d = 0.26
    for i in range(9):
        top_y = GF_Y + (i + 1) * riser_h
        z_a = 0.65 - (i + 1) * tread_d
        z_b = 0.65 - i * tread_d
        add_box(f"Stair_F1_{i+1}", -3.70, -2.68, GF_Y + i * riser_h, top_y, z_a, z_b, m_stair, "Staircase")
    # Mid landing at y = 2.05 (z: -2.64..-1.69, 0.95 m deep)
    land_y = GF_Y + 9 * riser_h
    add_box("Stair_Landing", -4.80, -2.68, land_y - 0.16, land_y, -2.64, -1.69, m_stair, "Staircase")
    for i in range(9):
        bot_y = land_y + i * riser_h
        top_y = land_y + (i + 1) * riser_h
        z_a = -1.69 + i * tread_d
        z_b = -1.69 + (i + 1) * tread_d
        add_box(f"Stair_F2_{i+1}", -4.80, -3.78, bot_y, top_y, z_a, z_b, m_stair, "Staircase")
    # Slim center handrail spine (stops at z=-1.52 so mid-landing turn has generous clearance!)
    add_box("Stair_Rail_Mid", -3.76, -3.72, GF_Y + 0.9, UF_Y + 0.72, -1.52, 0.65, m_rail, "Staircase")

    # ─── UPPER FLOOR SLAB WITH REAL STAIRWELL OPENING (y: 3.45..3.65) ────────
    # Opening cut: x: -4.82..-2.66, z: -2.64..0.72
    ox0, ox1, oz0, oz1 = -4.82, -2.66, -2.64, 0.72
    # Slab north (rear) of opening: z -7.0..oz0
    add_box("UF_Slab_Rear", HOUSE_X[0], HOUSE_X[1], GF_CEIL_Y, UF_Y, HOUSE_Z[0], oz0, m_slab, "UpperFloor")
    # Slab front of opening: z oz1..3.0 (plus front terrace z 3.0..5.0 from x -0.8..8.0!)
    add_box("UF_Slab_FrontHouse", HOUSE_X[0], HOUSE_X[1], GF_CEIL_Y, UF_Y, oz1, HOUSE_Z[1], m_slab, "UpperFloor")
    add_box("UF_Slab_Terrace", -0.8, 8.0, GF_CEIL_Y, UF_Y, 3.0, 5.0, m_slab, "UpperFloor")
    # Slab west strip beside opening
    add_box("UF_Slab_WestStrip", HOUSE_X[0], ox0, GF_CEIL_Y, UF_Y, oz0, oz1, m_slab, "UpperFloor")
    # Slab east of opening (hallway + lounge + master!)
    add_box("UF_Slab_East", ox1, HOUSE_X[1], GF_CEIL_Y, UF_Y, oz0, oz1, m_slab, "UpperFloor")

    # Front Terrace glass railing (z=5.0, sides x=-0.8 and x=8.0)
    add_box("Terrace_Glass_Front", -0.8, 8.0, UF_Y, UF_Y + 1.05, 4.94, 4.98, m_glass, "Glass")
    add_box("Terrace_Rail_Front", -0.8, 8.0, UF_Y + 1.05, UF_Y + 1.11, 4.92, 5.00, m_rail, "Frames")
    add_box("Terrace_Glass_W", -0.80, -0.76, UF_Y, UF_Y + 1.05, 3.0, 5.0, m_glass, "Glass")
    add_box("Terrace_Rail_W", -0.82, -0.74, UF_Y + 1.05, UF_Y + 1.11, 3.0, 5.0, m_rail, "Frames")
    add_box("Terrace_Glass_E", 7.96, 8.00, UF_Y, UF_Y + 1.05, 3.0, 5.0, m_glass, "Glass")
    add_box("Terrace_Rail_E", 7.94, 8.02, UF_Y + 1.05, UF_Y + 1.11, 3.0, 5.0, m_rail, "Frames")

    # ─── UPPER FLOOR EXTERIOR WALLS (y: 3.65..6.65) ──────────────────────────
    # Front wall (z=3.0): Bath window, Corridor window, Family lounge window, Master sliding terrace door (3.2..6.8)
    add_wall_x("UF_Wall_Front", HOUSE_X[0], HOUSE_X[1], HOUSE_Z[1] - EXT_W * 0.5, EXT_W, UF_Y, UF_CEIL_Y, [
        (-4.2, -3.2, UF_Y + 1.3, UF_Y + 2.3),
        (-2.2, -1.2, UF_Y + 0.5, UF_Y + 2.4),
        (0.0, 1.5, UF_Y + 0.4, UF_Y + 2.5),
        (3.2, 6.8, UF_Y, UF_Y + 2.5),             # Master -> Terrace sliding doors!
    ], m_ext, "UpperFloor")
    add_window_frame("UF_Win_Bath", "x", HOUSE_Z[1] - EXT_W * 0.5, -4.2, -3.2, UF_Y + 1.3, UF_Y + 2.3, m_frame, m_glass, panes=2)
    add_window_frame("UF_Win_Corr", "x", HOUSE_Z[1] - EXT_W * 0.5, -2.2, -1.2, UF_Y + 0.5, UF_Y + 2.4, m_frame, m_glass, panes=1)
    add_window_frame("UF_Win_Lounge", "x", HOUSE_Z[1] - EXT_W * 0.5, 0.0, 1.5, UF_Y + 0.4, UF_Y + 2.5, m_frame, m_glass, panes=2)
    add_window_frame("UF_Win_TerraceFrame", "x", HOUSE_Z[1] - EXT_W * 0.5, 3.2, 6.8, UF_Y, UF_CEIL_Y - 0.5, m_frame, m_glass, panes=1, include_glass=False)

    # Animated Master Terrace Sliding Door Leaves (slide outward along X!)
    add_box("TerraceDoor_Left", 3.22, 5.0, UF_Y, UF_Y + 2.48, 2.86, 2.91, m_glass, "Doors")
    add_box("TerraceDoor_Right", 5.0, 6.78, UF_Y, UF_Y + 2.48, 2.91, 2.96, m_glass, "Doors")

    # Rear, Left, Right exterior walls
    add_wall_x("UF_Wall_Back", HOUSE_X[0], HOUSE_X[1], HOUSE_Z[0] + EXT_W * 0.5, EXT_W, UF_Y, UF_CEIL_Y, [
        (-4.0, -2.0, UF_Y + 0.9, UF_Y + 2.3),
        (0.2, 2.0, UF_Y + 0.9, UF_Y + 2.3),
        (4.5, 6.5, UF_Y + 1.2, UF_Y + 2.3),
    ], m_ext, "UpperFloor")
    add_window_frame("UF_Win_KidsBack", "x", HOUSE_Z[0] + EXT_W * 0.5, -4.0, -2.0, UF_Y + 0.9, UF_Y + 2.3, m_frame, m_glass, panes=2)
    add_window_frame("UF_Win_StudyBack", "x", HOUSE_Z[0] + EXT_W * 0.5, 0.2, 2.0, UF_Y + 0.9, UF_Y + 2.3, m_frame, m_glass, panes=2)
    add_window_frame("UF_Win_MBathBack", "x", HOUSE_Z[0] + EXT_W * 0.5, 4.5, 6.5, UF_Y + 1.2, UF_Y + 2.3, m_frame, m_glass, panes=2)

    add_wall_z("UF_Wall_Left", HOUSE_Z[0], HOUSE_Z[1], HOUSE_X[0] + EXT_W * 0.5, EXT_W, UF_Y, UF_CEIL_Y, [
        (-1.8, -0.4, UF_Y + 0.9, UF_Y + 2.5),
        (-5.8, -3.9, UF_Y + 0.9, UF_Y + 2.3),
    ], m_ext, "UpperFloor")
    add_window_frame("UF_Win_StairUF", "z", HOUSE_X[0] + EXT_W * 0.5, -1.8, -0.4, UF_Y + 0.9, UF_Y + 2.5, m_frame, m_glass, panes=2)
    add_window_frame("UF_Win_KidsLeft", "z", HOUSE_X[0] + EXT_W * 0.5, -5.8, -3.9, UF_Y + 0.9, UF_Y + 2.3, m_frame, m_glass, panes=2)

    add_wall_z("UF_Wall_Right", HOUSE_Z[0], HOUSE_Z[1], HOUSE_X[1] - EXT_W * 0.5, EXT_W, UF_Y, UF_CEIL_Y, [
        (-0.8, 1.8, UF_Y + 0.4, UF_Y + 2.5),
    ], m_ext, "UpperFloor")
    add_window_frame("UF_Win_MasterSide", "z", HOUSE_X[1] - EXT_W * 0.5, -0.8, 1.8, UF_Y + 0.4, UF_Y + 2.5, m_frame, m_glass, panes=2)

    # ─── UPPER FLOOR INTERNAL PARTITIONS ─────────────────────────────────────
    # Landing corridor west wall (x = -2.6)
    add_wall_z("UF_Int_X_m26", -2.7, 3.0, -2.6, INT_W, UF_Y, UF_CEIL_Y, [
        (1.2, 2.2, UF_Y, UF_Y + DOOR_H),      # Bath doorway
        (-2.5, 0.7, UF_Y, UF_CEIL_Y),         # Open stairwell landing rail side
    ], m_int, "UpperFloor")

    # Landing corridor east wall (x = -0.8)
    add_wall_z("UF_Int_X_m08", -7.0, 3.0, -0.8, INT_W, UF_Y, UF_CEIL_Y, [
        (-4.5, -3.3, UF_Y, UF_Y + DOOR_H),    # Kids / Study corridor access
        (-1.2, 1.8, UF_Y, UF_Y + 2.6),        # Corridor -> Family lounge wide opening
    ], m_int, "UpperFloor")

    # Stair / Bath divider
    add_wall_x("UF_Int_Z_08", -5.0, -2.6, 0.8, INT_W, UF_Y, UF_CEIL_Y, [], m_int, "UpperFloor")
    # Kids bedroom divider
    add_wall_x("UF_Int_Z_m27", -5.0, -0.8, -2.7, INT_W, UF_Y, UF_CEIL_Y, [
        (-2.3, -1.1, UF_Y, UF_Y + DOOR_H),    # Kids bedroom door
    ], m_int, "UpperFloor")
    # Family lounge & Master bedroom / Study & Master bath divider (z = -2.0)
    add_wall_x("UF_Int_Z_m20", -0.8, 8.0, -2.0, INT_W, UF_Y, UF_CEIL_Y, [
        (0.0, 1.5, UF_Y, UF_Y + DOOR_H),      # Lounge <-> Study opening
        (4.2, 5.4, UF_Y, UF_Y + DOOR_H),      # Master <-> Master bath/wardrobe door
    ], m_int, "UpperFloor")
    # Lounge / Master divider (x = 2.0)
    add_wall_z("UF_Int_X_20", -2.0, 3.0, 2.0, INT_W, UF_Y, UF_CEIL_Y, [
        (-0.2, 1.4, UF_Y, UF_Y + DOOR_H),     # Lounge -> Master bedroom wide doorway (1.6 m)
    ], m_int, "UpperFloor")
    # Study / Master bath divider (x = 3.0)
    add_wall_z("UF_Int_X_30", -7.0, -2.0, 3.0, INT_W, UF_Y, UF_CEIL_Y, [], m_int, "UpperFloor")

    # ─── ROOF SLAB, PARAPET & STAIRCASE MUMTY ────────────────────────────────
    add_box("Roof_Slab", HOUSE_X[0] - 0.3, HOUSE_X[1] + 0.3, UF_CEIL_Y, ROOF_TOP_Y, HOUSE_Z[0] - 0.3, HOUSE_Z[1] + 0.4, m_slab, "Roof")
    add_box("Roof_Parapet_F", HOUSE_X[0] - 0.3, HOUSE_X[1] + 0.3, ROOF_TOP_Y, ROOF_TOP_Y + 0.85, HOUSE_Z[1] + 0.22, HOUSE_Z[1] + 0.4, m_ext, "Roof")
    add_box("Roof_Parapet_B", HOUSE_X[0] - 0.3, HOUSE_X[1] + 0.3, ROOF_TOP_Y, ROOF_TOP_Y + 0.85, HOUSE_Z[0] - 0.3, HOUSE_Z[0] - 0.12, m_ext, "Roof")
    add_box("Roof_Parapet_L", HOUSE_X[0] - 0.3, HOUSE_X[0] - 0.12, ROOF_TOP_Y, ROOF_TOP_Y + 0.85, HOUSE_Z[0] - 0.3, HOUSE_Z[1] + 0.4, m_ext, "Roof")
    add_box("Roof_Parapet_R", HOUSE_X[1] + 0.12, HOUSE_X[1] + 0.3, ROOF_TOP_Y, ROOF_TOP_Y + 0.85, HOUSE_Z[0] - 0.3, HOUSE_Z[1] + 0.4, m_ext, "Roof")
    # Staircase headroom mumty above stairwell
    add_box("Roof_Mumty", -5.0, -2.5, ROOF_TOP_Y, ROOF_TOP_Y + 2.4, -2.8, 0.9, m_ext, "Roof")

    # ─── AUTO BOX-UV UNWRAP (ready for Phase 2 PBR tiling) ───────────────────
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.cube_project(cube_size=2.0)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT")

    # ─── EXPORT GLB ──────────────────────────────────────────────────────────
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        export_yup=True,
        export_apply=False,  # preserve local door pivots!
        export_materials="EXPORT",
    )

    # ─── EXPORT SINGLE-SOURCE CAMERA PATH JSON ────────────────────────────────
    gf_eye = round(GF_Y + EYE_H, 3)   # 2.00 m
    uf_eye = round(UF_Y + EYE_H, 3)   # 5.20 m

    # Carefully pinned doorway-centered waypoints with explicit short room pauses + ZERO Dining/Kitchen backtrack!
    stops = [
        # 1. Arrival outside Main Door (opens cleanly 0.02..0.11)
        {"t": 0.00, "room": "Main Entrance",  "floor": 0, "fov": 52, "pos": [-1.7, gf_eye, 6.2],   "look": [-1.7, gf_eye - 0.12, 1.0]},
        {"t": 0.04, "room": "Main Door",      "floor": 0, "fov": 58, "pos": [-1.7, gf_eye, 3.55],  "look": [-1.7, gf_eye - 0.08, -1.5]},
        # 2. Entry Hallway — looks straight DOWN the hallway, NOT at a wall!
        {"t": 0.08, "room": "Entry Hallway",  "floor": 0, "fov": 62, "pos": [-1.7, gf_eye, 2.25],  "look": [-1.7, gf_eye - 0.08, -3.5]},
        # 3. Puja Doorway — turn west & PAUSE looking directly at mandir placeholder!
        {"t": 0.12, "room": "Puja Doorway",   "floor": 0, "fov": 62, "pos": [-1.7, gf_eye, 1.75],  "look": [-4.5, gf_eye - 0.25, 1.75]},
        {"t": 0.16, "room": "Puja Doorway",   "floor": 0, "fov": 62, "pos": [-1.7, gf_eye, 1.75],  "look": [-4.5, gf_eye - 0.30, 1.75]},
        # 4. Ground Bedroom — straight north down hallway through z=-2.7 doorway (x: -2.3..-1.1)
        {"t": 0.21, "room": "Entry Hallway",  "floor": 0, "fov": 62, "pos": [-1.7, gf_eye, -1.8],  "look": [-1.7, gf_eye - 0.1, -4.8]},
        {"t": 0.25, "room": "Ground Bedroom", "floor": 0, "fov": 62, "pos": [-1.7, gf_eye, -2.7],  "look": [-3.0, gf_eye - 0.15, -5.2]},
        {"t": 0.28, "room": "Ground Bedroom", "floor": 0, "fov": 62, "pos": [-2.2, gf_eye, -4.4],  "look": [-4.0, gf_eye - 0.2, -5.8]},
        {"t": 0.31, "room": "Ground Bedroom", "floor": 0, "fov": 62, "pos": [-2.2, gf_eye, -4.4],  "look": [-3.8, gf_eye - 0.18, -5.2]},
        # 5. Exit bedroom back to hall -> Living Room (no wall graze)
        {"t": 0.35, "room": "Entry Hallway",  "floor": 0, "fov": 62, "pos": [-1.7, gf_eye, -2.7],  "look": [-1.7, gf_eye - 0.08, 0.2]},
        {"t": 0.39, "room": "Entry Hallway",  "floor": 0, "fov": 62, "pos": [-1.7, gf_eye, 0.3],   "look": [2.8, gf_eye - 0.1, 0.4]},
        {"t": 0.43, "room": "Living Room",    "floor": 0, "fov": 62, "pos": [-0.8, gf_eye, 0.4],   "look": [4.5, gf_eye - 0.1, 0.5]},
        {"t": 0.46, "room": "Living Room",    "floor": 0, "fov": 62, "pos": [2.1, gf_eye, 0.6],    "look": [5.8, gf_eye - 0.1, -0.2]},
        {"t": 0.49, "room": "Living Room",    "floor": 0, "fov": 62, "pos": [2.1, gf_eye, 0.6],    "look": [4.0, gf_eye - 0.12, -2.2]},
        # 6. ONE-WAY LOOP (zero backtracking!): Living -> Dining -> Kitchen -> Living East Pass -> Hall
        {"t": 0.52, "room": "Dining",         "floor": 0, "fov": 62, "pos": [1.2, gf_eye, -2.0],   "look": [1.2, gf_eye - 0.15, -5.2]},
        {"t": 0.55, "room": "Dining",         "floor": 0, "fov": 62, "pos": [1.2, gf_eye, -4.1],   "look": [4.6, gf_eye - 0.15, -4.2]},
        {"t": 0.58, "room": "Dining",         "floor": 0, "fov": 62, "pos": [1.2, gf_eye, -4.1],   "look": [4.8, gf_eye - 0.15, -4.2]},
        {"t": 0.61, "room": "Kitchen",        "floor": 0, "fov": 62, "pos": [3.0, gf_eye, -4.1],   "look": [6.8, gf_eye - 0.18, -4.6]},
        {"t": 0.635,"room": "Kitchen",        "floor": 0, "fov": 62, "pos": [4.7, gf_eye, -4.1],   "look": [6.9, gf_eye - 0.2, -5.8]},
        {"t": 0.655,"room": "Kitchen",        "floor": 0, "fov": 62, "pos": [4.7, gf_eye, -4.1],   "look": [6.4, gf_eye - 0.18, -5.2]},
        # Exit straight south out Kitchen's z=-2.0 pass-through (x: 4.0..5.4) into Living East -> straight west to Hall!
        {"t": 0.675,"room": "Living Room",    "floor": 0, "fov": 62, "pos": [4.7, gf_eye, -2.0],   "look": [3.5, gf_eye - 0.1, 0.5]},
        {"t": 0.695,"room": "Living Room",    "floor": 0, "fov": 62, "pos": [4.5, gf_eye, 0.05],   "look": [-1.2, gf_eye - 0.08, 0.05]},
        {"t": 0.72, "room": "Back to Hall",   "floor": 0, "fov": 62, "pos": [-0.8, gf_eye, 0.0],   "look": [-3.0, gf_eye, 0.0]},
        # 7. Dog-leg staircase ascent — centered on Flight 1 -> Landing E -> Landing W -> Flight 2 -> Upper Landing floor!
        {"t": 0.735,"room": "Staircase",      "floor": 0, "fov": 62, "pos": [-3.18, round(GF_Y + 0.18 + EYE_H, 3), 0.15], "look": [-3.18, 2.85, -2.2]},
        {"t": 0.755,"room": "Staircase",      "floor": 0, "fov": 62, "pos": [-3.18, round(2.05 + EYE_H, 3), -2.18],       "look": [-3.95, 3.60, -2.18]},
        {"t": 0.770,"room": "Staircase",      "floor": 0, "fov": 62, "pos": [-4.29, round(2.05 + EYE_H, 3), -2.18],       "look": [-4.29, 4.45, 0.2]},
        {"t": 0.790,"room": "Upper Landing",  "floor": 1, "fov": 62, "pos": [-4.29, uf_eye, 0.12], "look": [-1.7, uf_eye - 0.08, 0.12]},
        {"t": 0.808,"room": "Upper Landing",  "floor": 1, "fov": 62, "pos": [-1.7, uf_eye, 0.12],  "look": [-1.7, uf_eye - 0.08, -3.5]},
        # 8. Kids Bedroom doorway glance (short pause)
        {"t": 0.828,"room": "Kids Bedroom",   "floor": 1, "fov": 62, "pos": [-1.7, uf_eye, -2.7],  "look": [-3.3, uf_eye - 0.16, -5.2]},
        {"t": 0.848,"room": "Kids Bedroom",   "floor": 1, "fov": 62, "pos": [-1.7, uf_eye, -2.7],  "look": [-3.1, uf_eye - 0.16, -5.0]},
        # 9. Family Lounge -> PAUSE at Study Doorway (z=-2.0, x: 0.0..1.5) looking in!
        {"t": 0.865,"room": "Family Lounge",  "floor": 1, "fov": 62, "pos": [-1.7, uf_eye, 0.2],   "look": [1.0, uf_eye - 0.1, 0.2]},
        {"t": 0.885,"room": "Family Lounge",  "floor": 1, "fov": 62, "pos": [0.75, uf_eye, -0.4],  "look": [0.9, uf_eye - 0.15, -4.8]},
        {"t": 0.900,"room": "Study Doorway",  "floor": 1, "fov": 62, "pos": [0.75, uf_eye, -1.1],  "look": [1.1, uf_eye - 0.18, -5.2]},
        {"t": 0.920,"room": "Study Doorway",  "floor": 1, "fov": 62, "pos": [0.75, uf_eye, -1.1],  "look": [1.3, uf_eye - 0.18, -5.0]},
        # 10. Master Bedroom -> Sliding Terrace Door Opens -> Front Terrace -> Final Pullback
        {"t": 0.940,"room": "Master Bedroom", "floor": 1, "fov": 62, "pos": [0.9, uf_eye, 0.55],   "look": [4.8, uf_eye - 0.1, 0.6]},
        {"t": 0.956,"room": "Master Bedroom", "floor": 1, "fov": 60, "pos": [4.9, uf_eye, 0.7],    "look": [5.0, uf_eye - 0.1, 4.6]},
        {"t": 0.974,"room": "Front Terrace",  "floor": 1, "fov": 56, "pos": [5.0, uf_eye, 4.0],    "look": [4.5, 1.4, 8.2]},
        {"t": 0.990,"room": "Pullback",       "floor": 1, "fov": 50, "pos": [-4.0, 6.8, 13.5],     "look": [1.0, 2.5, 1.5]},
        {"t": 1.000,"room": "Full Residence", "floor": 1, "fov": 45, "pos": [-15.0, 9.0, 22.0],    "look": [0.0, 2.0, 1.0]},
    ]

    meta = {
        "units": "metres",
        "plot": {"x": PLOT_X, "z": PLOT_Z},
        "house": {"x": HOUSE_X, "z": HOUSE_Z, "gf_y": GF_Y, "uf_y": UF_Y, "ceil_h": CEIL_H},
        "pool": {"x": [px0, px1], "z": [pz0, pz1]},
        "doors": {
            "mainDoorRange": [0.005, 0.11],
            "terraceDoorRange": [0.935, 0.995],
        },
        "stops": stops,
    }
    with open(OUT_PATH_JSON, "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)

    print(f"VILLA_GREYBOX_OK glb={OUT_GLB} ({os.path.getsize(OUT_GLB)} B) json={OUT_PATH_JSON}")


if __name__ == "__main__":
    build_villa()

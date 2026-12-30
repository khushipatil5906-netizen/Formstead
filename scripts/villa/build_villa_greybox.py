"""
FORMSTEAD — Villa Walkthrough Greybox Generator (Foundation Edition: Merged + MeshOpt + UV1 + Anchors)
Modularized with:
  - scripts/villa/villa_materials.py          (named material slots)
  - scripts/villa/villa_furniture_anchors.py  (single-source empty anchor list)

Exports to frontend/public/assets/villa/:
  - villa_shell.glb        (static meshes merged per floor/group + slot, MeshOpt compressed)
  - camera_path.json       (single-source timeline stops & door ranges)
  - floor_plan_lines.json  (single-source 2D ground-floor plan segments & labels)
  - furniture_anchors.json (named empty points + footprints)
  - colliders.json         (unmerged solid AABBs for exact collision verification)
"""

import json
import math
import os
import sys
import bpy
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from villa_materials import get_material, MATERIAL_SPECS
from villa_furniture_anchors import FURNITURE_ANCHORS, export_anchor_dicts

# ─── SINGLE-SOURCE CONSTANTS (metres) ────────────────────────────────────────
PLOT_X = (-11.0, 11.0)
PLOT_Z = (-11.5, 11.5)
TABLE_R = 22.5
TABLE_TOP_Y = -0.06
TABLE_BOT_Y = -1.65
FLOOR_Y = -16.0

HOUSE_X = (-5.0, 8.0)
HOUSE_Z = (-7.0, 3.0)
POOL_X = (1.5, 8.5)
POOL_Z = (5.8, 9.3)

GF_Y = 0.45
UF_Y = 3.65
CEIL_H = 3.00
SLAB_T = 0.20
GF_CEIL_Y = UF_Y - SLAB_T      # 3.45
UF_CEIL_Y = UF_Y + CEIL_H      # 6.65
ROOF_TOP_Y = UF_CEIL_Y + SLAB_T  # 6.85

EXT_W = 0.20
INT_W = 0.12
DOOR_H = 2.40
EYE_H = 1.55

REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "frontend", "public", "assets", "villa")
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "villa_shell.glb")
OUT_PATH_JSON = os.path.join(OUT_DIR, "camera_path.json")
OUT_PLAN_JSON = os.path.join(OUT_DIR, "floor_plan_lines.json")
OUT_ANCHORS_JSON = os.path.join(OUT_DIR, "furniture_anchors.json")
OUT_COLLIDERS_JSON = os.path.join(OUT_DIR, "colliders.json")

PLAN = {
    "walls": [],
    "windows": [],
    "doors": [],
    "stairs": [],
    "pool": [],
    "plot": [],
    "labels": [],
    "northArrow": {"x": 9.1, "z": -9.4, "len": 1.6},
}

ANIMATED_NAMES = {"MainDoor_Left", "MainDoor_Right", "TerraceDoor_Left", "TerraceDoor_Right"}
RAW_COLLIDERS = []

# ─── HELPERS ─────────────────────────────────────────────────────────────────
def t2b(x, y, z):
    return (x, -z, y)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def get_collection(name):
    col = bpy.data.collections.get(name)
    if not col:
        col = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(col)
    return col


def _move_to_col(obj, col_name):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    get_collection(col_name).objects.link(obj)


def _record_collider(obj):
    if obj.type != "MESH":
        return
    if obj.name.startswith(("Plot_", "Paper_Tape", "Driveway", "Entry_Path", "Pool_Deck", "Pool_Floor", "Pool_Water", "Pool_Wall", "GF_Plinth", "Entry_Step", "Table_", "Room_", "GF_Ceiling", "UF_Ceiling", "GF_Floor", "UF_Floor")):
        return
    bpy.context.view_layer.update()
    corners = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    xs = [c.x for c in corners]
    ys = [c.z for c in corners]
    zs = [-c.y for c in corners]
    RAW_COLLIDERS.append({
        "name": obj.name,
        "box": [round(min(xs), 4), round(max(xs), 4), round(min(ys), 4), round(max(ys), 4), round(min(zs), 4), round(max(zs), 4)],
    })


def add_box(name, x0, x1, y0, y1, z0, z1, slot, col_name="Shell", pivot=None, rot_y=0.0):
    sx, sy, sz = abs(x1 - x0), abs(y1 - y0), abs(z1 - z0)
    if sx < 1e-4 or sy < 1e-4 or sz < 1e-4:
        return None
    cx, cy, cz = (x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=t2b(cx, cy, cz))
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (sx, sz, sy)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if rot_y != 0.0:
        obj.rotation_euler = (0.0, 0.0, rot_y)
    if pivot is not None:
        bpy.context.scene.cursor.location = Vector(t2b(*pivot))
        bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    obj.data.materials.append(get_material(slot))
    _move_to_col(obj, col_name)
    _record_collider(obj)
    return obj


def add_box_centered(name, cx, cz, y0, y1, sx, sz, yaw_deg, slot, col_name="Table"):
    return add_box(name, cx - sx * 0.5, cx + sx * 0.5, y0, y1, cz - sz * 0.5, cz + sz * 0.5, slot, col_name, rot_y=math.radians(yaw_deg))


def add_cyl(name, x, y0, y1, z, r, slot, col_name="Table", verts=24, rot=(0.0, 0.0, 0.0)):
    h = abs(y1 - y0)
    cy = (y0 + y1) * 0.5
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=t2b(x, cy, z))
    obj = bpy.context.active_object
    obj.name = name
    obj.rotation_euler = rot
    obj.data.materials.append(get_material(slot))
    _move_to_col(obj, col_name)
    _record_collider(obj)
    return obj


def add_rect_horiz(name, x, z, y_bottom, length, r, yaw_deg, slot, col_name="Table", verts=12):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=length, location=t2b(x, y_bottom + r, z))
    obj = bpy.context.active_object
    obj.name = name
    obj.rotation_euler = (0.0, math.pi * 0.5, math.radians(yaw_deg))
    obj.data.materials.append(get_material(slot))
    _move_to_col(obj, col_name)
    _record_collider(obj)
    return obj


def add_cone_horiz(name, x, z, y_bottom, length, r_base, yaw_deg, slot, col_name="Table", verts=12):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r_base, radius2=0.012, depth=length, location=t2b(x, y_bottom + r_base, z))
    obj = bpy.context.active_object
    obj.name = name
    obj.rotation_euler = (0.0, math.pi * 0.5, math.radians(yaw_deg))
    obj.data.materials.append(get_material(slot))
    _move_to_col(obj, col_name)
    _record_collider(obj)
    return obj


def add_tri_plate(name, pts_xz, y0, y1, slot, col_name="Table"):
    verts = [t2b(x, y0, z) for (x, z) in pts_xz] + [t2b(x, y1, z) for (x, z) in pts_xz]
    n = len(pts_xz)
    faces = [list(range(n - 1, -1, -1)), list(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        faces.append([i, j, n + j, n + i])
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(get_material(slot))
    get_collection(col_name).objects.link(obj)
    _record_collider(obj)
    return obj


def _plan_rect_edges(bucket, x0, z0, x1, z1):
    PLAN[bucket].append([round(x0, 3), round(z0, 3), round(x1, 3), round(z0, 3)])
    PLAN[bucket].append([round(x1, 3), round(z0, 3), round(x1, 3), round(z1, 3)])
    PLAN[bucket].append([round(x1, 3), round(z1, 3), round(x0, 3), round(z1, 3)])
    PLAN[bucket].append([round(x0, 3), round(z1, 3), round(x0, 3), round(z0, 3)])


def add_wall_x(name, x0, x1, z_center, thickness, y0, y1, openings, slot, col_name="Shell", record_plan=False):
    z0, z1 = z_center - thickness * 0.5, z_center + thickness * 0.5
    cur_x, idx = x0, 0
    for ox0, ox1, oy0, oy1 in sorted(openings, key=lambda o: o[0]):
        ox0, ox1 = max(ox0, x0), min(ox1, x1)
        if ox0 > cur_x + 1e-3:
            add_box(f"{name}_seg{idx}", cur_x, ox0, y0, y1, z0, z1, slot, col_name)
            if record_plan:
                _plan_rect_edges("walls", cur_x, z0, ox0, z1)
            idx += 1
        if oy0 > y0 + 1e-3:
            add_box(f"{name}_sill{idx}", ox0, ox1, y0, oy0, z0, z1, slot, col_name)
            if record_plan:
                PLAN["windows"].append([round(ox0, 3), round(z_center - 0.03, 3), round(ox1, 3), round(z_center - 0.03, 3)])
                PLAN["windows"].append([round(ox0, 3), round(z_center + 0.03, 3), round(ox1, 3), round(z_center + 0.03, 3)])
            idx += 1
        elif record_plan and (ox1 - ox0) >= 0.8:
            PLAN["walls"].append([round(ox0, 3), round(z0, 3), round(ox0, 3), round(z1, 3)])
            PLAN["walls"].append([round(ox1, 3), round(z0, 3), round(ox1, 3), round(z1, 3)])
        if y1 > oy1 + 1e-3:
            add_box(f"{name}_lin{idx}", ox0, ox1, oy1, y1, z0, z1, slot, col_name)
            idx += 1
        cur_x = max(cur_x, ox1)
    if x1 > cur_x + 1e-3:
        add_box(f"{name}_seg{idx}", cur_x, x1, y0, y1, z0, z1, slot, col_name)
        if record_plan:
            _plan_rect_edges("walls", cur_x, z0, x1, z1)


def add_wall_z(name, z0, z1, x_center, thickness, y0, y1, openings, slot, col_name="Shell", record_plan=False):
    x0, x1 = x_center - thickness * 0.5, x_center + thickness * 0.5
    cur_z, idx = z0, 0
    for oz0, oz1, oy0, oy1 in sorted(openings, key=lambda o: o[0]):
        oz0, oz1 = max(oz0, z0), min(oz1, z1)
        if oz0 > cur_z + 1e-3:
            add_box(f"{name}_seg{idx}", x0, x1, y0, y1, cur_z, oz0, slot, col_name)
            if record_plan:
                _plan_rect_edges("walls", x0, cur_z, x1, oz0)
            idx += 1
        if oy0 > y0 + 1e-3:
            add_box(f"{name}_sill{idx}", x0, x1, y0, oy0, oz0, oz1, slot, col_name)
            if record_plan:
                PLAN["windows"].append([round(x_center - 0.03, 3), round(oz0, 3), round(x_center - 0.03, 3), round(oz1, 3)])
                PLAN["windows"].append([round(x_center + 0.03, 3), round(oz0, 3), round(x_center + 0.03, 3), round(oz1, 3)])
            idx += 1
        elif record_plan and (oz1 - oz0) >= 0.8:
            PLAN["walls"].append([round(x0, 3), round(oz0, 3), round(x1, 3), round(oz0, 3)])
            PLAN["walls"].append([round(x0, 3), round(oz1, 3), round(x1, 3), round(oz1, 3)])
        if y1 > oy1 + 1e-3:
            add_box(f"{name}_lin{idx}", x0, x1, oy1, y1, oz0, oz1, slot, col_name)
            idx += 1
        cur_z = max(cur_z, oz1)
    if z1 > cur_z + 1e-3:
        add_box(f"{name}_seg{idx}", x0, x1, y0, y1, cur_z, z1, slot, col_name)
        if record_plan:
            _plan_rect_edges("walls", x0, cur_z, x1, z1)


def add_window_frame(name, axis, center_coord, a0, a1, y0, y1, col_name="GroundFloor", panes=2, include_glass=True):
    ft, fd = 0.05, 0.14
    if axis == "x":
        z0, z1 = center_coord - fd * 0.5, center_coord + fd * 0.5
        add_box(f"{name}_top", a0, a1, y1 - ft, y1, z0, z1, "Mat_Win_Frame", col_name)
        add_box(f"{name}_bot", a0, a1, y0, y0 + ft, z0, z1, "Mat_Win_Frame", col_name)
        add_box(f"{name}_l", a0, a0 + ft, y0, y1, z0, z1, "Mat_Win_Frame", col_name)
        add_box(f"{name}_r", a1 - ft, a1, y0, y1, z0, z1, "Mat_Win_Frame", col_name)
        for i in range(1, panes):
            mx = a0 + (a1 - a0) * (i / panes)
            add_box(f"{name}_m{i}", mx - 0.02, mx + 0.02, y0 + ft, y1 - ft, z0 + 0.02, z1 - 0.02, "Mat_Win_Frame", col_name)
        if include_glass:
            add_box(f"{name}_glass", a0 + ft, a1 - ft, y0 + ft, y1 - ft, center_coord - 0.01, center_coord + 0.01, "Mat_Win_Glass", col_name)
    else:
        x0, x1 = center_coord - fd * 0.5, center_coord + fd * 0.5
        add_box(f"{name}_top", x0, x1, y1 - ft, y1, a0, a1, "Mat_Win_Frame", col_name)
        add_box(f"{name}_bot", x0, x1, y0, y0 + ft, a0, a1, "Mat_Win_Frame", col_name)
        add_box(f"{name}_l", x0, x1, y0, y1, a0, a0 + ft, "Mat_Win_Frame", col_name)
        add_box(f"{name}_r", x0, x1, y0, y1, a1 - ft, a1, "Mat_Win_Frame", col_name)
        for i in range(1, panes):
            mz = a0 + (a1 - a0) * (i / panes)
            add_box(f"{name}_m{i}", x0 + 0.02, x1 - 0.02, y0 + ft, y1 - ft, mz - 0.02, mz + 0.02, "Mat_Win_Frame", col_name)
        if include_glass:
            add_box(f"{name}_glass", center_coord - 0.01, center_coord + 0.01, y0 + ft, y1 - ft, a0 + ft, a1 - ft, "Mat_Win_Glass", col_name)


def build_round_table_and_used_props():
    px0, px1 = POOL_X
    pz0, pz1 = POOL_Z
    top = add_cyl("Table_RoundTop", 0.0, TABLE_BOT_Y, TABLE_TOP_Y, 0.0, TABLE_R, "Mat_Tbl_Wood", "Table", verts=64)
    cutter = add_box("Pool_Cutter_TMP", px0, px1, TABLE_BOT_Y - 0.1, TABLE_TOP_Y + 0.1, pz0, pz1, "Mat_Tbl_Dark", "Table")
    mod = top.modifiers.new(name="PoolCut", type="BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.object = cutter
    bpy.context.view_layer.objects.active = top
    bpy.ops.object.modifier_apply(modifier=mod.name)
    RAW_COLLIDERS.pop()  # remove temp cutter
    bpy.data.objects.remove(cutter, do_unlink=True)

    add_cyl("Table_SubBase", 0.0, TABLE_BOT_Y - 0.35, TABLE_BOT_Y, 0.0, TABLE_R - 0.4, "Mat_Tbl_WoodDark", "Table", verts=64)
    rim_outer = add_cyl("Table_Rim", 0.0, TABLE_BOT_Y - 0.28, TABLE_TOP_Y, 0.0, TABLE_R + 0.55, "Mat_Tbl_WoodDark", "Table", verts=64)
    rim_inner = add_cyl("Rim_Cutter_TMP", 0.0, TABLE_BOT_Y - 0.4, TABLE_TOP_Y + 0.2, 0.0, TABLE_R - 0.02, "Mat_Tbl_Dark", "Table", verts=64)
    rmod = rim_outer.modifiers.new(name="RimCut", type="BOOLEAN")
    rmod.operation = "DIFFERENCE"
    rmod.object = rim_inner
    bpy.context.view_layer.objects.active = rim_outer
    bpy.ops.object.modifier_apply(modifier=rmod.name)
    RAW_COLLIDERS.pop()
    bpy.data.objects.remove(rim_inner, do_unlink=True)

    add_cyl("Table_Apron", 0.0, TABLE_BOT_Y - 2.2, TABLE_BOT_Y - 0.35, 0.0, 15.8, "Mat_Tbl_WoodDark", "Table", verts=40)
    for i, ang_deg in enumerate([45, 135, 225, 315]):
        ang = math.radians(ang_deg)
        add_cyl(f"Table_Leg_{i+1}", math.cos(ang) * 14.8, FLOOR_Y, TABLE_BOT_Y - 1.5, math.sin(ang) * 14.8, 1.05, "Mat_Tbl_WoodDark", "Table", verts=16)
    add_box_centered("Table_Stretcher_A", 0.0, 0.0, FLOOR_Y + 3.2, FLOOR_Y + 4.3, 29.0, 1.0, 45, "Mat_Tbl_WoodDark", "Table")
    add_box_centered("Table_Stretcher_B", 0.0, 0.0, FLOOR_Y + 3.2, FLOOR_Y + 4.3, 29.0, 1.0, -45, "Mat_Tbl_WoodDark", "Table")

    add_box("Plot_Paper", PLOT_X[0], PLOT_X[1], -0.055, 0.01, PLOT_Z[0], PLOT_Z[1], "Mat_Tbl_Paper", "Paper")
    for tx, tz, sx, sz, yaw in [
        (-10.85, -11.35, 1.6, 0.42, -32), (10.85, -11.35, 1.6, 0.42, 36),
        (-10.85,  11.35, 1.6, 0.42, 41),  (10.85,  11.35, 1.6, 0.42, -28),
    ]:
        add_box_centered(f"Paper_Tape_{tx}_{tz}", tx, tz, 0.011, 0.025, sx, sz, yaw, "Mat_Tbl_Tape", "Paper")

    ty = TABLE_TOP_Y
    add_box_centered("DeskProp_TraceSheet_1", 15.6, 13.8, ty, ty + 0.03, 9.0, 6.8, -24, "Mat_Tbl_Trace", "Table")
    add_box_centered("DeskProp_TraceSheet_2", -17.2, 11.4, ty, ty + 0.03, 9.6, 7.2, 18, "Mat_Tbl_Trace", "Table")
    add_box_centered("DeskProp_TraceSheet_3", -16.8, 11.1, ty + 0.031, ty + 0.06, 8.8, 6.5, 29, "Mat_Tbl_Trace", "Table")

    add_rect_horiz("DeskProp_Pencil_1", 14.5, 0.2, ty, 3.6, 0.10, -14, "Mat_Tbl_PencilAmber", "Table", verts=6)
    add_cone_horiz("DeskProp_PencilTip_1", 14.5 + 1.92 * math.cos(math.radians(-14)), 0.2 - 1.92 * math.sin(math.radians(-14)), ty, 0.36, 0.095, -14, "Mat_Tbl_PencilWood", "Table", verts=6)
    add_rect_horiz("DeskProp_Pencil_2", 14.9, -1.6, ty, 3.5, 0.10, 22, "Mat_Tbl_PencilOlive", "Table", verts=6)
    add_cone_horiz("DeskProp_PencilTip_2", 14.9 + 1.88 * math.cos(math.radians(22)), -1.6 - 1.88 * math.sin(math.radians(22)), ty, 0.36, 0.095, 22, "Mat_Tbl_PencilWood", "Table", verts=6)
    add_rect_horiz("DeskProp_Pencil_3", 14.6, 0.15, ty + 0.205, 3.4, 0.10, 52, "Mat_Tbl_PencilTerr", "Table", verts=6)
    add_cone_horiz("DeskProp_PencilTip_3", 14.6 + 1.82 * math.cos(math.radians(52)), 0.15 - 1.82 * math.sin(math.radians(52)), ty + 0.205, 0.35, 0.095, 52, "Mat_Tbl_PencilWood", "Table", verts=6)

    for i, (px, pz, yaw) in enumerate([(14.2, 2.7, -9), (15.4, 3.6, 17), (13.9, 4.5, -24), (15.6, 5.2, 6)]):
        add_rect_horiz(f"DeskProp_Fineliner_{i+1}", px, pz, ty, 2.8, 0.10, yaw, "Mat_Tbl_Dark", "Table", verts=12)
        add_rect_horiz(f"DeskProp_FinelinerCap_{i+1}", px + 0.95 * math.cos(math.radians(yaw)), pz - 0.95 * math.sin(math.radians(yaw)), ty, 0.72, 0.115, yaw, "Mat_Tbl_Steel", "Table", verts=12)

    add_box_centered("DeskProp_ScaleRuler", 2.2, 14.8, ty, ty + 0.28, 10.6, 0.78, -6, "Mat_Tbl_Ruler", "Table")
    add_box_centered("DeskProp_ScaleRulerSpine", 2.2, 14.8, ty + 0.28, ty + 0.38, 10.6, 0.24, -6, "Mat_Tbl_Dark", "Table")

    add_tri_plate("DeskProp_SetSquare_1", [(-12.2, 14.2), (-7.2, 15.6), (-11.6, 19.2)], ty, ty + 0.11, "Mat_Tbl_Acrylic", "Table")
    add_tri_plate("DeskProp_SetSquare_2", [(12.2, 9.2), (16.4, 9.8), (12.8, 12.9)], ty + 0.032, ty + 0.142, "Mat_Tbl_Acrylic", "Table")

    add_rect_horiz("DeskProp_Compass_Leg1", -15.4, 3.4, ty, 3.2, 0.08, 66, "Mat_Tbl_Brass", "Table", verts=10)
    add_rect_horiz("DeskProp_Compass_Leg2", -14.7, 3.4, ty, 3.2, 0.08, 94, "Mat_Tbl_Brass", "Table", verts=10)
    add_cyl("DeskProp_Compass_Pivot", -15.05, ty, ty + 0.34, 1.85, 0.24, "Mat_Tbl_Dark", "Table", verts=16)

    add_box_centered("DeskProp_CircleTemplate", -16.8, -0.8, ty, ty + 0.10, 4.2, 3.2, 16, "Mat_Tbl_Acrylic", "Table")
    for ci, (cx, cz, cr) in enumerate([(-17.8, -1.6, 0.50), (-16.2, -1.2, 0.38), (-17.2, 0.0, 0.32), (-15.7, 0.1, 0.58)]):
        add_cyl(f"DeskProp_TemplateHole_{ci}", cx, ty + 0.09, ty + 0.12, cz, cr, "Mat_Tbl_Wood", "Table", verts=18)

    add_box_centered("DeskProp_Eraser", 14.3, 7.0, ty, ty + 0.38, 1.5, 0.85, 21, "Mat_Tbl_Eraser", "Table")
    add_box_centered("DeskProp_EraserSleeve", 14.0, 7.12, ty - 0.005, ty + 0.39, 0.72, 0.87, 21, "Mat_Tbl_EraserSleeve", "Table")
    for ci, (cx, cz, sr, yaw) in enumerate([
        (15.3, 6.6, 0.11, 14), (15.6, 7.3, 0.09, 45), (15.1, 7.7, 0.14, 8),
        (14.7, 8.1, 0.08, 62), (16.1, 6.9, 0.10, 31), (13.3, 7.9, 0.12, -18),
        (15.9, 7.9, 0.09, 27), (14.4, 6.1, 0.08, 52), (16.4, 7.4, 0.07, -12),
        (13.6, 6.3, 0.10, 38),
    ]):
        add_box_centered(f"DeskProp_Crumb_{ci}", cx, cz, ty, ty + 0.05, sr * 1.4, sr * 0.9, yaw, "Mat_Tbl_Crumb", "Table")

    for i, (px, pz, yaw, slot) in enumerate([
        (15.0, -5.8, 18, "Mat_Tbl_PencilTerr"),
        (15.8, -4.3, -9, "Mat_Tbl_BookSlate"),
        (14.5, -3.1, 31, "Mat_Tbl_PencilAmber"),
    ]):
        add_rect_horiz(f"DeskProp_Marker_{i+1}", px, pz, ty, 3.0, 0.23, yaw, slot, "Table", verts=14)
        add_rect_horiz(f"DeskProp_MarkerCap_{i+1}", px + 1.08 * math.cos(math.radians(yaw)), pz - 1.08 * math.sin(math.radians(yaw)), ty, 0.88, 0.245, yaw, "Mat_Tbl_Dark", "Table", verts=14)

    by = ty
    for bi, (bx, bz, bw, bd, bh, byaw, slot) in enumerate([
        (-15.8, -9.2, 6.4, 4.8, 0.65, -14, "Mat_Tbl_BookSlate"),
        (-15.5, -9.4, 5.9, 4.5, 0.58,  -3, "Mat_Tbl_BookRust"),
        (-15.9, -9.1, 5.4, 4.2, 0.52,   9, "Mat_Tbl_BookOchre"),
        (-15.6, -9.5, 4.9, 3.8, 0.46,  -8, "Mat_Tbl_BookLinen"),
    ]):
        add_box_centered(f"DeskProp_Book_{bi+1}", bx, bz, by, by + bh, bw, bd, byaw, slot, "Table")
        by += bh

    rr = 0.72
    add_rect_horiz("DeskProp_TraceRoll_1", -3.4, -15.4, ty, 11.2, rr, -4, "Mat_Tbl_Paper", "Table", verts=22)
    add_rect_horiz("DeskProp_TraceRoll_1Band", -6.2, -15.6, ty, 0.22, rr + 0.02, -4, "Mat_Tbl_Dark", "Table", verts=22)
    add_rect_horiz("DeskProp_TraceRoll_2", -3.1, -13.9, ty, 10.8, rr, -2, "Mat_Tbl_Paper", "Table", verts=22)
    add_rect_horiz("DeskProp_TraceRoll_2Band", 0.2, -14.0, ty, 0.22, rr + 0.02, -2, "Mat_Tbl_Dark", "Table", verts=22)
    top_roll_bottom = ty + rr * math.sqrt(3.0)
    add_rect_horiz("DeskProp_TraceRoll_3", -3.2, -14.65, top_roll_bottom, 10.4, rr, 3, "Mat_Tbl_Paper", "Table", verts=22)
    add_rect_horiz("DeskProp_TraceRoll_3Band", -1.1, -14.55, top_roll_bottom, 0.22, rr + 0.02, 3, "Mat_Tbl_BookRust", "Table", verts=22)

    add_cyl("DeskProp_ModelTree_Base", -16.8, ty, ty + 0.22, -4.6, 1.05, "Mat_Tbl_WoodDark", "Table", verts=20)
    add_cyl("DeskProp_ModelTree_Trunk", -16.8, ty + 0.22, ty + 2.2, -4.6, 0.16, "Mat_Tbl_WoodDark", "Table", verts=10)
    add_cyl("DeskProp_ModelTree_Crown1", -16.8, ty + 1.8, ty + 3.3, -4.6, 1.22, "Mat_Tbl_TreeSage", "Table", verts=10)
    add_cyl("DeskProp_ModelTree_Crown2", -16.8, ty + 3.0, ty + 4.3, -4.6, 0.80, "Mat_Tbl_TreeSage", "Table", verts=10)

    add_cyl("DeskProp_Lamp_Base", 15.8, ty, ty + 0.42, -11.4, 1.85, "Mat_Tbl_LampShade", "Table", verts=28)
    add_cyl("DeskProp_Lamp_Arm1", 15.6, ty + 0.4, ty + 6.4, -11.2, 0.16, "Mat_Tbl_Brass", "Table", verts=12, rot=(0.24, -0.26, 0.0))
    add_cyl("DeskProp_Lamp_Arm2", 14.0, ty + 5.6, ty + 9.2, -9.9, 0.14, "Mat_Tbl_Brass", "Table", verts=12, rot=(0.45, 0.42, 0.0))
    add_cyl("DeskProp_Lamp_Shade", 12.5, ty + 7.2, ty + 8.6, -8.5, 1.45, "Mat_Tbl_LampShade", "Table", verts=24, rot=(0.55, 0.48, 0.0))
    add_cyl("DeskProp_Lamp_Bulb", 12.2, ty + 7.1, ty + 7.6, -8.2, 0.55, "Mat_Tbl_LampBulb", "Table", verts=16, rot=(0.55, 0.48, 0.0))

    add_cyl("DeskProp_Cup_Body", 16.5, ty + 0.031, ty + 2.45, 11.2, 1.15, "Mat_Tbl_CupClay", "Table", verts=28)
    add_cyl("DeskProp_Cup_Liquid", 16.5, ty + 2.30, ty + 2.46, 11.2, 0.98, "Mat_Tbl_Coffee", "Table", verts=28)
    add_box("DeskProp_Cup_HandleTop", 17.55, 18.22, ty + 1.65, ty + 1.92, 11.05, 11.35, "Mat_Tbl_CupClay", "Table")
    add_box("DeskProp_Cup_HandleBot", 17.55, 18.22, ty + 0.58, ty + 0.85, 11.05, 11.35, "Mat_Tbl_CupClay", "Table")
    add_box("DeskProp_Cup_HandleSide", 18.02, 18.28, ty + 0.58, ty + 1.92, 11.05, 11.35, "Mat_Tbl_CupClay", "Table")


def build_studio_room():
    fy = FLOOR_Y
    add_box("Room_Floor", -64.0, 64.0, fy - 0.5, fy, -56.0, 64.0, "Mat_Room_Floor", "StudioRoom")
    add_cyl("Room_Rug", 0.0, fy, fy + 0.18, 0.0, 31.5, "Mat_Room_Rug", "StudioRoom", verts=56)

    add_box("Room_Wall_Rear", -54.0, 54.0, fy, 36.0, -47.0, -46.0, "Mat_Room_Wall", "StudioRoom")
    add_box("Room_Wall_Right", 53.5, 54.5, fy, 36.0, -47.0, 60.0, "Mat_Room_Wall", "StudioRoom")
    add_wall_z("Room_Wall_Left", -47.0, 60.0, -54.0, 1.0, fy, 36.0, [(-20.0, 14.0, -2.0, 22.0)], "Mat_Room_Wall", "StudioRoom")
    add_box("Room_Win_Pane", -54.2, -53.9, -2.0, 22.0, -20.0, 14.0, "Mat_Room_WinGlow", "StudioRoom")
    add_box("Room_Win_MullV", -53.9, -53.4, -2.0, 22.0, -3.4, -2.6, "Mat_Room_Frame", "StudioRoom")
    add_box("Room_Win_MullH", -53.9, -53.4, 9.6, 10.4, -20.0, 14.0, "Mat_Room_Frame", "StudioRoom")

    cx, cz, cyaw = -27.5, -18.5, 38
    add_box_centered("Room_Chair_Seat", cx, cz, fy + 9.2, fy + 10.2, 10.2, 10.0, cyaw, "Mat_Room_ChairPad", "StudioRoom")
    rad = math.radians(cyaw)
    add_box_centered("Room_Chair_Back", cx - math.sin(rad) * 4.4, cz - math.cos(rad) * 4.4, fy + 10.2, fy + 21.0, 10.0, 0.9, cyaw, "Mat_Room_ChairWood", "StudioRoom")
    for lx, lz in [(-4.2, -4.1), (4.2, -4.1), (-4.2, 4.1), (4.2, 4.1)]:
        add_cyl(f"Room_Chair_Leg_{lx}_{lz}", cx + lx * math.cos(rad) + lz * math.sin(rad), fy, fy + 9.3, cz - lx * math.sin(rad) + lz * math.cos(rad), 0.48, "Mat_Room_ChairWood", "StudioRoom", verts=10)

    for sy in [fy + 4.0, fy + 14.0, fy + 24.0]:
        add_box(f"Room_Shelf_{sy}", -36.0, -8.0, sy, sy + 0.85, -46.0, -41.5, "Mat_Room_Shelf", "StudioRoom")
    for sx in [-36.0, -22.2, -8.8]:
        add_box(f"Room_ShelfSide_{sx}", sx, sx + 0.8, fy, fy + 25.0, -46.0, -41.5, "Mat_Room_Shelf", "StudioRoom")
    for bi, (bx, bw, bh, sy) in enumerate([
        (-33.5, 2.2, 5.8, fy + 4.85), (-30.8, 1.8, 6.6, fy + 4.85), (-28.2, 2.4, 5.2, fy + 4.85),
        (-18.5, 4.2, 4.0, fy + 14.85), (-12.5, 2.6, 5.4, fy + 14.85),
        (-31.0, 5.5, 3.6, fy + 24.85), (-17.0, 3.0, 4.8, fy + 24.85),
    ]):
        add_box(f"Room_ShelfProp_{bi}", bx, bx + bw, sy, sy + bh, -45.2, -42.4, "Mat_Room_PinInk" if bi % 2 else "Mat_Room_ChairPad", "StudioRoom")

    for pi, (px, pw, py, ph) in enumerate([(5.0, 9.5, 2.5, 11.5), (16.5, 10.5, 5.0, 12.0), (29.0, 8.5, 1.8, 10.5)]):
        add_box(f"Room_PinDrawing_{pi}", px, px + pw, py, py + ph, -45.92, -45.78, "Mat_Room_PinPaper", "StudioRoom")
        add_box(f"Room_PinLineA_{pi}", px + 1.2, px + pw - 1.2, py + ph * 0.55, py + ph * 0.62, -45.77, -45.72, "Mat_Room_PinInk", "StudioRoom")
        add_box(f"Room_PinLineB_{pi}", px + 1.2, px + pw * 0.65, py + ph * 0.30, py + ph * 0.37, -45.77, -45.72, "Mat_Room_PinInk", "StudioRoom")


def add_furniture_empties():
    col = get_collection("FurnitureAnchors")
    for (name, room, floor, x, y, z, w, d, h, rot_y, cat) in FURNITURE_ANCHORS:
        emp = bpy.data.objects.new(name, None)
        emp.empty_display_type = "CUBE"
        emp.empty_display_size = 0.25
        emp.location = t2b(x, y, z)
        emp.rotation_euler = (0.0, 0.0, math.radians(rot_y))
        emp["room"] = room
        emp["floor"] = floor
        emp["category"] = cat
        emp["footprint_w"] = w
        emp["footprint_d"] = d
        emp["footprint_h"] = h
        col.objects.link(emp)


def assign_uv_layers(obj):
    if obj.type != "MESH":
        return
    me = obj.data
    if not me.uv_layers:
        me.uv_layers.new(name="UVMap")
    uv0 = me.uv_layers[0]
    uv0.name = "UVMap"
    me.uv_layers.active = uv0
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.cube_project(cube_size=2.0)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Dedicated non-overlapping lightmap UV channel (UV1) ready for Phase 2 Cycles baking
    uv1 = me.uv_layers.get("UVMap_Lightmap") or me.uv_layers.new(name="UVMap_Lightmap")
    me.uv_layers.active = uv1
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.02)
    bpy.ops.object.mode_set(mode="OBJECT")
    me.uv_layers.active = uv0


def merge_static_by_collection_and_material():
    """Merge static meshes per (collection, material_slot) to cut draw calls from ~380 to ~45!"""
    target_cols = ["Table", "Paper", "StudioRoom", "Site", "GroundFloor", "UpperFloor", "Roof"]
    col_prefix = {
        "Table": "Table",
        "Paper": "Paper",
        "StudioRoom": "Room",
        "Site": "Site",
        "GroundFloor": "GF",
        "UpperFloor": "UF",
        "Roof": "Roof",
    }
    for cname in target_cols:
        col = bpy.data.collections.get(cname)
        if not col:
            continue
        groups = {}
        for obj in list(col.objects):
            if obj.type != "MESH" or obj.name in ANIMATED_NAMES:
                continue
            mat_name = obj.data.materials[0].name if obj.data.materials else "None"
            groups.setdefault(mat_name, []).append(obj)

        for mat_name, objs in groups.items():
            if len(objs) == 1:
                objs[0].name = f"{col_prefix[cname]}_Merged_{mat_name}"
                assign_uv_layers(objs[0])
                continue
            bpy.ops.object.select_all(action="DESELECT")
            for o in objs:
                o.select_set(True)
            bpy.context.view_layer.objects.active = objs[0]
            bpy.ops.object.join()
            joined = bpy.context.active_object
            joined.name = f"{col_prefix[cname]}_Merged_{mat_name}"
            assign_uv_layers(joined)

    # Also unwrap the 4 animated door leaves (unmerged to preserve local hinge pivots!)
    for aname in ANIMATED_NAMES:
        o = bpy.data.objects.get(aname)
        if o:
            assign_uv_layers(o)


def build_villa():
    clear_scene()
    RAW_COLLIDERS.clear()

    build_round_table_and_used_props()
    build_studio_room()

    _plan_rect_edges("plot", PLOT_X[0] + 0.35, PLOT_Z[0] + 0.35, PLOT_X[1] - 0.35, PLOT_Z[1] - 0.35)
    px0, px1 = POOL_X
    pz0, pz1 = POOL_Z
    _plan_rect_edges("pool", px0, pz0, px1, pz1)
    _plan_rect_edges("pool", 0.5, 4.8, 9.5, 10.3)

    # ─── SITE ────────────────────────────────────────────────────────────────
    add_box("Plot_SouthOfPool", PLOT_X[0], PLOT_X[1], -0.05, 0.0, pz1, PLOT_Z[1], "Mat_Site_Ground", "Site")
    add_box("Plot_NorthOfPool", PLOT_X[0], PLOT_X[1], -0.05, 0.0, PLOT_Z[0], pz0, "Mat_Site_Ground", "Site")
    add_box("Plot_WestOfPool", PLOT_X[0], px0, -0.05, 0.0, pz0, pz1, "Mat_Site_Ground", "Site")
    add_box("Plot_EastOfPool", px1, PLOT_X[1], -0.05, 0.0, pz0, pz1, "Mat_Site_Ground", "Site")

    add_box("Pool_Floor", px0, px1, -1.55, -1.40, pz0, pz1, "Mat_Pool_Tile", "Site")
    add_box("Pool_Wall_N", px0, px1, -1.40, 0.02, pz0 - 0.15, pz0, "Mat_Pool_Tile", "Site")
    add_box("Pool_Wall_S", px0, px1, -1.40, 0.02, pz1, pz1 + 0.15, "Mat_Pool_Tile", "Site")
    add_box("Pool_Wall_W", px0 - 0.15, px0, -1.40, 0.02, pz0, pz1, "Mat_Pool_Tile", "Site")
    add_box("Pool_Wall_E", px1, px1 + 0.15, -1.40, 0.02, pz0, pz1, "Mat_Pool_Tile", "Site")
    add_box("Pool_Water", px0 + 0.02, px1 - 0.02, -0.14, -0.12, pz0 + 0.02, pz1 - 0.02, "Mat_Pool_Water", "Site")

    add_box("Pool_Deck_N", 0.5, 9.5, 0.0, 0.06, 4.8, pz0, "Mat_Site_Deck", "Site")
    add_box("Pool_Deck_S", 0.5, 9.5, 0.0, 0.06, pz1, 10.3, "Mat_Site_Deck", "Site")
    add_box("Pool_Deck_W", 0.5, px0, 0.0, 0.06, pz0, pz1, "Mat_Site_Deck", "Site")
    add_box("Pool_Deck_E", px1, 9.5, 0.0, 0.06, pz0, pz1, "Mat_Site_Deck", "Site")

    add_box("Driveway", -11.0, -5.0, 0.0, 0.04, -5.0, 11.5, "Mat_Site_Driveway", "Site")
    add_box("Carport_Beam_W", -10.75, -10.59, 2.92, 3.10, -2.2, 7.2, "Mat_Site_Pergola", "Site")
    add_box("Carport_Beam_E", -5.18, -5.02, 2.92, 3.10, -2.2, 7.2, "Mat_Site_Pergola", "Site")
    add_box("Carport_Beam_S", -10.75, -5.02, 2.92, 3.10, 7.04, 7.2, "Mat_Site_Pergola", "Site")
    add_box("Carport_Beam_N", -10.75, -5.02, 2.92, 3.10, -2.2, -2.04, "Mat_Site_Pergola", "Site")
    for r_idx in range(14):
        rz = -1.6 + r_idx * 0.65
        add_box(f"Carport_Rafter_{r_idx}", -10.70, -5.06, 2.95, 3.09, rz - 0.03, rz + 0.03, "Mat_Site_Pergola", "Site")
    for cx, cz in [(-10.67, 7.12), (-10.67, 2.5), (-10.67, -2.12)]:
        add_box(f"Carport_Col_{cx}_{cz}", cx - 0.07, cx + 0.07, 0.0, 2.92, cz - 0.07, cz + 0.07, "Mat_Site_Pergola", "Site")

    add_box("Car_SUV_Body", -9.00, -7.00, 0.24, 1.08, 3.15, 7.85, "Mat_Car_SUV", "Site")
    add_box("Car_SUV_Cabin", -8.88, -7.12, 1.08, 1.82, 3.85, 6.75, "Mat_Car_Glass", "Site")
    for wx, wz in [(-8.86, 4.10), (-7.14, 4.10), (-8.86, 6.90), (-7.14, 6.90)]:
        add_box(f"Car_SUV_W_{wx}_{wz}", wx - 0.14, wx + 0.14, 0.04, 0.62, wz - 0.32, wz + 0.32, "Mat_Car_Wheel", "Site")

    add_box("Car_Sports_Body", -8.95, -7.05, 0.20, 0.84, -2.70, 1.70, "Mat_Car_Sports", "Site")
    add_box("Car_Sports_Cabin", -8.80, -7.20, 0.84, 1.32, -1.65, 0.55, "Mat_Car_Glass", "Site")
    for wx, wz in [(-8.82, -1.80), (-7.18, -1.80), (-8.82, 0.80), (-7.18, 0.80)]:
        add_box(f"Car_Sports_W_{wx}_{wz}", wx - 0.13, wx + 0.13, 0.04, 0.54, wz - 0.30, wz + 0.30, "Mat_Car_Wheel", "Site")

    add_box("Entry_Path", -2.5, -0.9, 0.0, 0.06, 3.4, 11.5, "Mat_Site_Deck", "Site")
    add_box("Entry_Step_1", -2.7, -0.7, 0.0, 0.225, 3.4, 3.9, "Mat_Site_Deck", "Site")
    add_box("Entry_Step_2", -2.7, -0.7, 0.225, 0.45, 3.0, 3.45, "Mat_Site_Deck", "Site")

    add_box("Comp_Back", PLOT_X[0], PLOT_X[1], 0.0, 1.5, PLOT_Z[0], PLOT_Z[0] + 0.22, "Mat_Site_Compound", "Site")
    add_box("Comp_Left", PLOT_X[0], PLOT_X[0] + 0.22, 0.0, 1.5, PLOT_Z[0], PLOT_Z[1], "Mat_Site_Compound", "Site")
    add_box("Comp_Right", PLOT_X[1] - 0.22, PLOT_X[1], 0.0, 1.5, PLOT_Z[0], PLOT_Z[1], "Mat_Site_Compound", "Site")
    add_wall_x("Comp_Front", PLOT_X[0], PLOT_X[1], PLOT_Z[1] - 0.11, 0.22, 0.0, 1.4, [(-10.2, -5.8, 0.0, 1.4), (-2.5, -0.9, 0.0, 1.4)], "Mat_Site_Compound", "Site")

    # ─── GROUND FLOOR (dedicated Floor, Ceiling, ExtWall, IntWall, Door slots!) ──
    add_box("GF_Plinth", HOUSE_X[0], HOUSE_X[1], 0.0, GF_Y - 0.01, HOUSE_Z[0], HOUSE_Z[1], "Mat_Site_Deck", "GroundFloor")
    add_box("GF_Floor_Finish", HOUSE_X[0] + 0.1, HOUSE_X[1] - 0.1, GF_Y - 0.01, GF_Y, HOUSE_Z[0] + 0.1, HOUSE_Z[1] - 0.1, "Mat_GF_Floor", "GroundFloor")

    add_wall_x("GF_Wall_Front", HOUSE_X[0], HOUSE_X[1], HOUSE_Z[1] - EXT_W * 0.5, EXT_W, GF_Y, GF_CEIL_Y, [
        (-4.3, -3.3, GF_Y + 1.0, GF_Y + 2.3),
        (-2.45, -0.95, GF_Y, GF_Y + DOOR_H),
        (1.0, 6.6, GF_Y, GF_Y + 2.5),
    ], "Mat_GF_ExtWall", "GroundFloor", record_plan=True)
    add_window_frame("GF_Win_Puja", "x", HOUSE_Z[1] - EXT_W * 0.5, -4.3, -3.3, GF_Y + 1.0, GF_Y + 2.3, "GroundFloor", panes=2)
    add_window_frame("GF_Win_LivingFront", "x", HOUSE_Z[1] - EXT_W * 0.5, 1.0, 6.6, GF_Y, GF_Y + 2.5, "GroundFloor", panes=4)

    add_box("MainDoor_Left", -2.45, -1.705, GF_Y, GF_Y + DOOR_H, 2.86, 2.94, "Mat_Door_Main", "MainDoors", pivot=(-2.45, GF_Y, 2.90))
    add_box("MainDoor_Right", -1.695, -0.95, GF_Y, GF_Y + DOOR_H, 2.86, 2.94, "Mat_Door_Main", "MainDoors", pivot=(-0.95, GF_Y, 2.90))
    PLAN["doors"].append({"hinge": [-2.45, 2.90], "radius": 0.74, "a0": 0, "a1": -90})
    PLAN["doors"].append({"hinge": [-0.95, 2.90], "radius": 0.74, "a0": 180, "a1": 270})

    add_wall_x("GF_Wall_Back", HOUSE_X[0], HOUSE_X[1], HOUSE_Z[0] + EXT_W * 0.5, EXT_W, GF_Y, GF_CEIL_Y, [
        (-4.0, -2.0, GF_Y + 0.9, GF_Y + 2.3),
        (0.2, 2.0, GF_Y + 0.9, GF_Y + 2.3),
        (4.5, 6.5, GF_Y + 1.1, GF_Y + 2.3),
    ], "Mat_GF_ExtWall", "GroundFloor", record_plan=True)
    add_window_frame("GF_Win_BedBack", "x", HOUSE_Z[0] + EXT_W * 0.5, -4.0, -2.0, GF_Y + 0.9, GF_Y + 2.3, "GroundFloor", panes=2)
    add_window_frame("GF_Win_DiningBack", "x", HOUSE_Z[0] + EXT_W * 0.5, 0.2, 2.0, GF_Y + 0.9, GF_Y + 2.3, "GroundFloor", panes=2)
    add_window_frame("GF_Win_KitchenBack", "x", HOUSE_Z[0] + EXT_W * 0.5, 4.5, 6.5, GF_Y + 1.1, GF_Y + 2.3, "GroundFloor", panes=2)

    add_wall_z("GF_Wall_Left", HOUSE_Z[0], HOUSE_Z[1], HOUSE_X[0] + EXT_W * 0.5, EXT_W, GF_Y, GF_CEIL_Y, [
        (-1.8, -0.4, GF_Y + 1.2, GF_Y + 2.6),
        (-5.8, -3.9, GF_Y + 0.9, GF_Y + 2.3),
    ], "Mat_GF_ExtWall", "GroundFloor", record_plan=True)
    add_window_frame("GF_Win_Stair", "z", HOUSE_X[0] + EXT_W * 0.5, -1.8, -0.4, GF_Y + 1.2, GF_Y + 2.6, "GroundFloor", panes=2)
    add_window_frame("GF_Win_BedLeft", "z", HOUSE_X[0] + EXT_W * 0.5, -5.8, -3.9, GF_Y + 0.9, GF_Y + 2.3, "GroundFloor", panes=2)

    add_wall_z("GF_Wall_Right", HOUSE_Z[0], HOUSE_Z[1], HOUSE_X[1] - EXT_W * 0.5, EXT_W, GF_Y, GF_CEIL_Y, [
        (-0.8, 2.0, GF_Y + 0.3, GF_Y + 2.5),
        (-5.8, -3.6, GF_Y + 1.1, GF_Y + 2.3),
    ], "Mat_GF_ExtWall", "GroundFloor", record_plan=True)
    add_window_frame("GF_Win_LivingSide", "z", HOUSE_X[1] - EXT_W * 0.5, -0.8, 2.0, GF_Y + 0.3, GF_Y + 2.5, "GroundFloor", panes=3)
    add_window_frame("GF_Win_KitchenSide", "z", HOUSE_X[1] - EXT_W * 0.5, -5.8, -3.6, GF_Y + 1.1, GF_Y + 2.3, "GroundFloor", panes=2)

    add_wall_z("GF_Int_X_m26", -2.7, 3.0, -2.6, INT_W, GF_Y, GF_CEIL_Y, [
        (1.4, 2.4, GF_Y, GF_Y + DOOR_H),
        (-2.5, 0.6, GF_Y, GF_CEIL_Y),
    ], "Mat_GF_IntWall", "GroundFloor", record_plan=True)
    PLAN["doors"].append({"hinge": [-2.6, 2.4], "radius": 1.0, "a0": 270, "a1": 180})

    add_wall_z("GF_Int_X_m08", -7.0, 3.0, -0.8, INT_W, GF_Y, GF_CEIL_Y, [
        (-4.5, -3.3, GF_Y, GF_Y + DOOR_H),
        (-1.2, 1.8, GF_Y, GF_Y + 2.6),
    ], "Mat_GF_IntWall", "GroundFloor", record_plan=True)
    add_wall_x("GF_Int_Z_08", -5.0, -2.6, 0.8, INT_W, GF_Y, GF_CEIL_Y, [], "Mat_GF_IntWall", "GroundFloor", record_plan=True)

    add_box("Puja_Mandir_Base", -4.78, -4.16, GF_Y, GF_Y + 0.82, 1.40, 2.40, "Mat_GF_Mandir", "GroundFloor")
    add_box("Puja_Mandir_Back", -4.78, -4.64, GF_Y + 0.82, GF_Y + 2.15, 1.40, 2.40, "Mat_GF_Mandir", "GroundFloor")
    add_box("Puja_Mandir_ArchTop", -4.78, -4.16, GF_Y + 2.02, GF_Y + 2.22, 1.35, 2.45, "Mat_GF_Mandir", "GroundFloor")

    add_wall_x("GF_Int_Z_m27", -5.0, -0.8, -2.7, INT_W, GF_Y, GF_CEIL_Y, [(-2.3, -1.1, GF_Y, GF_Y + DOOR_H)], "Mat_GF_IntWall", "GroundFloor", record_plan=True)
    PLAN["doors"].append({"hinge": [-2.3, -2.7], "radius": 1.2, "a0": 0, "a1": -90})

    add_wall_x("GF_Int_Z_m20", -0.8, 8.0, -2.0, INT_W, GF_Y, GF_CEIL_Y, [
        (0.0, 2.4, GF_Y, GF_Y + 2.6),
        (4.0, 5.4, GF_Y, GF_Y + DOOR_H),
    ], "Mat_GF_IntWall", "GroundFloor", record_plan=True)
    add_wall_z("GF_Int_X_30", -7.0, -2.0, 3.0, INT_W, GF_Y, GF_CEIL_Y, [(-5.2, -3.0, GF_Y, GF_Y + 2.5)], "Mat_GF_IntWall", "GroundFloor", record_plan=True)

    PLAN["labels"] = [
        {"text": "HALL",       "x": -1.7, "z": 1.35},
        {"text": "PUJA",       "x": -3.8, "z": 1.9},
        {"text": "STAIRS",     "x": -3.74, "z": -2.18},
        {"text": "BEDROOM",    "x": -2.9, "z": -4.9},
        {"text": "LIVING ROOM","x": 3.5,  "z": 0.5},
        {"text": "DINING",     "x": 1.1,  "z": -4.5},
        {"text": "KITCHEN",    "x": 5.5,  "z": -4.5},
        {"text": "CARPORT",    "x": -8.0, "z": 2.5},
        {"text": "POOL",       "x": 5.0,  "z": 7.55},
    ]

    riser_h = (UF_Y - GF_Y) / 18.0
    tread_d = 0.26
    for i in range(9):
        top_y = GF_Y + (i + 1) * riser_h
        z_a, z_b = 0.65 - (i + 1) * tread_d, 0.65 - i * tread_d
        add_box(f"Stair_F1_{i+1}", -3.70, -2.68, GF_Y + i * riser_h, top_y, z_a, z_b, "Mat_Stair_Step", "GroundFloor")
        PLAN["stairs"].append([-3.70, round(z_a, 3), -2.68, round(z_a, 3)])
    land_y = GF_Y + 9 * riser_h
    add_box("Stair_Landing", -4.80, -2.68, land_y - 0.16, land_y, -2.64, -1.69, "Mat_Stair_Step", "GroundFloor")
    _plan_rect_edges("stairs", -4.80, -2.64, -2.68, -1.69)
    for i in range(9):
        bot_y, top_y = land_y + i * riser_h, land_y + (i + 1) * riser_h
        z_a, z_b = -1.69 + i * tread_d, -1.69 + (i + 1) * tread_d
        add_box(f"Stair_F2_{i+1}", -4.80, -3.78, bot_y, top_y, z_a, z_b, "Mat_Stair_Step", "GroundFloor")
        PLAN["stairs"].append([-4.80, round(z_b, 3), -3.78, round(z_b, 3)])

    add_box("Stair_Rail_Mid_TopF1", -3.76, -3.72, GF_Y + 1.68, GF_Y + 1.74, -1.52, 0.65, "Mat_Stair_Rail", "GroundFloor")
    add_box("Stair_Rail_Mid_TopF2", -3.76, -3.72, land_y + 1.68, land_y + 1.74, -1.52, 0.65, "Mat_Stair_Rail", "GroundFloor")
    for p_idx, pz in enumerate([-1.46, -0.42, 0.58]):
        add_box(f"Stair_Rail_Post_{p_idx}", -3.76, -3.72, GF_Y + 0.10, land_y + 1.68, pz - 0.025, pz + 0.025, "Mat_Stair_Rail", "GroundFloor")

    # ─── UPPER FLOOR (light dedicated ceiling undersides + floor finish + walls!) ──
    ox0, ox1, oz0, oz1 = -4.82, -2.66, -2.64, 0.72
    add_box("UF_Slab_Rear", HOUSE_X[0], HOUSE_X[1], GF_CEIL_Y + 0.02, UF_Y, HOUSE_Z[0], oz0, "Mat_UF_Floor", "UpperFloor")
    add_box("UF_Slab_FrontHouse", HOUSE_X[0], HOUSE_X[1], GF_CEIL_Y + 0.02, UF_Y, oz1, HOUSE_Z[1], "Mat_UF_Floor", "UpperFloor")
    add_box("UF_Slab_Terrace", -0.8, 8.0, GF_CEIL_Y, UF_Y, 3.0, 5.0, "Mat_Terrace_Floor", "UpperFloor")
    add_box("UF_Slab_WestStrip", HOUSE_X[0], ox0, GF_CEIL_Y + 0.02, UF_Y, oz0, oz1, "Mat_UF_Floor", "UpperFloor")
    add_box("UF_Slab_East", ox1, HOUSE_X[1], GF_CEIL_Y + 0.02, UF_Y, oz0, oz1, "Mat_UF_Floor", "UpperFloor")

    # Dedicated light Ground-Floor ceiling liners (underside of UF slab)
    add_box("GF_Ceiling_Rear", HOUSE_X[0], HOUSE_X[1], GF_CEIL_Y, GF_CEIL_Y + 0.02, HOUSE_Z[0], oz0, "Mat_GF_Ceiling", "UpperFloor")
    add_box("GF_Ceiling_Front", HOUSE_X[0], HOUSE_X[1], GF_CEIL_Y, GF_CEIL_Y + 0.02, oz1, HOUSE_Z[1], "Mat_GF_Ceiling", "UpperFloor")
    add_box("GF_Ceiling_West", HOUSE_X[0], ox0, GF_CEIL_Y, GF_CEIL_Y + 0.02, oz0, oz1, "Mat_GF_Ceiling", "UpperFloor")
    add_box("GF_Ceiling_East", ox1, HOUSE_X[1], GF_CEIL_Y, GF_CEIL_Y + 0.02, oz0, oz1, "Mat_GF_Ceiling", "UpperFloor")

    add_box("Terrace_Glass_Front", -0.8, 8.0, UF_Y, UF_Y + 1.05, 4.94, 4.98, "Mat_Terrace_Glass", "UpperFloor")
    add_box("Terrace_Rail_Front", -0.8, 8.0, UF_Y + 1.05, UF_Y + 1.11, 4.92, 5.00, "Mat_Terrace_Rail", "UpperFloor")
    add_box("Terrace_Glass_W", -0.80, -0.76, UF_Y, UF_Y + 1.05, 3.0, 5.0, "Mat_Terrace_Glass", "UpperFloor")
    add_box("Terrace_Rail_W", -0.82, -0.74, UF_Y + 1.05, UF_Y + 1.11, 3.0, 5.0, "Mat_Terrace_Rail", "UpperFloor")
    add_box("Terrace_Glass_E", 7.96, 8.00, UF_Y, UF_Y + 1.05, 3.0, 5.0, "Mat_Terrace_Glass", "UpperFloor")
    add_box("Terrace_Rail_E", 7.94, 8.02, UF_Y + 1.05, UF_Y + 1.11, 3.0, 5.0, "Mat_Terrace_Rail", "UpperFloor")

    add_wall_x("UF_Wall_Front", HOUSE_X[0], HOUSE_X[1], HOUSE_Z[1] - EXT_W * 0.5, EXT_W, UF_Y, UF_CEIL_Y, [
        (-4.2, -3.2, UF_Y + 1.3, UF_Y + 2.3),
        (-2.2, -1.2, UF_Y + 0.5, UF_Y + 2.4),
        (0.0, 1.5, UF_Y + 0.4, UF_Y + 2.5),
        (3.2, 6.8, UF_Y, UF_Y + 2.5),
    ], "Mat_UF_ExtWall", "UpperFloor")
    add_window_frame("UF_Win_Bath", "x", HOUSE_Z[1] - EXT_W * 0.5, -4.2, -3.2, UF_Y + 1.3, UF_Y + 2.3, "UpperFloor", panes=2)
    add_window_frame("UF_Win_Corr", "x", HOUSE_Z[1] - EXT_W * 0.5, -2.2, -1.2, UF_Y + 0.5, UF_Y + 2.4, "UpperFloor", panes=1)
    add_window_frame("UF_Win_Lounge", "x", HOUSE_Z[1] - EXT_W * 0.5, 0.0, 1.5, UF_Y + 0.4, UF_Y + 2.5, "UpperFloor", panes=2)
    add_window_frame("UF_Win_TerraceFrame", "x", HOUSE_Z[1] - EXT_W * 0.5, 3.2, 6.8, UF_Y, UF_CEIL_Y - 0.5, "UpperFloor", panes=1, include_glass=False)

    add_box("TerraceDoor_Left", 3.22, 5.0, UF_Y, UF_Y + 2.48, 2.86, 2.91, "Mat_Door_Terrace", "TerraceDoors")
    add_box("TerraceDoor_Right", 5.0, 6.78, UF_Y, UF_Y + 2.48, 2.91, 2.96, "Mat_Door_Terrace", "TerraceDoors")

    add_wall_x("UF_Wall_Back", HOUSE_X[0], HOUSE_X[1], HOUSE_Z[0] + EXT_W * 0.5, EXT_W, UF_Y, UF_CEIL_Y, [
        (-4.0, -2.0, UF_Y + 0.9, UF_Y + 2.3),
        (0.2, 2.0, UF_Y + 0.9, UF_Y + 2.3),
        (4.5, 6.5, UF_Y + 1.2, UF_Y + 2.3),
    ], "Mat_UF_ExtWall", "UpperFloor")
    add_window_frame("UF_Win_KidsBack", "x", HOUSE_Z[0] + EXT_W * 0.5, -4.0, -2.0, UF_Y + 0.9, UF_Y + 2.3, "UpperFloor", panes=2)
    add_window_frame("UF_Win_StudyBack", "x", HOUSE_Z[0] + EXT_W * 0.5, 0.2, 2.0, UF_Y + 0.9, UF_Y + 2.3, "UpperFloor", panes=2)
    add_window_frame("UF_Win_MBathBack", "x", HOUSE_Z[0] + EXT_W * 0.5, 4.5, 6.5, UF_Y + 1.2, UF_Y + 2.3, "UpperFloor", panes=2)

    add_wall_z("UF_Wall_Left", HOUSE_Z[0], HOUSE_Z[1], HOUSE_X[0] + EXT_W * 0.5, EXT_W, UF_Y, UF_CEIL_Y, [
        (-1.8, -0.4, UF_Y + 0.9, UF_Y + 2.5),
        (-5.8, -3.9, UF_Y + 0.9, UF_Y + 2.3),
    ], "Mat_UF_ExtWall", "UpperFloor")
    add_window_frame("UF_Win_StairUF", "z", HOUSE_X[0] + EXT_W * 0.5, -1.8, -0.4, UF_Y + 0.9, UF_Y + 2.5, "UpperFloor", panes=2)
    add_window_frame("UF_Win_KidsLeft", "z", HOUSE_X[0] + EXT_W * 0.5, -5.8, -3.9, UF_Y + 0.9, UF_Y + 2.3, "UpperFloor", panes=2)

    add_wall_z("UF_Wall_Right", HOUSE_Z[0], HOUSE_Z[1], HOUSE_X[1] - EXT_W * 0.5, EXT_W, UF_Y, UF_CEIL_Y, [(-0.8, 1.8, UF_Y + 0.4, UF_Y + 2.5)], "Mat_UF_ExtWall", "UpperFloor")
    add_window_frame("UF_Win_MasterSide", "z", HOUSE_X[1] - EXT_W * 0.5, -0.8, 1.8, UF_Y + 0.4, UF_Y + 2.5, "UpperFloor", panes=2)

    add_wall_z("UF_Int_X_m26", -2.7, 3.0, -2.6, INT_W, UF_Y, UF_CEIL_Y, [(1.2, 2.2, UF_Y, UF_Y + DOOR_H), (-2.5, 0.7, UF_Y, UF_CEIL_Y)], "Mat_UF_IntWall", "UpperFloor")
    add_wall_z("UF_Int_X_m08", -7.0, 3.0, -0.8, INT_W, UF_Y, UF_CEIL_Y, [(-4.5, -3.3, UF_Y, UF_Y + DOOR_H), (-1.2, 1.8, UF_Y, UF_Y + 2.6)], "Mat_UF_IntWall", "UpperFloor")
    add_wall_x("UF_Int_Z_08", -5.0, -2.6, 0.8, INT_W, UF_Y, UF_CEIL_Y, [], "Mat_UF_IntWall", "UpperFloor")
    add_wall_x("UF_Int_Z_m27", -5.0, -0.8, -2.7, INT_W, UF_Y, UF_CEIL_Y, [(-2.3, -1.1, UF_Y, UF_Y + DOOR_H)], "Mat_UF_IntWall", "UpperFloor")
    add_wall_x("UF_Int_Z_m20", -0.8, 8.0, -2.0, INT_W, UF_Y, UF_CEIL_Y, [(0.0, 1.5, UF_Y, UF_Y + DOOR_H), (4.2, 5.4, UF_Y, UF_Y + DOOR_H)], "Mat_UF_IntWall", "UpperFloor")
    add_wall_z("UF_Int_X_20", -2.0, 3.0, 2.0, INT_W, UF_Y, UF_CEIL_Y, [(-0.2, 1.4, UF_Y, UF_Y + DOOR_H)], "Mat_UF_IntWall", "UpperFloor")
    add_wall_z("UF_Int_X_30", -7.0, -2.0, 3.0, INT_W, UF_Y, UF_CEIL_Y, [], "Mat_UF_IntWall", "UpperFloor")

    # ─── ROOF (with dedicated light Upper-Floor ceiling liner!) ───────────────
    add_box("UF_Ceiling_Slab", HOUSE_X[0], HOUSE_X[1], UF_CEIL_Y, UF_CEIL_Y + 0.02, HOUSE_Z[0], HOUSE_Z[1], "Mat_UF_Ceiling", "Roof")
    add_box("Roof_Slab", HOUSE_X[0] - 0.3, HOUSE_X[1] + 0.3, UF_CEIL_Y + 0.02, ROOF_TOP_Y, HOUSE_Z[0] - 0.3, HOUSE_Z[1] + 0.4, "Mat_Roof_Slab", "Roof")
    add_box("Roof_Parapet_F", HOUSE_X[0] - 0.3, HOUSE_X[1] + 0.3, ROOF_TOP_Y, ROOF_TOP_Y + 0.85, HOUSE_Z[1] + 0.22, HOUSE_Z[1] + 0.4, "Mat_Roof_Parapet", "Roof")
    add_box("Roof_Parapet_B", HOUSE_X[0] - 0.3, HOUSE_X[1] + 0.3, ROOF_TOP_Y, ROOF_TOP_Y + 0.85, HOUSE_Z[0] - 0.3, HOUSE_Z[0] - 0.12, "Mat_Roof_Parapet", "Roof")
    add_box("Roof_Parapet_L", HOUSE_X[0] - 0.3, HOUSE_X[0] - 0.12, ROOF_TOP_Y, ROOF_TOP_Y + 0.85, HOUSE_Z[0] - 0.3, HOUSE_Z[1] + 0.4, "Mat_Roof_Parapet", "Roof")
    add_box("Roof_Parapet_R", HOUSE_X[1] + 0.12, HOUSE_X[1] + 0.3, ROOF_TOP_Y, ROOF_TOP_Y + 0.85, HOUSE_Z[0] - 0.3, HOUSE_Z[1] + 0.4, "Mat_Roof_Parapet", "Roof")
    add_box("Roof_Mumty", -5.0, -2.5, ROOF_TOP_Y, ROOF_TOP_Y + 2.4, -2.8, 0.9, "Mat_Roof_Mumty", "Roof")

    # ─── SAVE EXACT UNMERGED COLLIDERS + FURNITURE ANCHORS ───────────────────
    with open(OUT_COLLIDERS_JSON, "w", encoding="utf-8") as f:
        json.dump(RAW_COLLIDERS, f, indent=2)
    with open(OUT_ANCHORS_JSON, "w", encoding="utf-8") as f:
        json.dump(export_anchor_dicts(), f, indent=2)

    add_furniture_empties()

    # ─── MERGE STATIC MESHES PER (COLLECTION, MATERIAL) & ADD UV0 + UV1 ──────
    merge_static_by_collection_and_material()

    mesh_count = sum(1 for o in bpy.data.objects if o.type == "MESH")
    empty_count = sum(1 for o in bpy.data.objects if o.type == "EMPTY")

    # ─── EXPORT MESHOPT-COMPRESSED GLB ───────────────────────────────────────
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        export_yup=True,
        export_apply=False,
        export_materials="EXPORT",
        export_meshopt_compression_enable=True,
        export_meshopt_extension="EXT_meshopt_compression",
    )

    with open(OUT_PLAN_JSON, "w", encoding="utf-8") as f:
        json.dump(PLAN, f, indent=2)

    gf_eye = round(GF_Y + EYE_H, 3)
    uf_eye = round(UF_Y + EYE_H, 3)
    stops = [
        {"t": 0.000, "room": "Architect Table", "stage": "table",   "floor": -1, "fov": 45, "pos": [0.0, 44.0, 36.8], "look": [0.0, -1.0, -1.0]},
        {"t": 0.080, "room": "Architect Table", "stage": "table",   "floor": -1, "fov": 45, "pos": [0.0, 44.0, 36.8], "look": [0.0, -1.0, -1.0]},
        {"t": 0.140, "room": "Ground Plan",     "stage": "plan",    "floor": -1, "fov": 45, "pos": [0.0, 44.0, 36.8], "look": [0.0, -1.0, -1.0]},
        {"t": 0.180, "room": "Rising Model",    "stage": "rise",    "floor": -1, "fov": 45, "pos": [-11.0, 26.0, 32.0], "look": [0.5, 1.4, -0.5]},
        {"t": 0.220, "room": "Villa Arrival",   "stage": "rise",    "floor": -1, "fov": 45, "pos": [-9.5, 8.8, 19.5],  "look": [0.0, 2.2, 1.0]},
        {"t": 0.240, "room": "Main Entrance",   "stage": "outside", "floor": 0,  "fov": 50, "pos": [-1.7, gf_eye, 6.2], "look": [-1.7, gf_eye - 0.10, 1.0]},
        {"t": 0.258, "room": "Main Door",       "stage": "outside", "floor": 0,  "fov": 58, "pos": [-1.7, gf_eye, 3.55],"look": [-1.7, gf_eye - 0.08, -1.5]},
        {"t": 0.270, "room": "Entry Hallway",   "stage": "inside",  "floor": 0,  "fov": 62, "pos": [-1.7, gf_eye, 2.25],"look": [-1.7, gf_eye - 0.08, -3.5]},
        {"t": 0.292, "room": "Entry Hallway",   "stage": "inside",  "floor": 0,  "fov": 62, "pos": [-1.7, gf_eye, 2.15],"look": [-1.7, gf_eye - 0.08, -3.5]},
        {"t": 0.308, "room": "Puja Doorway",    "stage": "inside",  "floor": 0,  "fov": 62, "pos": [-1.7, gf_eye, 1.90],"look": [-4.5, gf_eye - 0.25, 1.90]},
        {"t": 0.332, "room": "Puja Doorway",    "stage": "inside",  "floor": 0,  "fov": 62, "pos": [-1.7, gf_eye, 1.90],"look": [-4.5, gf_eye - 0.28, 1.90]},
        {"t": 0.348, "room": "Entry Hallway",   "stage": "inside",  "floor": 0,  "fov": 62, "pos": [-1.7, gf_eye, -1.8],"look": [-1.7, gf_eye - 0.10, -4.8]},
        {"t": 0.360, "room": "Ground Bedroom",  "stage": "inside",  "floor": 0,  "fov": 62, "pos": [-1.7, gf_eye, -2.7],"look": [-3.0, gf_eye - 0.15, -5.2]},
        {"t": 0.372, "room": "Ground Bedroom",  "stage": "inside",  "floor": 0,  "fov": 62, "pos": [-2.2, gf_eye, -4.0],"look": [-3.4, gf_eye - 0.25, -6.0]},
        {"t": 0.390, "room": "Ground Bedroom",  "stage": "inside",  "floor": 0,  "fov": 62, "pos": [-2.2, gf_eye, -4.0],"look": [-3.6, gf_eye - 0.25, -6.0]},
        {"t": 0.402, "room": "Entry Hallway",   "stage": "inside",  "floor": 0,  "fov": 62, "pos": [-1.7, gf_eye, -2.7],"look": [-1.7, gf_eye - 0.08, 0.2]},
        {"t": 0.414, "room": "Entry Hallway",   "stage": "inside",  "floor": 0,  "fov": 62, "pos": [-1.7, gf_eye, 0.3], "look": [2.8, gf_eye - 0.10, 0.4]},
        {"t": 0.424, "room": "Living Room",     "stage": "inside",  "floor": 0,  "fov": 62, "pos": [-0.8, gf_eye, 0.4], "look": [6.0, gf_eye - 0.15, 0.2]},
        {"t": 0.432, "room": "Living Room",     "stage": "inside",  "floor": 0,  "fov": 62, "pos": [2.1, gf_eye, 0.6],  "look": [6.55, gf_eye - 0.22, -0.3]},
        {"t": 0.450, "room": "Living Room",     "stage": "inside",  "floor": 0,  "fov": 62, "pos": [2.1, gf_eye, 0.6],  "look": [6.55, gf_eye - 0.22, -1.4]},
        {"t": 0.460, "room": "Dining",          "stage": "inside",  "floor": 0,  "fov": 62, "pos": [1.2, gf_eye, -2.0], "look": [1.2, gf_eye - 0.15, -5.2]},
        {"t": 0.468, "room": "Dining",          "stage": "inside",  "floor": 0,  "fov": 62, "pos": [1.2, gf_eye, -4.1], "look": [4.6, gf_eye - 0.15, -4.2]},
        {"t": 0.484, "room": "Dining",          "stage": "inside",  "floor": 0,  "fov": 62, "pos": [1.2, gf_eye, -4.1], "look": [4.8, gf_eye - 0.15, -4.2]},
        {"t": 0.492, "room": "Kitchen",         "stage": "inside",  "floor": 0,  "fov": 62, "pos": [3.0, gf_eye, -4.1], "look": [6.8, gf_eye - 0.18, -4.6]},
        {"t": 0.498, "room": "Kitchen",         "stage": "inside",  "floor": 0,  "fov": 62, "pos": [4.7, gf_eye, -4.1], "look": [6.9, gf_eye - 0.20, -5.8]},
        {"t": 0.504, "room": "Kitchen",         "stage": "inside",  "floor": 0,  "fov": 62, "pos": [4.7, gf_eye, -4.1], "look": [6.4, gf_eye - 0.18, -5.2]},
        {"t": 0.510, "room": "Living Room",     "stage": "inside",  "floor": 0,  "fov": 62, "pos": [4.7, gf_eye, -2.0], "look": [3.5, gf_eye - 0.10, 0.5]},
        {"t": 0.516, "room": "Living Room",     "stage": "inside",  "floor": 0,  "fov": 62, "pos": [4.5, gf_eye, 0.05], "look": [-1.2, gf_eye - 0.08, 0.05]},
        {"t": 0.526, "room": "Entry Hallway",   "stage": "inside",  "floor": 0,  "fov": 62, "pos": [-0.8, gf_eye, 0.0], "look": [-3.0, gf_eye, 0.0]},
        {"t": 0.534, "room": "Staircase",       "stage": "inside",  "floor": 0,  "fov": 62, "pos": [-3.18, round(GF_Y + 0.18 + EYE_H, 3), 0.15], "look": [-3.18, 2.05, -2.0]},
        {"t": 0.544, "room": "Staircase",       "stage": "inside",  "floor": 0,  "fov": 62, "pos": [-3.18, round(2.05 + EYE_H, 3), -2.18],       "look": [-4.29, 2.95, -1.65]},
        {"t": 0.553, "room": "Staircase",       "stage": "inside",  "floor": 0,  "fov": 62, "pos": [-4.29, round(2.05 + EYE_H, 3), -2.18],       "look": [-4.29, 3.65, 0.2]},
        {"t": 0.562, "room": "Upper Landing",   "stage": "inside",  "floor": 1,  "fov": 62, "pos": [-4.29, uf_eye, 0.12], "look": [-1.7, uf_eye - 0.08, 0.12]},
        {"t": 0.576, "room": "Upper Landing",   "stage": "inside",  "floor": 1,  "fov": 62, "pos": [-1.7, uf_eye, 0.12],  "look": [-1.7, uf_eye - 0.08, -3.5]},
        {"t": 0.594, "room": "Upper Landing",   "stage": "inside",  "floor": 1,  "fov": 62, "pos": [-1.7, uf_eye, 0.12],  "look": [-1.7, uf_eye - 0.08, -3.5]},
        {"t": 0.612, "room": "Kids Bedroom",    "stage": "inside",  "floor": 1,  "fov": 62, "pos": [-1.7, uf_eye, -2.7],  "look": [-3.3, uf_eye - 0.16, -5.2]},
        {"t": 0.634, "room": "Kids Bedroom",    "stage": "inside",  "floor": 1,  "fov": 62, "pos": [-1.7, uf_eye, -2.7],  "look": [-3.1, uf_eye - 0.16, -5.0]},
        {"t": 0.648, "room": "Upper Landing",   "stage": "inside",  "floor": 1,  "fov": 62, "pos": [-1.7, uf_eye, 0.25],  "look": [1.0, uf_eye - 0.10, 0.25]},
        {"t": 0.662, "room": "Family Lounge",   "stage": "inside",  "floor": 1,  "fov": 62, "pos": [-0.30, uf_eye, 0.25], "look": [1.2, uf_eye - 0.10, 0.45]},
        {"t": 0.678, "room": "Family Lounge",   "stage": "inside",  "floor": 1,  "fov": 62, "pos": [0.75, uf_eye, -0.4],  "look": [0.9, uf_eye - 0.15, -4.8]},
        {"t": 0.694, "room": "Study Doorway",   "stage": "inside",  "floor": 1,  "fov": 62, "pos": [0.75, uf_eye, -1.1],  "look": [1.1, uf_eye - 0.18, -5.2]},
        {"t": 0.722, "room": "Study Doorway",   "stage": "inside",  "floor": 1,  "fov": 62, "pos": [0.75, uf_eye, -1.1],  "look": [1.3, uf_eye - 0.18, -5.0]},
        {"t": 0.740, "room": "Master Bedroom",  "stage": "inside",  "floor": 1,  "fov": 62, "pos": [0.9, uf_eye, 0.55],   "look": [4.8, uf_eye - 0.10, 0.6]},
        {"t": 0.758, "room": "Master Bedroom",  "stage": "inside",  "floor": 1,  "fov": 62, "pos": [4.9, uf_eye, 0.7],    "look": [5.0, uf_eye - 0.10, 4.6]},
        {"t": 0.778, "room": "Master Bedroom",  "stage": "inside",  "floor": 1,  "fov": 60, "pos": [4.9, uf_eye, 0.7],    "look": [5.0, uf_eye - 0.10, 4.6]},
        {"t": 0.808, "room": "Front Terrace",   "stage": "outside", "floor": 1,  "fov": 56, "pos": [5.0, uf_eye, 4.0],    "look": [4.5, 1.4, 8.2]},
        {"t": 0.838, "room": "Front Terrace",   "stage": "outside", "floor": 1,  "fov": 52, "pos": [5.0, uf_eye, 4.0],    "look": [1.0, 1.4, 7.6]},
        {"t": 0.868, "room": "Exterior View",   "stage": "outside", "floor": 1,  "fov": 45, "pos": [-4.0, 6.8, 14.5],     "look": [0.5, 2.2, 1.2]},
        {"t": 0.892, "room": "Pool & Carport",  "stage": "outside", "floor": 1,  "fov": 45, "pos": [-15.0, 9.0, 22.0],    "look": [0.0, 2.0, 1.0]},
        {"t": 0.920, "room": "Pool & Carport",  "stage": "outside", "floor": 1,  "fov": 45, "pos": [-15.0, 9.0, 22.0],    "look": [0.0, 2.0, 1.0]},
        {"t": 0.960, "room": "Scale Model",     "stage": "model",   "floor": -1, "fov": 45, "pos": [-19.0, 26.0, 32.0],   "look": [0.0, 0.8, 0.0]},
        {"t": 1.000, "room": "Scale Model",     "stage": "model",   "floor": -1, "fov": 45, "pos": [-18.0, 36.0, 38.0],   "look": [0.0, 0.2, -1.0]},
    ]

    meta = {
        "units": "metres",
        "plot": {"x": list(PLOT_X), "z": list(PLOT_Z)},
        "table": {"radius": TABLE_R},
        "house": {"x": list(HOUSE_X), "z": list(HOUSE_Z), "gf_y": GF_Y, "uf_y": UF_Y, "ceil_h": CEIL_H},
        "pool": {"x": list(POOL_X), "z": list(POOL_Z)},
        "timeline": {
            "tableEnd": 0.08,
            "planStart": 0.08,
            "planEnd": 0.14,
            "riseStart": 0.14,
            "riseEnd": 0.22,
            "tourStart": 0.22,
            "tourEnd": 0.92,
            "pullbackStart": 0.92,
        },
        "doors": {
            "mainDoorRange": [0.225, 0.305],
            "terraceDoorRange": [0.770, 0.835],
        },
        "stops": stops,
    }
    with open(OUT_PATH_JSON, "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)

    print(
        f"VILLA_FOUNDATION_OK meshes={mesh_count} empties={empty_count} "
        f"materials={len(MATERIAL_SPECS)} colliders={len(RAW_COLLIDERS)} "
        f"glb_bytes={os.path.getsize(OUT_GLB)}"
    )


if __name__ == "__main__":
    build_villa()

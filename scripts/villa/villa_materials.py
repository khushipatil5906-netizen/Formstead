"""
Single-source named material slot definitions for the Formstead villa walkthrough.
Every wall, floor, ceiling, door, window, rail, table prop, and studio room surface
receives its own clear material slot ready for Phase 2 WebP PBR + baked lightmaps.
"""

import bpy

# (slot_name, rgba, roughness, alpha, metallic, emit_rgba_or_None, emit_strength)
MATERIAL_SPECS = {
    # ─── Table scene (simple warm colours allowed per user spec) ──────────────
    "Mat_Tbl_Wood":         ((0.42, 0.29, 0.19, 1.0), 0.72, 1.00, 0.00, None, 0.0),
    "Mat_Tbl_WoodDark":     ((0.28, 0.19, 0.12, 1.0), 0.68, 1.00, 0.00, None, 0.0),
    "Mat_Tbl_Paper":        ((0.95, 0.93, 0.89, 1.0), 0.95, 1.00, 0.00, None, 0.0),
    "Mat_Tbl_Trace":        ((0.92, 0.90, 0.86, 1.0), 0.88, 0.80, 0.00, None, 0.0),
    "Mat_Tbl_Tape":         ((0.86, 0.80, 0.66, 1.0), 0.85, 0.88, 0.00, None, 0.0),
    "Mat_Tbl_Dark":         ((0.14, 0.14, 0.15, 1.0), 0.55, 1.00, 0.00, None, 0.0),
    "Mat_Tbl_Brass":        ((0.72, 0.56, 0.28, 1.0), 0.34, 1.00, 0.72, None, 0.0),
    "Mat_Tbl_Steel":        ((0.62, 0.63, 0.65, 1.0), 0.38, 1.00, 0.65, None, 0.0),
    "Mat_Tbl_PencilAmber":  ((0.78, 0.56, 0.22, 1.0), 0.60, 1.00, 0.00, None, 0.0),
    "Mat_Tbl_PencilOlive":  ((0.34, 0.42, 0.32, 1.0), 0.62, 1.00, 0.00, None, 0.0),
    "Mat_Tbl_PencilTerr":   ((0.66, 0.31, 0.24, 1.0), 0.62, 1.00, 0.00, None, 0.0),
    "Mat_Tbl_PencilWood":   ((0.84, 0.71, 0.52, 1.0), 0.76, 1.00, 0.00, None, 0.0),
    "Mat_Tbl_Ruler":        ((0.88, 0.87, 0.84, 1.0), 0.48, 1.00, 0.00, None, 0.0),
    "Mat_Tbl_Acrylic":      ((0.80, 0.84, 0.87, 1.0), 0.25, 0.62, 0.00, None, 0.0),
    "Mat_Tbl_Eraser":       ((0.94, 0.92, 0.88, 1.0), 0.92, 1.00, 0.00, None, 0.0),
    "Mat_Tbl_EraserSleeve": ((0.24, 0.34, 0.46, 1.0), 0.65, 1.00, 0.00, None, 0.0),
    "Mat_Tbl_Crumb":        ((0.91, 0.89, 0.84, 1.0), 0.96, 1.00, 0.00, None, 0.0),
    "Mat_Tbl_BookRust":     ((0.50, 0.26, 0.20, 1.0), 0.82, 1.00, 0.00, None, 0.0),
    "Mat_Tbl_BookSlate":    ((0.25, 0.31, 0.37, 1.0), 0.84, 1.00, 0.00, None, 0.0),
    "Mat_Tbl_BookOchre":    ((0.64, 0.50, 0.28, 1.0), 0.82, 1.00, 0.00, None, 0.0),
    "Mat_Tbl_BookLinen":    ((0.76, 0.72, 0.64, 1.0), 0.86, 1.00, 0.00, None, 0.0),
    "Mat_Tbl_CupClay":      ((0.84, 0.80, 0.73, 1.0), 0.42, 1.00, 0.00, None, 0.0),
    "Mat_Tbl_Coffee":       ((0.14, 0.08, 0.05, 1.0), 0.18, 1.00, 0.00, None, 0.0),
    "Mat_Tbl_LampShade":    ((0.18, 0.20, 0.21, 1.0), 0.42, 1.00, 0.40, None, 0.0),
    "Mat_Tbl_LampBulb":     ((1.00, 0.88, 0.66, 1.0), 0.20, 1.00, 0.00, (1.0, 0.84, 0.58, 1.0), 4.5),
    "Mat_Tbl_TreeSage":     ((0.36, 0.43, 0.34, 1.0), 0.88, 1.00, 0.00, None, 0.0),

    # ─── Studio room surroundings (soft, dim) ─────────────────────────────────
    "Mat_Room_Floor":       ((0.28, 0.25, 0.22, 1.0), 0.88, 1.00, 0.00, None, 0.0),
    "Mat_Room_Rug":         ((0.44, 0.41, 0.37, 1.0), 0.96, 1.00, 0.00, None, 0.0),
    "Mat_Room_Wall":        ((0.31, 0.29, 0.27, 1.0), 0.95, 1.00, 0.00, None, 0.0),
    "Mat_Room_Shelf":       ((0.24, 0.18, 0.13, 1.0), 0.78, 1.00, 0.00, None, 0.0),
    "Mat_Room_ChairWood":   ((0.29, 0.21, 0.15, 1.0), 0.74, 1.00, 0.00, None, 0.0),
    "Mat_Room_ChairPad":    ((0.40, 0.38, 0.35, 1.0), 0.92, 1.00, 0.00, None, 0.0),
    "Mat_Room_Frame":       ((0.14, 0.14, 0.15, 1.0), 0.55, 1.00, 0.00, None, 0.0),
    "Mat_Room_WinGlow":     ((0.68, 0.74, 0.80, 1.0), 0.25, 1.00, 0.00, (0.64, 0.72, 0.82, 1.0), 0.85),
    "Mat_Room_PinPaper":    ((0.76, 0.74, 0.69, 1.0), 0.94, 1.00, 0.00, None, 0.0),
    "Mat_Room_PinInk":      ((0.36, 0.34, 0.32, 1.0), 0.90, 1.00, 0.00, None, 0.0),

    # ─── Villa greybox architectural slots (ready for Phase 2 PBR swaps) ─────
    "Mat_Site_Ground":      ((0.56, 0.58, 0.54, 1.0), 0.95, 1.00, 0.00, None, 0.0),
    "Mat_Site_Driveway":    ((0.44, 0.44, 0.43, 1.0), 0.88, 1.00, 0.00, None, 0.0),
    "Mat_Site_Deck":        ((0.70, 0.68, 0.64, 1.0), 0.80, 1.00, 0.00, None, 0.0),
    "Mat_Site_Compound":    ((0.80, 0.79, 0.76, 1.0), 0.88, 1.00, 0.00, None, 0.0),
    "Mat_Site_Pergola":     ((0.15, 0.15, 0.16, 1.0), 0.45, 1.00, 0.45, None, 0.0),
    "Mat_Pool_Tile":        ((0.40, 0.56, 0.66, 1.0), 0.35, 1.00, 0.00, None, 0.0),
    "Mat_Pool_Water":       ((0.68, 0.80, 0.87, 1.0), 0.10, 0.34, 0.00, None, 0.0),
    "Mat_Car_SUV":          ((0.36, 0.37, 0.39, 1.0), 0.42, 1.00, 0.35, None, 0.0),
    "Mat_Car_Sports":       ((0.50, 0.49, 0.47, 1.0), 0.40, 1.00, 0.35, None, 0.0),
    "Mat_Car_Glass":        ((0.22, 0.25, 0.28, 1.0), 0.20, 1.00, 0.20, None, 0.0),
    "Mat_Car_Wheel":        ((0.16, 0.16, 0.17, 1.0), 0.68, 1.00, 0.00, None, 0.0),

    "Mat_GF_Floor":         ((0.76, 0.74, 0.70, 1.0), 0.70, 1.00, 0.00, None, 0.0),
    "Mat_GF_Ceiling":       ((0.91, 0.90, 0.87, 1.0), 0.90, 1.00, 0.00, None, 0.0),
    "Mat_GF_ExtWall":       ((0.82, 0.81, 0.78, 1.0), 0.85, 1.00, 0.00, None, 0.0),
    "Mat_GF_IntWall":       ((0.88, 0.87, 0.84, 1.0), 0.85, 1.00, 0.00, None, 0.0),
    "Mat_GF_Mandir":        ((0.46, 0.37, 0.29, 1.0), 0.60, 1.00, 0.00, None, 0.0),
    "Mat_Door_Main":        ((0.44, 0.36, 0.29, 1.0), 0.58, 1.00, 0.00, None, 0.0),
    "Mat_Stair_Step":       ((0.58, 0.54, 0.50, 1.0), 0.72, 1.00, 0.00, None, 0.0),
    "Mat_Stair_Rail":       ((0.20, 0.20, 0.22, 1.0), 0.35, 1.00, 0.60, None, 0.0),

    "Mat_UF_Floor":         ((0.76, 0.74, 0.70, 1.0), 0.72, 1.00, 0.00, None, 0.0),
    "Mat_UF_Ceiling":       ((0.91, 0.90, 0.87, 1.0), 0.90, 1.00, 0.00, None, 0.0),
    "Mat_UF_ExtWall":       ((0.82, 0.81, 0.78, 1.0), 0.85, 1.00, 0.00, None, 0.0),
    "Mat_UF_IntWall":       ((0.88, 0.87, 0.84, 1.0), 0.85, 1.00, 0.00, None, 0.0),
    "Mat_Terrace_Floor":    ((0.68, 0.66, 0.62, 1.0), 0.78, 1.00, 0.00, None, 0.0),
    "Mat_Terrace_Glass":    ((0.72, 0.82, 0.88, 1.0), 0.12, 0.30, 0.00, None, 0.0),
    "Mat_Terrace_Rail":     ((0.18, 0.18, 0.20, 1.0), 0.35, 1.00, 0.65, None, 0.0),
    "Mat_Door_Terrace":     ((0.72, 0.82, 0.88, 1.0), 0.12, 0.34, 0.00, None, 0.0),

    "Mat_Win_Frame":        ((0.15, 0.15, 0.16, 1.0), 0.45, 1.00, 0.40, None, 0.0),
    "Mat_Win_Glass":        ((0.72, 0.82, 0.88, 1.0), 0.12, 0.28, 0.00, None, 0.0),

    "Mat_Roof_Slab":        ((0.68, 0.67, 0.64, 1.0), 0.88, 1.00, 0.00, None, 0.0),
    "Mat_Roof_Parapet":     ((0.82, 0.81, 0.78, 1.0), 0.85, 1.00, 0.00, None, 0.0),
    "Mat_Roof_Mumty":       ((0.80, 0.79, 0.76, 1.0), 0.86, 1.00, 0.00, None, 0.0),
}


def get_material(slot_name: str):
    mat = bpy.data.materials.get(slot_name)
    if mat:
        return mat
    rgba, rough, alpha, metal, emit, emit_str = MATERIAL_SPECS[slot_name]
    mat = bpy.data.materials.new(name=slot_name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = rough
        bsdf.inputs["Metallic"].default_value = metal
        if "Alpha" in bsdf.inputs:
            bsdf.inputs["Alpha"].default_value = alpha
        if emit is not None and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = emit
            bsdf.inputs["Emission Strength"].default_value = emit_str
    if alpha < 1.0 and hasattr(mat, "blend_method"):
        mat.blend_method = "BLEND"
    return mat

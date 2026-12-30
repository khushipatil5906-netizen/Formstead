"""
Single-source furniture placement anchors & footprints (Three.js metres).
Exported as named Blender Empty objects in villa_shell.glb AND as furniture_anchors.json.
Every footprint is placed strictly clear of the walkthrough camera path!
"""

GF_Y = 0.45
UF_Y = 3.65

# (id, room, floor, x, y, z, w, d, h, rotY_deg, category)
FURNITURE_ANCHORS = [
    # ─── Ground Floor ────────────────────────────────────────────────────────
    ("Furn_GF_Hall_Console",      "Entry Hallway",  0, -1.00, GF_Y,  1.20, 0.35, 1.10, 0.82,   0, "console"),
    ("Furn_GF_Puja_Mandir",       "Puja Room",      0, -4.47, GF_Y,  1.90, 0.62, 1.00, 2.22,  90, "mandir"),
    ("Furn_GF_Puja_Lamp_L",       "Puja Room",      0, -4.02, GF_Y,  1.25, 0.28, 0.28, 0.90,   0, "brass_lamp"),
    ("Furn_GF_Puja_Lamp_R",       "Puja Room",      0, -4.02, GF_Y,  2.55, 0.28, 0.28, 0.90,   0, "brass_lamp"),

    ("Furn_GF_Bed_King",          "Ground Bedroom", 0, -3.75, GF_Y, -5.85, 1.95, 2.05, 1.05,   0, "bed"),
    ("Furn_GF_Bed_Wardrobe",      "Ground Bedroom", 0, -1.35, GF_Y, -6.55, 0.60, 1.80, 2.20,   0, "wardrobe"),
    ("Furn_GF_Bed_SideTable",     "Ground Bedroom", 0, -4.55, GF_Y, -4.55, 0.45, 0.45, 0.52,   0, "side_table"),

    ("Furn_GF_Living_Sofa",       "Living Room",    0,  6.70, GF_Y,  0.55, 0.95, 2.90, 0.82, -90, "sofa"),
    ("Furn_GF_Living_CoffeeTbl",  "Living Room",    0,  5.55, GF_Y,  1.70, 0.80, 1.25, 0.42,   0, "coffee_table"),
    ("Furn_GF_Living_Rug",        "Living Room",    0,  5.60, GF_Y,  1.45, 2.60, 3.20, 0.02,   0, "rug"),
    ("Furn_GF_Living_Armchair",   "Living Room",    0,  3.50, GF_Y,  2.10, 0.82, 0.82, 0.85, 155, "armchair"),
    ("Furn_GF_Living_TVWall",     "Living Room",    0,  7.55, GF_Y,  2.05, 0.35, 1.60, 1.65, -90, "tv_unit"),

    ("Furn_GF_Dining_Table",      "Dining",         0,  1.15, GF_Y, -5.80, 1.80, 0.95, 0.76,   0, "dining_table_6"),
    ("Furn_GF_Dining_Pendant",    "Dining",         0,  1.15, GF_Y + 2.15, -5.80, 0.90, 0.40, 0.35, 0, "pendant"),

    ("Furn_GF_Kitchen_CounterN",  "Kitchen",        0,  5.50, GF_Y, -6.50, 4.40, 0.65, 0.90,   0, "kitchen_counter"),
    ("Furn_GF_Kitchen_CounterE",  "Kitchen",        0,  7.48, GF_Y, -4.40, 0.65, 3.80, 0.90, -90, "kitchen_hob_sink"),
    ("Furn_GF_Kitchen_Fridge",    "Kitchen",        0,  7.38, GF_Y, -2.55, 0.72, 0.78, 1.85, -90, "fridge"),

    # ─── Upper Floor ─────────────────────────────────────────────────────────
    ("Furn_UF_Bath_Vanity",       "Bathroom",       1, -4.45, UF_Y,  1.90, 0.55, 1.10, 0.86,  90, "vanity"),
    ("Furn_UF_Kids_Bed",          "Kids Bedroom",   1, -3.75, UF_Y, -5.85, 1.35, 2.00, 0.95,   0, "bed_single"),
    ("Furn_UF_Kids_Desk",         "Kids Bedroom",   1, -1.65, UF_Y, -6.40, 1.25, 0.60, 0.75,   0, "study_desk"),
    ("Furn_UF_Study_Desk",        "Study",          1,  1.25, UF_Y, -6.40, 1.55, 0.65, 0.75,   0, "study_desk"),
    ("Furn_UF_Study_Bookshelf",   "Study",          1,  2.65, UF_Y, -4.60, 0.42, 2.20, 2.25, -90, "bookshelf"),
    ("Furn_UF_Lounge_Loveseat",   "Family Lounge",  1,  0.60, UF_Y,  2.20, 1.80, 0.88, 0.82, 180, "loveseat"),
    ("Furn_UF_Master_Bed",        "Master Bedroom", 1,  6.70, UF_Y,  0.30, 2.05, 2.15, 1.05, -90, "bed_king"),
    ("Furn_UF_Master_Wardrobe",   "Master Bath",    1,  5.50, UF_Y, -6.55, 2.40, 0.62, 2.30,   0, "wardrobe"),
    ("Furn_UF_Terrace_Lounger_L", "Front Terrace",  1,  0.90, UF_Y,  4.05, 0.78, 1.85, 0.48,   0, "lounger"),
    ("Furn_UF_Terrace_Lounger_R", "Front Terrace",  1,  7.05, UF_Y,  4.05, 0.78, 1.85, 0.48,   0, "lounger"),

    # ─── Outside Pool Deck ───────────────────────────────────────────────────
    ("Furn_Ext_Pool_Lounger_1",   "Pool Deck",      0,  2.80, 0.06, 9.80, 1.95, 0.75, 0.45,  90, "pool_lounger"),
    ("Furn_Ext_Pool_Lounger_2",   "Pool Deck",      0,  5.60, 0.06, 9.80, 1.95, 0.75, 0.45,  90, "pool_lounger"),
]


def export_anchor_dicts():
    return [
        {
            "name": name,
            "room": room,
            "floor": floor,
            "pos": [round(x, 3), round(y, 3), round(z, 3)],
            "size": [round(w, 3), round(h, 3), round(d, 3)],
            "rotY": rot_y,
            "category": cat,
        }
        for (name, room, floor, x, y, z, w, d, h, rot_y, cat) in FURNITURE_ANCHORS
    ]

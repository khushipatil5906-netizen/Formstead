"""
Single-source furniture placement anchors & footprints (Three.js metres).
Inner wall faces verified against build_villa_greybox.py:
  Ext walls (0.20 m): left x=-4.80, right x=7.80, back z=-6.80, front z=2.80
  Int walls (0.12 m): x=-2.66/-2.54, x=-0.86/-0.74, x=1.94/2.06, x=2.94/3.06,
                      z=0.74/0.86, z=-2.76/-2.64, z=-2.06/-1.94
Convention: size = [w (X at rotY=0), h (Y), d (Z at rotY=0)].
"""

GF_Y = 0.45
UF_Y = 3.65

# (id, room, floor, x, y, z, w, d, h, rotY_deg, category)
FURNITURE_ANCHORS = [
    # ─── Ground Floor ────────────────────────────────────────────────────────
    ("Furn_GF_Hall_Console",      "Entry Hallway",  0, -2.35, GF_Y,  1.00, 0.32, 0.72, 0.82,   0, "console"),

    ("Furn_GF_Puja_Mandir",       "Puja Room",      0, -4.46, GF_Y,  1.90, 0.62, 1.00, 2.22,   0, "mandir"),
    ("Furn_GF_Puja_Lamp_L",       "Puja Room",      0, -4.16, GF_Y,  1.12, 0.24, 0.24, 0.90,   0, "brass_lamp"),
    ("Furn_GF_Puja_Lamp_R",       "Puja Room",      0, -4.16, GF_Y,  2.62, 0.24, 0.24, 0.90,   0, "brass_lamp"),

    ("Furn_GF_Bed_King",          "Ground Bedroom", 0, -3.15, GF_Y, -5.77, 1.90, 2.00, 1.05,   0, "bed"),
    ("Furn_GF_Bed_SideTable",     "Ground Bedroom", 0, -4.48, GF_Y, -6.54, 0.46, 0.46, 0.52,   0, "side_table"),
    ("Furn_GF_Bed_Wardrobe",      "Ground Bedroom", 0, -1.25, GF_Y, -5.75, 0.60, 1.85, 2.20,   0, "wardrobe"),

    # Living Room: TV on solid back wall (x 5.5..7.9, z=-1.94), sofa facing TV, coffee table between
    ("Furn_GF_Living_TVWall",     "Living Room",    0,  6.65, GF_Y, -1.72, 1.80, 0.36, 1.55,   0, "tv_unit"),
    ("Furn_GF_Living_CoffeeTbl",  "Living Room",    0,  6.55, GF_Y, -0.35, 1.25, 0.72, 0.42,   0, "coffee_table"),
    ("Furn_GF_Living_Sofa",       "Living Room",    0,  6.55, GF_Y,  1.05, 2.15, 0.92, 0.82, 180, "sofa"),
    ("Furn_GF_Living_Rug",        "Living Room",    0,  6.55, GF_Y,  0.30, 2.50, 2.70, 0.02,   0, "rug"),
    ("Furn_GF_Living_Armchair",   "Living Room",    0,  3.20, GF_Y,  1.55, 0.80, 0.80, 0.84,  45, "armchair"),

    ("Furn_GF_Dining_Table",      "Dining",         0,  1.10, GF_Y, -5.50, 1.80, 0.95, 0.76,   0, "dining_table_6"),
    ("Furn_GF_Dining_Pendant",    "Dining",         0,  1.10, GF_Y + 2.15, -5.50, 0.90, 0.40, 0.35, 0, "pendant"),

    ("Furn_GF_Kitchen_CounterN",  "Kitchen",        0,  5.40, GF_Y, -6.44, 4.50, 0.65, 0.90,   0, "kitchen_counter"),
    ("Furn_GF_Kitchen_CounterE",  "Kitchen",        0,  7.44, GF_Y, -4.52, 3.05, 0.65, 0.90,  90, "kitchen_hob_sink"),
    ("Furn_GF_Kitchen_Fridge",    "Kitchen",        0,  7.38, GF_Y, -2.52, 0.76, 0.72, 1.85,   0, "fridge"),

    # ─── Upper Floor ─────────────────────────────────────────────────────────
    ("Furn_UF_Bath_Vanity",       "Bathroom",       1, -4.49, UF_Y,  1.90, 0.55, 1.10, 0.86,   0, "vanity"),
    ("Furn_UF_Kids_Bed",          "Kids Bedroom",   1, -3.80, UF_Y, -5.77, 1.35, 2.00, 0.95,   0, "bed_single"),
    ("Furn_UF_Kids_Desk",         "Kids Bedroom",   1, -1.75, UF_Y, -6.46, 1.25, 0.60, 0.75,   0, "study_desk"),
    ("Furn_UF_Study_Desk",        "Study",          1,  1.10, UF_Y, -6.44, 1.55, 0.65, 0.75,   0, "study_desk"),
    ("Furn_UF_Study_Bookshelf",   "Study",          1,  2.70, UF_Y, -4.55, 0.42, 2.20, 2.25,   0, "bookshelf"),
    ("Furn_UF_Lounge_Loveseat",   "Family Lounge",  1,  0.60, UF_Y,  2.30, 1.80, 0.86, 0.82, 180, "loveseat"),
    ("Furn_UF_Master_Bed",        "Master Bedroom", 1,  6.72, UF_Y,  0.35, 2.10, 2.00, 1.05, -90, "bed_king"),
    # Placed along east wall so back bathroom window (x 4.5..6.5) stays completely unobstructed!
    ("Furn_UF_Master_Wardrobe",   "Master Bath",    1,  7.44, UF_Y, -4.55, 0.62, 2.40, 2.30,   0, "wardrobe"),
    ("Furn_UF_Terrace_Lounger_L", "Front Terrace",  1,  0.95, UF_Y,  4.00, 0.78, 1.80, 0.48,   0, "lounger"),
    ("Furn_UF_Terrace_Lounger_R", "Front Terrace",  1,  7.15, UF_Y,  4.00, 0.78, 1.80, 0.48,   0, "lounger"),

    # ─── Outside Pool Deck ───────────────────────────────────────────────────
    ("Furn_Ext_Pool_Lounger_1",   "Pool Deck",      0,  2.80, 0.06,  9.80, 1.95, 0.72, 0.45,   0, "pool_lounger"),
    ("Furn_Ext_Pool_Lounger_2",   "Pool Deck",      0,  5.60, 0.06,  9.80, 1.95, 0.72, 0.45,   0, "pool_lounger"),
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

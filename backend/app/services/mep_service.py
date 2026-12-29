from typing import Any


def generate_mep_plan(floor_plan: dict[str, Any]) -> dict[str, Any]:
    """
    Generates preliminary MEP (Electrical, Water Supply, Drainage) components and routing
    from the 2D floor plan geometry, and performs basic intersection/clash checks.
    """
    rooms = floor_plan.get("rooms", [])
    pw = floor_plan.get("plot_width_ft", 60.0)
    pd = floor_plan.get("plot_depth_ft", 90.0)

    electrical_nodes = []
    electrical_routes = []
    water_nodes = []
    water_routes = []
    drainage_nodes = []
    drainage_routes = []
    clashes = []

    # Main Distribution Board near Living / Staircase on Ground Floor
    living = next((r for r in rooms if r.get("floor") == 0 and r.get("room_type") == "living"), None)
    db_x = round((living["x"] + 2.0) if living else pw * 0.3, 1)
    db_y = round((living["y"] + 2.0) if living else pd * 0.2, 1)
    electrical_nodes.append({
        "id": "elec-db-main",
        "type": "Distribution Board",
        "label": "Main DB (3-Phase)",
        "floor": 0,
        "x": db_x,
        "y": db_y,
    })

    # Underground & Overhead Tanks
    ugt_x = round(max(2.0, floor_plan.get("setbacks", {}).get("left_ft", 5.0) * 0.5), 1)
    ugt_y = round(max(2.0, floor_plan.get("setbacks", {}).get("front_ft", 8.0) * 0.5), 1)
    water_nodes.append({"id": "wat-inlet", "type": "Municipal Inlet", "label": "Water Inlet", "floor": 0, "x": ugt_x, "y": 1.0})
    water_nodes.append({"id": "wat-ugt", "type": "Underground Tank", "label": "UGT (8,000 L)", "floor": 0, "x": ugt_x, "y": ugt_y})
    water_nodes.append({"id": "wat-oht", "type": "Overhead Tank", "label": "OHT (2,000 L)", "floor": max(0, floor_plan.get("floors_count", 1) - 1), "x": db_x + 4.0, "y": db_y + 4.0})
    water_routes.append({"id": "wr-inlet", "floor": 0, "points": [[ugt_x, 1.0], [ugt_x, ugt_y]]})

    # Inspection chamber in rear/side setback
    ic_x = round(pw - max(2.0, floor_plan.get("setbacks", {}).get("right_ft", 5.0) * 0.5), 1)
    ic_y = round(pd - max(2.0, floor_plan.get("setbacks", {}).get("rear_ft", 6.0) * 0.5), 1)
    drainage_nodes.append({"id": "drn-ic-1", "type": "Inspection Chamber", "label": "IC-1 (Main)", "floor": 0, "x": ic_x, "y": ic_y})
    drainage_nodes.append({"id": "drn-outlet", "type": "Sewer / Septic Outlet", "label": "Drainage Outlet", "floor": 0, "x": ic_x, "y": pd - 1.0})
    drainage_routes.append({"id": "dr-main-out", "floor": 0, "points": [[ic_x, ic_y], [ic_x, pd - 1.0]]})

    idx = 1
    for r in rooms:
        fl = r.get("floor", 0)
        cx = round(r["x"] + r["width"] / 2.0, 1)
        cy = round(r["y"] + r["height"] / 2.0, 1)
        rt = r.get("room_type", "")

        # Electrical: Light + Fan/Socket + Switchboard
        if rt not in ("parking", "balcony"):
            electrical_nodes.append({
                "id": f"elec-lt-{idx}",
                "type": "Light Point",
                "label": f"Light ({r['name']})",
                "floor": fl,
                "x": cx,
                "y": cy,
            })
            electrical_nodes.append({
                "id": f"elec-sw-{idx}",
                "type": "Switchboard",
                "label": f"SB ({r['name']})",
                "floor": fl,
                "x": round(r["x"] + 1.2, 1),
                "y": round(r["y"] + 1.5, 1),
            })
            if rt in ("living", "bedroom", "dining"):
                electrical_nodes.append({
                    "id": f"elec-fn-{idx}",
                    "type": "Fan Point",
                    "label": f"Fan ({r['name']})",
                    "floor": fl,
                    "x": round(cx + 1.5, 1),
                    "y": cy,
                })
            if rt in ("kitchen", "bedroom", "living"):
                electrical_nodes.append({
                    "id": f"elec-sk-{idx}",
                    "type": "Power Socket",
                    "label": f"16A Socket ({r['name']})",
                    "floor": fl,
                    "x": round(r["x"] + r["width"] - 1.2, 1),
                    "y": round(r["y"] + r["height"] - 1.2, 1),
                })
            electrical_routes.append({
                "id": f"er-{idx}",
                "floor": fl,
                "points": [[db_x, db_y], [round(r["x"] + 1.2, 1), round(r["y"] + 1.5, 1)], [cx, cy]],
            })

        # Water & Drainage for wet areas
        if rt in ("bathroom", "kitchen", "utility"):
            wx = round(r["x"] + r["width"] * 0.35, 1)
            wy = round(r["y"] + r["height"] * 0.35, 1)
            water_nodes.append({
                "id": f"wat-pt-{idx}",
                "type": f"{rt.title()} Water Point",
                "label": f"Water ({r['name']})",
                "floor": fl,
                "x": wx,
                "y": wy,
            })
            water_routes.append({
                "id": f"wr-{idx}",
                "floor": fl,
                "points": [[ugt_x, ugt_y], [wx, ugt_y], [wx, wy]],
            })

            dx = round(r["x"] + r["width"] * 0.72, 1)
            dy = round(r["y"] + r["height"] * 0.72, 1)
            drainage_nodes.append({
                "id": f"drn-pt-{idx}",
                "type": "Wastewater Trap",
                "label": f"Trap ({r['name']})",
                "floor": fl,
                "x": dx,
                "y": dy,
            })
            drainage_routes.append({
                "id": f"dr-{idx}",
                "floor": fl,
                "points": [[dx, dy], [ic_x, dy], [ic_x, ic_y]],
            })

        idx += 1

    # Basic clash detection: check if any electrical switchboard/socket is within 2 ft of a water/drainage point
    for en in electrical_nodes:
        for wn in water_nodes:
            if en["floor"] == wn["floor"]:
                dist = ((en["x"] - wn["x"]) ** 2 + (en["y"] - wn["y"]) ** 2) ** 0.5
                if dist < 2.5:
                    clashes.append({
                        "severity": "warning",
                        "message": f"Proximity alert on Floor {en['floor']}: {en['label']} is within {dist:.1f} ft of {wn['label']}. Maintain >= 2.5 ft wet-zone clearance.",
                    })

    return {
        "is_preliminary": True,
        "disclaimer": "Preliminary MEP concept routing. Final conduit sizing, earthing, and plumbing gradients must be certified by a licensed MEP engineer.",
        "electrical": {"color": "#DC2626", "nodes": electrical_nodes, "routes": electrical_routes},
        "water_supply": {"color": "#2563EB", "nodes": water_nodes, "routes": water_routes},
        "drainage": {"color": "#16A34A", "nodes": drainage_nodes, "routes": drainage_routes},
        "clashes": clashes,
    }

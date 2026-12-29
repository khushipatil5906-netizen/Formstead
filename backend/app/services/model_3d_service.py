from typing import Any


def build_3d_model_payload(floor_plan: dict[str, Any], materials: dict[str, Any]) -> dict[str, Any]:
    """
    Converts the 2D floor plan and selected materials into structured 3D architectural geometry
    for Three.js / React Three Fiber rendering.
    """
    rooms = floor_plan.get("rooms", [])
    floors_count = floor_plan.get("floors_count", 1)
    floor_height_ft = 10.5
    slab_thickness_ft = 0.6

    meshes = []
    for r in rooms:
        fl = r.get("floor", 0)
        y_base = fl * floor_height_ft
        meshes.append({
            "id": r["id"],
            "name": r["name"],
            "room_type": r["room_type"],
            "floor": fl,
            "x": r["x"],
            "z": r["y"],
            "width": r["width"],
            "depth": r["height"],
            "y_base": y_base,
            "wall_height": floor_height_ft - slab_thickness_ft,
            "openings": r.get("openings", []),
        })

    return {
        "plot_width_ft": floor_plan.get("plot_width_ft", 60),
        "plot_depth_ft": floor_plan.get("plot_depth_ft", 90),
        "floors_count": floors_count,
        "floor_height_ft": floor_height_ft,
        "materials": materials,
        "rooms_3d": meshes,
    }

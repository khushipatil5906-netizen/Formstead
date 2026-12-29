from typing import Any

REGIONAL_MULTIPLIERS = {
    "Metro Tier-1": 1.15,
    "Pune / Tier-1": 1.0,
    "Tier-2 City": 0.90,
    "Semi-Urban": 0.82,
}


def generate_boq(
    requirements: dict[str, Any],
    floor_plan: dict[str, Any],
    materials: dict[str, Any],
    mep: dict[str, Any],
) -> dict[str, Any]:
    """
    Calculates a dynamic 13-category Bill of Quantities (BOQ) from actual project geometry,
    selected materials, MEP node counts, and regional Indian market rates.
    """
    rooms = floor_plan.get("rooms", [])
    built_up = max(400.0, float(floor_plan.get("total_built_up_sqft", 1800.0)))
    ground_area = sum(r.get("area_sqft", 0.0) for r in rooms if r.get("floor", 0) == 0)
    if ground_area <= 0:
        ground_area = built_up / max(1, floor_plan.get("floors_count", 1))

    floors_count = int(floor_plan.get("floors_count", 1))
    regional_tier = requirements.get("regional_tier", "Pune / Tier-1")
    mult = REGIONAL_MULTIPLIERS.get(regional_tier, 1.0)

    # Geometry-derived quantities
    wall_perimeter_ft = sum(2.0 * (r.get("width", 10) + r.get("height", 10)) for r in rooms) * 0.65
    wall_area_sqft = round(wall_perimeter_ft * 10.0, 1)
    openings_count = sum(len(r.get("openings", [])) for r in rooms)
    openings_sqft = round(max(120.0, openings_count * 18.0), 1)
    bathrooms_count = max(1, sum(1 for r in rooms if r.get("room_type") == "bathroom"))
    elec_points = max(15, len(mep.get("electrical", {}).get("nodes", [])))
    water_points = max(6, len(mep.get("water_supply", {}).get("nodes", [])))

    # Material rates
    floor_rate = float(materials.get("flooring", {}).get("price_per_unit", 95))
    wall_paint_rate = float(materials.get("wall_finishes", {}).get("price_per_unit", 32))
    kitchen_rate = float(materials.get("kitchen", {}).get("price_per_unit", 2250))
    bath_rate = float(materials.get("bathroom", {}).get("price_per_unit", 145))
    ext_rate = float(materials.get("exterior", {}).get("price_per_unit", 44))
    dw_rate = float(materials.get("doors_windows", {}).get("price_per_unit", 720))

    items = [
        {
            "id": "boq-1",
            "category": "Site preparation",
            "group": "Civil",
            "description": "Site clearing, leveling, and layout marking",
            "quantity": round(ground_area * 1.25, 1),
            "unit": "sq.ft",
            "rate": round(18 * mult, 2),
        },
        {
            "id": "boq-2",
            "category": "Excavation",
            "group": "Civil",
            "description": "Foundation trench & footing earthwork excavation",
            "quantity": round(ground_area * 0.55, 1),
            "unit": "cu.ft",
            "rate": round(42 * mult, 2),
        },
        {
            "id": "boq-3",
            "category": "Foundation",
            "group": "Civil",
            "description": "PCC bed, isolated/stepped RCC footings & plinth beam",
            "quantity": round(ground_area, 1),
            "unit": "sq.ft",
            "rate": round((290 + floors_count * 45) * mult, 2),
        },
        {
            "id": "boq-4",
            "category": "RCC structure",
            "group": "Civil",
            "description": "RCC columns, beams, slabs & staircase (M25 / Fe550D)",
            "quantity": round(built_up, 1),
            "unit": "sq.ft",
            "rate": round(685 * mult, 2),
        },
        {
            "id": "boq-5",
            "category": "Brick/block masonry",
            "group": "Civil",
            "description": "AAC block / clay brick external & internal partition walls",
            "quantity": round(wall_area_sqft, 1),
            "unit": "sq.ft",
            "rate": round(115 * mult, 2),
        },
        {
            "id": "boq-6",
            "category": "Plastering",
            "group": "Civil",
            "description": "Internal gypsum/cement plaster & external sand-faced plaster",
            "quantity": round(wall_area_sqft * 1.85, 1),
            "unit": "sq.ft",
            "rate": round(48 * mult, 2),
        },
        {
            "id": "boq-7",
            "category": "Flooring",
            "group": "Finishing",
            "description": f"{materials.get('flooring', {}).get('name', 'Vitrified Tiles')} + laying & skirting",
            "quantity": round(built_up * 0.92, 1),
            "unit": "sq.ft",
            "rate": round((floor_rate + 45) * mult, 2),
        },
        {
            "id": "boq-8",
            "category": "Painting",
            "group": "Finishing",
            "description": f"Putty + {materials.get('wall_finishes', {}).get('name', 'Emulsion')} & exterior {materials.get('exterior', {}).get('name', 'Weathercoat')}",
            "quantity": round(wall_area_sqft * 1.85, 1),
            "unit": "sq.ft",
            "rate": round((wall_paint_rate + ext_rate * 0.35) * mult, 2),
        },
        {
            "id": "boq-9",
            "category": "Doors and windows",
            "group": "Finishing",
            "description": f"{materials.get('doors_windows', {}).get('name', 'UPVC / Timber')} frames, shutters & hardware",
            "quantity": openings_sqft,
            "unit": "sq.ft",
            "rate": round(dw_rate * mult, 2),
        },
        {
            "id": "boq-10",
            "category": "Electrical work",
            "group": "MEP",
            "description": "Concealed FRLS wiring, modular switches, DB & earthing",
            "quantity": elec_points,
            "unit": "points",
            "rate": round(2450 * mult, 2),
        },
        {
            "id": "boq-11",
            "category": "Plumbing",
            "group": "MEP",
            "description": "CPVC/UPVC water supply, SWR drainage lines, UGT & OHT connections",
            "quantity": water_points,
            "unit": "points",
            "rate": round(6800 * mult, 2),
        },
        {
            "id": "boq-12",
            "category": "Sanitary fittings",
            "group": "MEP",
            "description": f"WC, washbasins, diverters & {materials.get('bathroom', {}).get('name', 'bathroom fittings')}",
            "quantity": bathrooms_count,
            "unit": "sets",
            "rate": round((26000 + bath_rate * 45) * mult, 2),
        },
        {
            "id": "boq-13",
            "category": "Finishing",
            "group": "Finishing",
            "description": f"Modular kitchen ({materials.get('kitchen', {}).get('name', 'Quartz')}), railings & waterproofing",
            "quantity": round(max(65.0, built_up * 0.05), 1),
            "unit": "sq.ft",
            "rate": round(kitchen_rate * mult, 2),
        },
    ]

    return recalculate_boq_totals(items, regional_tier)


def recalculate_boq_totals(items: list[dict[str, Any]], regional_tier: str = "Pune / Tier-1") -> dict[str, Any]:
    civil_cost = 0.0
    mep_cost = 0.0
    finishing_cost = 0.0

    for item in items:
        qty = float(item.get("quantity", 0))
        rate = float(item.get("rate", 0))
        total = round(qty * rate, 2)
        item["total_amount"] = total

        grp = item.get("group", "Civil")
        if grp == "MEP":
            mep_cost += total
        elif grp == "Finishing":
            finishing_cost += total
        else:
            civil_cost += total

    subtotal = round(civil_cost + mep_cost + finishing_cost, 2)
    material_cost = round(subtotal * 0.62, 2)
    labour_cost = round(subtotal * 0.38, 2)
    contingency = round(subtotal * 0.07, 2)
    overall_cost = round(subtotal + contingency, 2)

    return {
        "is_indicative": True,
        "disclaimer": "Indicative preliminary construction estimate (±12% market variance). Not a guaranteed contractor quotation.",
        "regional_tier": regional_tier,
        "items": items,
        "summary": {
            "civil_construction_cost": round(civil_cost, 2),
            "mep_cost": round(mep_cost, 2),
            "finishing_cost": round(finishing_cost, 2),
            "material_cost": material_cost,
            "labour_cost": labour_cost,
            "subtotal": subtotal,
            "contingency_7pct": contingency,
            "estimated_overall_cost": overall_cost,
            "estimate_range_low": round(overall_cost * 0.90, 2),
            "estimate_range_high": round(overall_cost * 1.12, 2),
        },
    }

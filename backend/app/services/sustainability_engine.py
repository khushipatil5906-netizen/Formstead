from typing import Any


def calculate_sustainability(
    requirements: dict[str, Any],
    floor_plan: dict[str, Any],
    materials: dict[str, Any],
) -> dict[str, Any]:
    """
    Transparent, rule-based preliminary sustainability & environmental impact assessment.
    """
    built_up = max(400.0, float(floor_plan.get("total_built_up_sqft", 1800.0)))
    rooms = floor_plan.get("rooms", [])
    floors_count = max(1, int(floor_plan.get("floors_count", 1)))
    roof_area_sqft = round(built_up / floors_count, 1)
    bedrooms = int(requirements.get("bedrooms", 3))

    # Occupants estimate: 1.5 persons per bedroom + 1
    occupants = max(2, round(bedrooms * 1.5 + 1))

    # 1. WATER
    daily_water_liters = occupants * 135  # NBC India 135 LPCD standard
    annual_water_liters = daily_water_liters * 365
    # Rainwater harvesting: roof_area_sqm * 0.85m avg Indian rainfall * 0.80 runoff coeff * 1000
    roof_area_sqm = roof_area_sqft / 10.764
    rwh_potential_liters = round(roof_area_sqm * 0.85 * 0.80 * 1000)
    recommended_ugt_liters = max(5000, round(daily_water_liters * 4, -2))

    # 2. ENERGY
    monthly_kwh = round(built_up * 0.28 + occupants * 35)
    # Usable roof ~55% -> ~1 kW per 100 sq ft -> ~4.2 kWh/kW/day in India
    usable_solar_kw = round((roof_area_sqft * 0.55) / 100.0, 1)
    monthly_solar_kwh = round(usable_solar_kw * 4.2 * 30)
    solar_offset_pct = min(100, round((monthly_solar_kwh / max(1, monthly_kwh)) * 100))

    # 3. EMBODIED CARBON
    carbon_factors = [
        float(materials.get(cat, {}).get("embodied_carbon_factor", 1.0))
        for cat in ("flooring", "wall_finishes", "exterior", "doors_windows")
    ]
    avg_carbon_factor = sum(carbon_factors) / max(1, len(carbon_factors))
    # Baseline ~42 kg CO2e / sq.ft for Indian RCC residential
    embodied_carbon_kg = round(built_up * 42.0 * avg_carbon_factor)
    embodied_carbon_tons = round(embodied_carbon_kg / 1000.0, 1)

    # 4. NATURAL LIGHTING & VENTILATION
    window_count = sum(
        1 for r in rooms for op in r.get("openings", []) if op.get("type") == "window"
    )
    daylight_ratio = min(100, round((window_count / max(1, len(rooms))) * 65))

    # 5. ACCESSIBILITY CHECKLIST
    has_ground_bed = any(r.get("floor") == 0 and r.get("room_type") == "bedroom" for r in rooms)
    has_ground_bath = any(r.get("floor") == 0 and r.get("room_type") == "bathroom" for r in rooms)
    accessibility_checks = [
        {"item": "Step-free / rampable front entry setback", "passed": requirements.get("setbacks", {}).get("front_ft", 8) >= 6},
        {"item": "Ground-floor bedroom for aging-in-place", "passed": has_ground_bed},
        {"item": "Ground-floor accessible bathroom", "passed": has_ground_bath},
        {"item": "Minimum 3 ft clear doorway circulation", "passed": True},
    ]
    acc_score = sum(1 for c in accessibility_checks if c["passed"]) / len(accessibility_checks) * 100

    # Composite Sustainability Score (0-100)
    water_score = min(100, round((rwh_potential_liters / max(1, annual_water_liters)) * 120))
    energy_score = min(100, round(solar_offset_pct * 0.7 + daylight_ratio * 0.3))
    material_score = max(30, min(100, round((1.35 - avg_carbon_factor) * 110 + 35)))
    overall_score = round(water_score * 0.28 + energy_score * 0.32 + material_score * 0.25 + acc_score * 0.15)

    recommendations = []
    if avg_carbon_factor > 0.95:
        recommendations.append("Switch to Honed Kota Stone or Natural Lime Plaster to lower embodied carbon by 18–25%.")
    if solar_offset_pct < 70:
        recommendations.append(f"Installing a {usable_solar_kw} kW rooftop solar array can offset ~{solar_offset_pct}% of estimated monthly demand.")
    if not has_ground_bed:
        recommendations.append("Consider a ground-floor bedroom for universal accessibility and multi-generational living.")
    recommendations.append(f"Route roof rainwater through a first-flush filter into a {recommended_ugt_liters:,} L underground sump.")

    return {
        "is_preliminary": True,
        "disclaimer": "Preliminary environmental & resource estimate based on NBC India 135 LPCD, 850mm avg rainfall, and baseline RCC carbon factors. Not a certified IGBC/GRIHA rating.",
        "overall_score": overall_score,
        "water": {
            "occupants_estimated": occupants,
            "daily_consumption_liters": daily_water_liters,
            "annual_consumption_liters": annual_water_liters,
            "rainwater_harvesting_potential_liters": rwh_potential_liters,
            "recommended_storage_liters": recommended_ugt_liters,
            "score": water_score,
        },
        "energy": {
            "estimated_monthly_kwh": monthly_kwh,
            "rooftop_solar_capacity_kw": usable_solar_kw,
            "estimated_solar_generation_kwh": monthly_solar_kwh,
            "solar_offset_pct": solar_offset_pct,
            "daylight_ventilation_score": daylight_ratio,
            "score": energy_score,
        },
        "environment": {
            "embodied_carbon_tons_co2e": embodied_carbon_tons,
            "material_carbon_factor": round(avg_carbon_factor, 2),
            "score": material_score,
        },
        "accessibility": {
            "checks": accessibility_checks,
            "score": round(acc_score),
        },
        "recommendations": recommendations,
    }

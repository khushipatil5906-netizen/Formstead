UNIT_TO_SQFT = {
    "sqft": 1.0,
    "sqm": 10.7639104,
    "guntha": 1089.0,      # Standard Indian Guntha (1/40th of an acre)
    "acres": 43560.0,
}


def to_sqft(value: float, unit: str) -> float:
    factor = UNIT_TO_SQFT.get(unit, 1.0)
    return round(value * factor, 2)


def convert_all_units(sqft: float) -> dict[str, float]:
    return {
        "sqft": round(sqft, 2),
        "sqm": round(sqft / UNIT_TO_SQFT["sqm"], 2),
        "guntha": round(sqft / UNIT_TO_SQFT["guntha"], 3),
        "acres": round(sqft / UNIT_TO_SQFT["acres"], 4),
    }

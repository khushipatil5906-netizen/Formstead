import math
from typing import Any
from app.schemas import (
    FloorPlanData,
    Opening,
    ProjectRequirements,
    RoomNode,
    Setbacks,
    ValidationIssue,
    ValidationResult,
)


def _floor_count(floors_str: str) -> int:
    if floors_str == "G":
        return 1
    if floors_str == "G+1":
        return 2
    if floors_str == "G+2":
        return 3
    return 2


def generate_preliminary_floor_plan(req: ProjectRequirements) -> dict[str, Any]:
    """
    Rule-based preliminary architectural layout engine.
    Places rooms cleanly inside the setback-bounded buildable envelope across G / G+1 / G+2.
    """
    pw = req.plot_width_ft
    pd = req.plot_depth_ft
    sb = req.setbacks

    # Buildable envelope
    bx = sb.left_ft
    by = sb.front_ft
    bw = max(18.0, pw - sb.left_ft - sb.right_ft)
    bd = max(22.0, pd - sb.front_ft - sb.rear_ft)

    # Cap footprint to a realistic residential villa proportion (max ~46 ft wide x 54 ft deep)
    fp_w = min(bw, max(24.0, pw * 0.72))
    fp_d = min(bd, max(28.0, pd * 0.65))
    ox = round(bx + (bw - fp_w) / 2.0, 1)
    oy = round(by + 2.0 if by + fp_d + 2.0 <= pd - sb.rear_ft else by, 1)

    floors_n = _floor_count(req.floors)
    rooms: list[RoomNode] = []
    rid = 1

    def next_id(prefix: str) -> str:
        nonlocal rid
        val = f"{prefix}-{rid}"
        rid += 1
        return val

    # Distribute bedrooms across floors
    total_beds = req.bedrooms
    ground_beds = 1 if (floors_n == 1 or total_beds >= 3) else 0
    if floors_n == 1:
        ground_beds = total_beds
    upper_beds_remaining = max(0, total_beds - ground_beds)

    # --- GROUND FLOOR (floor = 0) ---
    # Divide depth into 3 bands: Front (32%), Middle (34%), Rear (34%)
    d_front = round(fp_d * 0.32, 1)
    d_mid = round(fp_d * 0.34, 1)
    d_rear = round(fp_d - d_front - d_mid, 1)

    # Front Band: Parking (if requested) + Living Room
    if req.parking > 0:
        park_w = round(min(fp_w * 0.36, 14.0), 1)
        liv_w = round(fp_w - park_w, 1)
        rooms.append(
            RoomNode(
                id=next_id("park"),
                name="Covered Parking / Porch",
                room_type="parking",
                floor=0,
                x=ox,
                y=oy,
                width=park_w,
                height=d_front,
                area_sqft=round(park_w * d_front, 1),
                openings=[
                    Opening(id=next_id("op"), type="door", wall="north", offset_ft=2.0, width_ft=min(9.0, park_w - 3.0)),
                ],
            )
        )
        rooms.append(
            RoomNode(
                id=next_id("liv"),
                name="Living Room",
                room_type="living",
                floor=0,
                x=round(ox + park_w, 1),
                y=oy,
                width=liv_w,
                height=d_front,
                area_sqft=round(liv_w * d_front, 1),
                openings=[
                    Opening(id=next_id("op"), type="door", wall="north", offset_ft=2.5, width_ft=3.5),
                    Opening(id=next_id("op"), type="window", wall="east", offset_ft=3.0, width_ft=5.0),
                    Opening(id=next_id("op"), type="door", wall="south", offset_ft=3.0, width_ft=4.0),
                ],
            )
        )
    else:
        rooms.append(
            RoomNode(
                id=next_id("liv"),
                name="Living Room",
                room_type="living",
                floor=0,
                x=ox,
                y=oy,
                width=fp_w,
                height=d_front,
                area_sqft=round(fp_w * d_front, 1),
                openings=[
                    Opening(id=next_id("op"), type="door", wall="north", offset_ft=4.0, width_ft=4.0),
                    Opening(id=next_id("op"), type="window", wall="east", offset_ft=3.0, width_ft=5.0),
                    Opening(id=next_id("op"), type="window", wall="west", offset_ft=3.0, width_ft=5.0),
                ],
            )
        )

    # Middle Band: Kitchen (+ Utility), Dining, Staircase (if multi-floor)
    y_mid = round(oy + d_front, 1)
    stair_w = round(min(9.0, fp_w * 0.22), 1) if (req.staircase or floors_n > 1) else 0.0
    kit_w = round((fp_w - stair_w) * 0.45, 1)
    din_w = round(fp_w - stair_w - kit_w, 1)

    if stair_w > 0:
        rooms.append(
            RoomNode(
                id=next_id("stair"),
                name="Staircase Lobby",
                room_type="staircase",
                floor=0,
                x=ox,
                y=y_mid,
                width=stair_w,
                height=d_mid,
                area_sqft=round(stair_w * d_mid, 1),
                openings=[
                    Opening(id=next_id("op"), type="window", wall="west", offset_ft=2.5, width_ft=3.0),
                    Opening(id=next_id("op"), type="door", wall="east", offset_ft=2.5, width_ft=3.0),
                ],
            )
        )

    din_x = round(ox + stair_w, 1)
    rooms.append(
        RoomNode(
            id=next_id("din"),
            name="Dining Area",
            room_type="dining",
            floor=0,
            x=din_x,
            y=y_mid,
            width=din_w,
            height=d_mid,
            area_sqft=round(din_w * d_mid, 1),
            openings=[
                Opening(id=next_id("op"), type="door", wall="north", offset_ft=2.0, width_ft=4.0),
                Opening(id=next_id("op"), type="door", wall="east", offset_ft=2.5, width_ft=3.5),
            ],
        )
    )

    kit_x = round(din_x + din_w, 1)
    if req.utility_area:
        kit_h = round(d_mid * 0.68, 1)
        util_h = round(d_mid - kit_h, 1)
        rooms.append(
            RoomNode(
                id=next_id("kit"),
                name="Kitchen",
                room_type="kitchen",
                floor=0,
                x=kit_x,
                y=y_mid,
                width=kit_w,
                height=kit_h,
                area_sqft=round(kit_w * kit_h, 1),
                openings=[
                    Opening(id=next_id("op"), type="window", wall="east", offset_ft=2.0, width_ft=4.0),
                    Opening(id=next_id("op"), type="door", wall="west", offset_ft=2.0, width_ft=3.0),
                ],
            )
        )
        rooms.append(
            RoomNode(
                id=next_id("util"),
                name="Utility / Wash",
                room_type="utility",
                floor=0,
                x=kit_x,
                y=round(y_mid + kit_h, 1),
                width=kit_w,
                height=util_h,
                area_sqft=round(kit_w * util_h, 1),
                openings=[
                    Opening(id=next_id("op"), type="door", wall="east", offset_ft=1.0, width_ft=2.8),
                ],
            )
        )
    else:
        rooms.append(
            RoomNode(
                id=next_id("kit"),
                name="Kitchen",
                room_type="kitchen",
                floor=0,
                x=kit_x,
                y=y_mid,
                width=kit_w,
                height=d_mid,
                area_sqft=round(kit_w * d_mid, 1),
                openings=[
                    Opening(id=next_id("op"), type="window", wall="east", offset_ft=2.0, width_ft=4.0),
                    Opening(id=next_id("op"), type="door", wall="west", offset_ft=2.0, width_ft=3.0),
                ],
            )
        )

    # Rear Band: Ground Bedrooms + Common/Attached Bath
    y_rear = round(y_mid + d_mid, 1)
    if ground_beds > 0:
        bath_w = round(min(7.5, fp_w * 0.22), 1)
        beds_total_w = round(fp_w - bath_w, 1)
        each_bed_w = round(beds_total_w / ground_beds, 1)
        for i in range(ground_beds):
            bx_i = round(ox + i * each_bed_w, 1)
            w_i = each_bed_w if i < ground_beds - 1 else round(beds_total_w - each_bed_w * i, 1)
            rooms.append(
                RoomNode(
                    id=next_id("bed"),
                    name="Guest Bedroom" if floors_n > 1 else f"Bedroom {i + 1}",
                    room_type="bedroom",
                    floor=0,
                    x=bx_i,
                    y=y_rear,
                    width=w_i,
                    height=d_rear,
                    area_sqft=round(w_i * d_rear, 1),
                    openings=[
                        Opening(id=next_id("op"), type="door", wall="north", offset_ft=2.0, width_ft=3.0),
                        Opening(id=next_id("op"), type="window", wall="south", offset_ft=2.5, width_ft=4.0),
                    ],
                )
            )
        rooms.append(
            RoomNode(
                id=next_id("bath"),
                name="Bathroom 1",
                room_type="bathroom",
                floor=0,
                x=round(ox + beds_total_w, 1),
                y=y_rear,
                width=bath_w,
                height=d_rear,
                area_sqft=round(bath_w * d_rear, 1),
                openings=[
                    Opening(id=next_id("op"), type="door", wall="west", offset_ft=1.5, width_ft=2.5),
                    Opening(id=next_id("op"), type="window", wall="south", offset_ft=1.5, width_ft=2.0),
                ],
            )
        )
    else:
        # Family Lounge / Study + Powder Bath
        bath_w = round(min(7.5, fp_w * 0.22), 1)
        lounge_w = round(fp_w - bath_w, 1)
        rooms.append(
            RoomNode(
                id=next_id("fam"),
                name="Family Lounge / Study",
                room_type="living",
                floor=0,
                x=ox,
                y=y_rear,
                width=lounge_w,
                height=d_rear,
                area_sqft=round(lounge_w * d_rear, 1),
                openings=[
                    Opening(id=next_id("op"), type="door", wall="north", offset_ft=2.5, width_ft=3.5),
                    Opening(id=next_id("op"), type="window", wall="south", offset_ft=3.0, width_ft=4.5),
                ],
            )
        )
        rooms.append(
            RoomNode(
                id=next_id("bath"),
                name="Powder / Common Bath",
                room_type="bathroom",
                floor=0,
                x=round(ox + lounge_w, 1),
                y=y_rear,
                width=bath_w,
                height=d_rear,
                area_sqft=round(bath_w * d_rear, 1),
                openings=[
                    Opening(id=next_id("op"), type="door", wall="west", offset_ft=1.5, width_ft=2.5),
                ],
            )
        )

    # --- UPPER FLOORS (floor = 1, 2) ---
    bed_counter = ground_beds + 1
    bath_counter = 2
    balcony_remaining = req.balcony

    for fl in range(1, floors_n):
        floors_left = floors_n - fl
        beds_here = max(1, math.ceil(upper_beds_remaining / floors_left)) if upper_beds_remaining > 0 else 1
        upper_beds_remaining = max(0, upper_beds_remaining - beds_here)

        # Front band on upper floor: Master / Bedroom + Balcony
        bal_h = round(min(6.0, d_front * 0.42), 1) if balcony_remaining > 0 else 0.0
        if balcony_remaining > 0:
            balcony_remaining -= 1
            rooms.append(
                RoomNode(
                    id=next_id("bal"),
                    name=f"Balcony {fl}",
                    room_type="balcony",
                    floor=fl,
                    x=ox,
                    y=oy,
                    width=round(fp_w * 0.55, 1),
                    height=bal_h,
                    area_sqft=round(fp_w * 0.55 * bal_h, 1),
                    openings=[
                        Opening(id=next_id("op"), type="door", wall="south", offset_ft=2.0, width_ft=4.5),
                    ],
                )
            )

        # Master Bedroom on upper floor
        mb_y = round(oy + bal_h, 1)
        mb_h = round(d_front + d_mid * 0.4 - bal_h, 1)
        mb_bath_w = round(min(7.5, fp_w * 0.24), 1)
        mb_w = round(fp_w - mb_bath_w, 1)
        rooms.append(
            RoomNode(
                id=next_id("bed"),
                name=f"Master Bedroom" if fl == 1 else f"Bedroom {bed_counter}",
                room_type="bedroom",
                floor=fl,
                x=ox,
                y=mb_y,
                width=mb_w,
                height=mb_h,
                area_sqft=round(mb_w * mb_h, 1),
                openings=[
                    Opening(id=next_id("op"), type="door", wall="south", offset_ft=2.5, width_ft=3.0),
                    Opening(id=next_id("op"), type="window", wall="east", offset_ft=2.0, width_ft=4.5),
                ],
            )
        )
        bed_counter += 1
        rooms.append(
            RoomNode(
                id=next_id("bath"),
                name=f"Bathroom {bath_counter}",
                room_type="bathroom",
                floor=fl,
                x=round(ox + mb_w, 1),
                y=mb_y,
                width=mb_bath_w,
                height=mb_h,
                area_sqft=round(mb_bath_w * mb_h, 1),
                openings=[
                    Opening(id=next_id("op"), type="door", wall="west", offset_ft=1.5, width_ft=2.5),
                    Opening(id=next_id("op"), type="window", wall="east", offset_ft=1.5, width_ft=2.0),
                ],
            )
        )
        bath_counter += 1

        # Middle landing + Staircase
        land_y = round(mb_y + mb_h, 1)
        land_h = round(d_mid * 0.6, 1)
        st_w = round(min(9.0, fp_w * 0.24), 1)
        rooms.append(
            RoomNode(
                id=next_id("stair"),
                name="Staircase Landing",
                room_type="staircase",
                floor=fl,
                x=ox,
                y=land_y,
                width=st_w,
                height=land_h,
                area_sqft=round(st_w * land_h, 1),
                openings=[
                    Opening(id=next_id("op"), type="window", wall="west", offset_ft=1.5, width_ft=3.0),
                ],
            )
        )
        rooms.append(
            RoomNode(
                id=next_id("lounge"),
                name="Upper Family Lounge",
                room_type="living",
                floor=fl,
                x=round(ox + st_w, 1),
                y=land_y,
                width=round(fp_w - st_w, 1),
                height=land_h,
                area_sqft=round((fp_w - st_w) * land_h, 1),
                openings=[
                    Opening(id=next_id("op"), type="door", wall="west", offset_ft=1.5, width_ft=3.5),
                    Opening(id=next_id("op"), type="window", wall="east", offset_ft=2.0, width_ft=4.0),
                ],
            )
        )

        # Rear band on upper floor: remaining bedrooms + bath
        rear_y = round(land_y + land_h, 1)
        rear_h = round(oy + fp_d - rear_y, 1)
        extra_beds = max(1, beds_here - 1)
        rb_bath_w = round(min(7.5, fp_w * 0.22), 1)
        rb_total_w = round(fp_w - rb_bath_w, 1)
        each_w = round(rb_total_w / extra_beds, 1)
        for j in range(extra_beds):
            w_j = each_w if j < extra_beds - 1 else round(rb_total_w - each_w * j, 1)
            rooms.append(
                RoomNode(
                    id=next_id("bed"),
                    name=f"Bedroom {bed_counter}",
                    room_type="bedroom",
                    floor=fl,
                    x=round(ox + j * each_w, 1),
                    y=rear_y,
                    width=w_j,
                    height=rear_h,
                    area_sqft=round(w_j * rear_h, 1),
                    openings=[
                        Opening(id=next_id("op"), type="door", wall="north", offset_ft=2.0, width_ft=3.0),
                        Opening(id=next_id("op"), type="window", wall="south", offset_ft=2.5, width_ft=4.0),
                    ],
                )
            )
            bed_counter += 1
        rooms.append(
            RoomNode(
                id=next_id("bath"),
                name=f"Bathroom {bath_counter}",
                room_type="bathroom",
                floor=fl,
                x=round(ox + rb_total_w, 1),
                y=rear_y,
                width=rb_bath_w,
                height=rear_h,
                area_sqft=round(rb_bath_w * rear_h, 1),
                openings=[
                    Opening(id=next_id("op"), type="door", wall="west", offset_ft=1.5, width_ft=2.5),
                ],
            )
        )
        bath_counter += 1

    total_built_up = round(sum(r.area_sqft for r in rooms), 1)
    ground_area = sum(r.area_sqft for r in rooms if r.floor == 0)
    plot_area = pw * pd
    ground_cov = round((ground_area / plot_area) * 100.0, 1) if plot_area > 0 else 0.0

    plan = FloorPlanData(
        plot_width_ft=pw,
        plot_depth_ft=pd,
        setbacks=sb,
        road_facing=req.road_facing,
        floors_count=floors_n,
        total_built_up_sqft=total_built_up,
        ground_coverage_pct=ground_cov,
        rooms=rooms,
    )
    return plan.model_dump()


def validate_floor_plan(plan_dict: dict[str, Any]) -> dict[str, Any]:
    """
    Performs geometric validation on a 2D floor plan:
    - Room overlap detection
    - Building boundary validation
    - Setback validation
    - Room dimension checks
    - Basic connectivity checks
    """
    plan = FloorPlanData(**plan_dict)
    issues: list[ValidationIssue] = []
    passed = 0

    pw = plan.plot_width_ft
    pd = plan.plot_depth_ft
    sb = plan.setbacks

    # Group rooms by floor
    floors: dict[int, list[RoomNode]] = {}
    for r in plan.rooms:
        floors.setdefault(r.floor, []).append(r)

    # 1. Plot boundary & Setback checks
    for r in plan.rooms:
        if r.x < -0.05 or r.y < -0.05 or r.x + r.width > pw + 0.05 or r.y + r.height > pd + 0.05:
            issues.append(
                ValidationIssue(
                    severity="red",
                    code="OUT_OF_PLOT",
                    message=f"{r.name} (Floor {r.floor}) extends outside the plot boundary.",
                    room_id=r.id,
                    floor=r.floor,
                )
            )
        else:
            passed += 1

        if (
            r.x < sb.left_ft - 0.05
            or r.y < sb.front_ft - 0.05
            or (r.x + r.width) > (pw - sb.right_ft + 0.05)
            or (r.y + r.height) > (pd - sb.rear_ft + 0.05)
        ):
            issues.append(
                ValidationIssue(
                    severity="red" if r.room_type != "balcony" else "yellow",
                    code="SETBACK_VIOLATION",
                    message=f"{r.name} (Floor {r.floor}) encroaches into required setback zone.",
                    room_id=r.id,
                    floor=r.floor,
                )
            )
        else:
            passed += 1

    # 2. Room overlap detection per floor
    for fl, fl_rooms in floors.items():
        for i in range(len(fl_rooms)):
            for j in range(i + 1, len(fl_rooms)):
                a = fl_rooms[i]
                b = fl_rooms[j]
                ix = max(0.0, min(a.x + a.width, b.x + b.width) - max(a.x, b.x))
                iy = max(0.0, min(a.y + a.height, b.y + b.height) - max(a.y, b.y))
                overlap_area = ix * iy
                if overlap_area > 0.25:
                    issues.append(
                        ValidationIssue(
                            severity="red",
                            code="ROOM_OVERLAP",
                            message=f"{a.name} overlaps with {b.name} on Floor {fl} by {overlap_area:.1f} sq.ft.",
                            room_id=a.id,
                            floor=fl,
                        )
                    )
                else:
                    passed += 1

    # 3. Minimum room dimensions
    min_dims = {
        "bedroom": (8.5, 90.0),
        "living": (10.0, 120.0),
        "kitchen": (6.5, 55.0),
        "bathroom": (4.0, 22.0),
        "dining": (7.5, 70.0),
    }
    for r in plan.rooms:
        if r.room_type in min_dims:
            min_side, min_area = min_dims[r.room_type]
            short_side = min(r.width, r.height)
            area = r.width * r.height
            if short_side < min_side or area < min_area:
                issues.append(
                    ValidationIssue(
                        severity="yellow",
                        code="MIN_DIMENSION",
                        message=f"{r.name} ({r.width}x{r.height} ft, {area:.0f} sq.ft) is below recommended NBC/architectural minimum ({min_side} ft side / {min_area:.0f} sq.ft).",
                        room_id=r.id,
                        floor=r.floor,
                    )
                )
            else:
                passed += 1

    # 4. Basic connectivity & circulation check
    if plan.floors_count > 1:
        stair_floors = {r.floor for r in plan.rooms if r.room_type == "staircase"}
        if 0 not in stair_floors:
            issues.append(
                ValidationIssue(
                    severity="red",
                    code="MISSING_STAIRCASE",
                    message="Multi-floor building is missing a staircase on the Ground Floor.",
                    floor=0,
                )
            )
        else:
            passed += 1

    for fl, fl_rooms in floors.items():
        if len(fl_rooms) > 1:
            # Check that each room touches at least one other room (tolerance 0.5 ft)
            for r in fl_rooms:
                touches = False
                for other in fl_rooms:
                    if other.id == r.id:
                        continue
                    gap_x = max(0.0, max(r.x, other.x) - min(r.x + r.width, other.x + other.width))
                    gap_y = max(0.0, max(r.y, other.y) - min(r.y + r.height, other.y + other.height))
                    if gap_x <= 0.5 and gap_y <= 0.5:
                        touches = True
                        break
                if not touches:
                    issues.append(
                        ValidationIssue(
                            severity="yellow",
                            code="ISOLATED_ROOM",
                            message=f"{r.name} (Floor {fl}) appears disconnected from adjacent rooms.",
                            room_id=r.id,
                            floor=fl,
                        )
                    )
                else:
                    passed += 1

    error_count = sum(1 for i in issues if i.severity == "red")
    warning_count = sum(1 for i in issues if i.severity == "yellow")

    if error_count > 0:
        status_label = "Geometry Issue"
        color = "red"
    elif warning_count > 0:
        status_label = "Warning"
        color = "yellow"
    else:
        status_label = "Validated"
        color = "green"
        issues.append(
            ValidationIssue(
                severity="green",
                code="ALL_CHECKS_PASSED",
                message="All boundary, setback, overlap, dimension, and connectivity checks passed.",
            )
        )

    res = ValidationResult(
        status=status_label,
        overall_color=color,
        passed_checks=passed,
        warning_count=warning_count,
        error_count=error_count,
        issues=issues,
    )
    return res.model_dump()

import io
from datetime import datetime
from typing import Any

from reportlab.graphics.shapes import Drawing, Rect, String as DrawingString
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

FOREST = colors.HexColor("#143D2B")
EMERALD = colors.HexColor("#1F7A52")
ARCH_BLUE = colors.HexColor("#3B6E8C")
CHARCOAL = colors.HexColor("#111827")
MUTED = colors.HexColor("#4B5563")
BORDER = colors.HexColor("#D1D5DB")
BG_LIGHT = colors.HexColor("#F4F6F4")


def format_inr(amount: float) -> str:
    """Format number in Indian numbering system (Lakhs/Crores)."""
    n = int(round(amount))
    s = str(abs(n))
    if len(s) <= 3:
        res = s
    else:
        last3 = s[-3:]
        rest = s[:-3]
        parts = []
        while len(rest) > 2:
            parts.insert(0, rest[-2:])
            rest = rest[:-2]
        if rest:
            parts.insert(0, rest)
        res = ",".join(parts) + "," + last3
    return f"Rs. {'-' if n < 0 else ''}{res}"


def _draw_floor_plan_vector(floor_plan: dict[str, Any], floor_num: int) -> Drawing:
    pw = max(20.0, float(floor_plan.get("plot_width_ft", 60)))
    pd = max(20.0, float(floor_plan.get("plot_depth_ft", 90)))

    max_w = 165 * mm
    max_h = 115 * mm
    scale = min(max_w / pw, max_h / pd)

    dw = pw * scale
    dh = pd * scale
    d = Drawing(dw, dh + 12)

    # Plot boundary
    d.add(Rect(0, 0, dw, dh, fillColor=colors.HexColor("#F8F9F7"), strokeColor=CHARCOAL, strokeWidth=1.2))

    # Setback box
    sb = floor_plan.get("setbacks", {})
    lx = sb.get("left_ft", 5) * scale
    rx = sb.get("right_ft", 5) * scale
    fy = sb.get("front_ft", 8) * scale
    ry = sb.get("rear_ft", 6) * scale
    d.add(
        Rect(
            lx,
            ry,
            max(1, dw - lx - rx),
            max(1, dh - fy - ry),
            fillColor=None,
            strokeColor=EMERALD,
            strokeWidth=0.6,
            strokeDashArray=[3, 3],
        )
    )

    room_colors = {
        "living": colors.HexColor("#E8F2EC"),
        "dining": colors.HexColor("#EEF4F8"),
        "kitchen": colors.HexColor("#FDF3E7"),
        "bedroom": colors.HexColor("#F3F4F6"),
        "bathroom": colors.HexColor("#E0F2FE"),
        "parking": colors.HexColor("#E5E7EB"),
        "staircase": colors.HexColor("#FDE68A"),
        "balcony": colors.HexColor("#DCFCE7"),
        "utility": colors.HexColor("#F1F5F9"),
    }

    for r in floor_plan.get("rooms", []):
        if r.get("floor", 0) != floor_num:
            continue
        rx_pos = r["x"] * scale
        # Flip Y for PDF coordinates (origin bottom-left)
        ry_pos = dh - (r["y"] + r["height"]) * scale
        rw = r["width"] * scale
        rh = r["height"] * scale
        fill = room_colors.get(r.get("room_type", ""), colors.white)
        d.add(Rect(rx_pos, ry_pos, rw, rh, fillColor=fill, strokeColor=FOREST, strokeWidth=1.0))
        label = r["name"][:16]
        d.add(
            DrawingString(
                rx_pos + rw / 2,
                ry_pos + rh / 2 + 2,
                label,
                fontSize=6.5,
                textAnchor="middle",
                fillColor=CHARCOAL,
            )
        )
        d.add(
            DrawingString(
                rx_pos + rw / 2,
                ry_pos + rh / 2 - 6,
                f"{r['width']}x{r['height']} ft",
                fontSize=5.5,
                textAnchor="middle",
                fillColor=MUTED,
            )
        )

    return d


def _header_footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(MUTED)
    canvas.drawString(18 * mm, 12 * mm, "FORMSTEAD - Residential Concept & Feasibility Studio | Preliminary Concept Report")
    canvas.drawRightString(A4[0] - 18 * mm, 12 * mm, f"Page {doc.page}")
    canvas.restoreState()


def generate_project_pdf(project_data: dict[str, Any]) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=18 * mm,
        bottomMargin=20 * mm,
        title=f"FORMSTEAD Feasibility Report - {project_data.get('name', 'Project')}",
    )

    styles = getSampleStyleSheet()
    h1 = ParagraphStyle("FH1", parent=styles["Heading1"], fontSize=18, textColor=FOREST, spaceAfter=8)
    h2 = ParagraphStyle("FH2", parent=styles["Heading2"], fontSize=13, textColor=FOREST, spaceBefore=12, spaceAfter=6)
    body = ParagraphStyle("FBody", parent=styles["Normal"], fontSize=9.5, textColor=CHARCOAL, leading=14)
    muted_style = ParagraphStyle("FMuted", parent=styles["Normal"], fontSize=8.5, textColor=MUTED, leading=12)

    story = []

    # --- COVER PAGE ---
    story.append(Spacer(1, 25 * mm))
    story.append(Paragraph("FORMSTEAD", ParagraphStyle("Brand", fontSize=11, textColor=EMERALD, fontName="Helvetica-Bold")))
    story.append(Paragraph("Residential Concept &amp; Feasibility Report", ParagraphStyle("CoverTitle", fontSize=24, textColor=FOREST, fontName="Helvetica-Bold", spaceBefore=6, spaceAfter=10)))
    story.append(Paragraph(project_data.get("name", "Untitled Residence"), ParagraphStyle("ProjName", fontSize=16, textColor=CHARCOAL, spaceAfter=18)))

    req = project_data.get("requirements_json", {})
    fp = project_data.get("floor_plan_json", {})
    val = project_data.get("validation_json", {})
    mep = project_data.get("mep_json", {})
    mats = project_data.get("materials_json", {})
    boq = project_data.get("boq_json", {})
    sust = project_data.get("sustainability_json", {})

    meta_table = Table(
        [
            ["Location", project_data.get("location", "India")],
            ["Building Type & Style", f"{project_data.get('building_type', 'Villa')} | {project_data.get('design_style', 'Contemporary')}"],
            ["Configuration & Floors", f"{project_data.get('configuration', '3 BHK')} | {project_data.get('floors', 'G+1')}"],
            ["Plot Area", f"{project_data.get('plot_area_input', 0)} {project_data.get('plot_unit', 'sqft')} ({project_data.get('plot_area_sqft', 0):,.0f} sq.ft)"],
            ["Total Built-Up Area", f"{fp.get('total_built_up_sqft', 0):,.0f} sq.ft"],
            ["Indicative Project Cost", format_inr(project_data.get("estimated_cost_inr", 0))],
            ["Sustainability Score", f"{project_data.get('sustainability_score', 0):.0f} / 100 (Preliminary)"],
            ["Generated On", datetime.now().strftime("%d %b %Y, %I:%M %p")],
        ],
        colWidths=[55 * mm, 115 * mm],
    )
    meta_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), BG_LIGHT),
        ("TEXTCOLOR", (0, 0), (0, -1), FOREST),
        ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9.5),
        ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
        ("PADDING", (0, 0), (-1, -1), 7),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 20 * mm))
    story.append(Paragraph(
        "IMPORTANT NOTICE: This document is a preliminary concept and feasibility study generated by FORMSTEAD. "
        "Floor plans, MEP routes, BOQ costs, and sustainability metrics are indicative planning estimates and must be "
        "validated by licensed architects, structural engineers, and quantity surveyors before construction.",
        muted_style,
    ))
    story.append(PageBreak())

    # --- TABLE OF CONTENTS ---
    story.append(Paragraph("Table of Contents", h1))
    toc_items = [
        "1. Project Overview & Plot Requirements",
        "2. 2D Concept Floor Plans & Room-Wise Area Statement",
        "3. Geometry Validation Summary",
        "4. Preliminary MEP Services Summary",
        "5. Selected Materials & Finishes",
        "6. Bill of Quantities (BOQ) & Cost Estimation",
        "7. Sustainability & Environmental Impact Assessment",
        "8. Recommendations, Assumptions & Limitations",
    ]
    for item in toc_items:
        story.append(Paragraph(item, body))
        story.append(Spacer(1, 3))
    story.append(Spacer(1, 10))

    # --- 1. PROJECT OVERVIEW ---
    story.append(Paragraph("1. Project Overview &amp; Plot Requirements", h2))
    sb = req.get("setbacks", {})
    req_table = Table(
        [
            ["Plot Dimensions", f"{project_data.get('plot_width_ft', 0)} ft x {project_data.get('plot_depth_ft', 0)} ft", "Plot Shape", req.get("plot_shape", "Rectangular")],
            ["Road Facing", req.get("road_facing", "East"), "Orientation", req.get("building_orientation", "East")],
            ["Setbacks (F/R/L/R)", f"{sb.get('front_ft', 0)} / {sb.get('rear_ft', 0)} / {sb.get('left_ft', 0)} / {sb.get('right_ft', 0)} ft", "Regional Tier", req.get("regional_tier", "Pune / Tier-1")],
            ["Bedrooms / Baths", f"{req.get('bedrooms', 3)} Bed / {req.get('bathrooms', 3)} Bath", "Parking / Balconies", f"{req.get('parking', 1)} Car / {req.get('balcony', 1)} Balconies"],
        ],
        colWidths=[38 * mm, 47 * mm, 38 * mm, 47 * mm],
    )
    req_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), BG_LIGHT),
        ("BACKGROUND", (2, 0), (2, -1), BG_LIGHT),
        ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
        ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 8.5),
        ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
        ("PADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(req_table)

    # --- 2. 2D FLOOR PLANS & AREA STATEMENT ---
    story.append(Paragraph("2. 2D Concept Floor Plans &amp; Room-Wise Area Statement", h2))
    floors_count = int(fp.get("floors_count", 1))
    for fl in range(floors_count):
        fl_label = "Ground Floor" if fl == 0 else f"Floor {fl}"
        story.append(Paragraph(fl_label, ParagraphStyle("FL", fontSize=10, fontName="Helvetica-Bold", textColor=ARCH_BLUE, spaceBefore=6, spaceAfter=4)))
        story.append(_draw_floor_plan_vector(fp, fl))
        story.append(Spacer(1, 6))

    room_rows = [["Floor", "Room Name", "Type", "Dimensions (ft)", "Area (sq.ft)"]]
    for r in fp.get("rooms", []):
        fl_name = "Ground" if r.get("floor", 0) == 0 else f"Floor {r.get('floor')}"
        room_rows.append([fl_name, r["name"], r["room_type"].title(), f"{r['width']} x {r['height']}", f"{r['area_sqft']:.1f}"])
    room_table = Table(room_rows, colWidths=[24 * mm, 62 * mm, 30 * mm, 30 * mm, 24 * mm])
    room_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), FOREST),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("GRID", (0, 0), (-1, -1), 0.4, BORDER),
        ("PADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(room_table)
    story.append(PageBreak())

    # --- 3. GEOMETRY VALIDATION ---
    story.append(Paragraph("3. Geometry Validation Summary", h2))
    story.append(Paragraph(
        f"Validation Status: <b>{val.get('status', 'Pending')}</b> | Passed Checks: {val.get('passed_checks', 0)} | "
        f"Warnings: {val.get('warning_count', 0)} | Errors: {val.get('error_count', 0)}",
        body,
    ))
    for iss in val.get("issues", [])[:10]:
        story.append(Paragraph(f"- [{iss.get('severity', '').upper()}] {iss.get('message', '')}", muted_style))

    # --- 4. MEP SUMMARY ---
    story.append(Paragraph("4. Preliminary MEP Services Summary", h2))
    e_cnt = len(mep.get("electrical", {}).get("nodes", []))
    w_cnt = len(mep.get("water_supply", {}).get("nodes", []))
    d_cnt = len(mep.get("drainage", {}).get("nodes", []))
    c_cnt = len(mep.get("clashes", []))
    story.append(Paragraph(
        f"Electrical Nodes: {e_cnt} (DB, Lights, Fans, Switchboards, Sockets) | "
        f"Water Supply Nodes: {w_cnt} (Inlet, UGT, OHT, Fixtures) | "
        f"Drainage Nodes: {d_cnt} (Traps, Inspection Chambers) | Proximity Alerts: {c_cnt}",
        body,
    ))

    # --- 5. MATERIAL SELECTIONS ---
    story.append(Paragraph("5. Selected Materials &amp; Finishes", h2))
    mat_rows = [["Category", "Selected Material", "Indicative Rate"]]
    for cat, m in mats.items():
        mat_rows.append([cat.replace("_", " ").title(), m.get("name", "-"), f"Rs. {m.get('price_per_unit', 0)} / {m.get('unit', 'sq.ft')}"])
    mat_table = Table(mat_rows, colWidths=[38 * mm, 92 * mm, 40 * mm])
    mat_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), FOREST),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("GRID", (0, 0), (-1, -1), 0.4, BORDER),
        ("PADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(mat_table)

    # --- 6. BOQ & COST ESTIMATION ---
    story.append(Paragraph("6. Bill of Quantities (BOQ) &amp; Cost Estimation", h2))
    boq_rows = [["Category", "Qty", "Unit", "Rate (Rs.)", "Total (Rs.)"]]
    for item in boq.get("items", []):
        boq_rows.append([
            item["category"],
            f"{item['quantity']:,.1f}",
            item["unit"],
            f"{item['rate']:,.0f}",
            format_inr(item.get("total_amount", 0)),
        ])
    boq_summary = boq.get("summary", {})
    boq_rows.append(["Contingency (7%)", "", "", "", format_inr(boq_summary.get("contingency_7pct", 0))])
    boq_rows.append(["Estimated Overall Project Cost", "", "", "", format_inr(boq_summary.get("estimated_overall_cost", 0))])

    boq_table = Table(boq_rows, colWidths=[58 * mm, 22 * mm, 20 * mm, 30 * mm, 40 * mm])
    boq_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), FOREST),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
        ("BACKGROUND", (0, -1), (-1, -1), BG_LIGHT),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("GRID", (0, 0), (-1, -1), 0.4, BORDER),
        ("PADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(boq_table)

    # --- 7. SUSTAINABILITY ---
    story.append(Paragraph("7. Sustainability &amp; Environmental Impact Assessment", h2))
    w_info = sust.get("water", {})
    e_info = sust.get("energy", {})
    env_info = sust.get("environment", {})
    story.append(Paragraph(
        f"Preliminary Score: <b>{sust.get('overall_score', 0)}/100</b> | "
        f"Daily Water Demand: {w_info.get('daily_consumption_liters', 0):,} L/day | "
        f"Rainwater Harvesting Potential: {w_info.get('rainwater_harvesting_potential_liters', 0):,} L/yr | "
        f"Rooftop Solar Potential: {e_info.get('rooftop_solar_capacity_kw', 0)} kW ({e_info.get('solar_offset_pct', 0)}% offset) | "
        f"Embodied Carbon: {env_info.get('embodied_carbon_tons_co2e', 0)} tCO2e",
        body,
    ))

    # --- 8. RECOMMENDATIONS & ASSUMPTIONS ---
    story.append(Paragraph("8. Recommendations, Assumptions &amp; Limitations", h2))
    for rec in sust.get("recommendations", []):
        story.append(Paragraph(f"- {rec}", body))
    story.append(Spacer(1, 6))
    story.append(Paragraph(
        "Assumptions & Limitations: All floor plans are rule-based preliminary concepts. "
        "Cost figures use indicative regional Indian market rates and exclude land cost, statutory approvals, and external utility connection fees. "
        "Sustainability scores are transparent planning indicators, not certified IGBC or GRIHA ratings.",
        muted_style,
    ))

    doc.build(story, onFirstPage=_header_footer, onLaterPages=_header_footer)
    return buffer.getvalue()

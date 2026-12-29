import csv
import io
from typing import Any
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ActivityLog, Project, User
from app.schemas import ProjectOut, ProjectRequirements
from app.services.auth_service import get_current_user
from app.services.boq_engine import generate_boq, recalculate_boq_totals
from app.services.floorplan_engine import generate_preliminary_floor_plan, validate_floor_plan
from app.services.materials_catalog import MATERIALS_CATALOG
from app.services.mep_service import generate_mep_plan
from app.services.model_3d_service import build_3d_model_payload
from app.services.report_generator import generate_project_pdf
from app.services.sustainability_engine import calculate_sustainability
from app.services.unit_converter import convert_all_units, to_sqft

router = APIRouter(prefix="/api/planning", tags=["Planning & Engineering"])


class UnitConvertRequest(BaseModel):
    value: float
    unit: str


class FloorPlanPayload(BaseModel):
    floor_plan: dict[str, Any]


class MaterialsUpdatePayload(BaseModel):
    materials: dict[str, Any]


class BOQUpdatePayload(BaseModel):
    items: list[dict[str, Any]]
    regional_tier: str = "Pune / Tier-1"


def _get_user_project(project_id: int, user: User, db: Session) -> Project:
    proj = db.query(Project).filter(Project.id == project_id, Project.user_id == user.id).first()
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found.")
    return proj


@router.get("/materials-catalog")
def get_materials_catalog():
    return {"catalog": MATERIALS_CATALOG, "is_indicative": True}


@router.post("/convert-units")
def convert_land_units(payload: UnitConvertRequest):
    sqft = to_sqft(payload.value, payload.unit)
    return convert_all_units(sqft)


@router.post("/{project_id}/generate-plan", response_model=ProjectOut)
def regenerate_plan(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    proj = _get_user_project(project_id, current_user, db)
    req = ProjectRequirements(**proj.requirements_json)
    fp = generate_preliminary_floor_plan(req)
    val = validate_floor_plan(fp)
    mep = generate_mep_plan(fp)
    boq = generate_boq(proj.requirements_json, fp, proj.materials_json, mep)
    sust = calculate_sustainability(proj.requirements_json, fp, proj.materials_json)

    proj.floor_plan_json = fp
    proj.validation_json = val
    proj.mep_json = mep
    proj.boq_json = boq
    proj.sustainability_json = sust
    proj.estimated_cost_inr = float(boq["summary"]["estimated_overall_cost"])
    proj.sustainability_score = float(sust["overall_score"])
    proj.status = "Validated" if val["overall_color"] == "green" else "In Progress"

    db.commit()
    db.refresh(proj)
    db.add(ActivityLog(user_id=current_user.id, project_id=proj.id, action="Floor Plan Generated", detail=f"Regenerated 2D layout ({fp['total_built_up_sqft']} sq.ft)"))
    db.commit()
    return proj


@router.post("/{project_id}/validate-plan", response_model=ProjectOut)
def validate_and_save_plan(
    project_id: int,
    payload: FloorPlanPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    proj = _get_user_project(project_id, current_user, db)
    fp = payload.floor_plan
    rooms = fp.get("rooms", [])
    fp["total_built_up_sqft"] = round(sum(float(r.get("width", 0)) * float(r.get("height", 0)) for r in rooms), 1)
    for r in rooms:
        r["area_sqft"] = round(float(r.get("width", 0)) * float(r.get("height", 0)), 1)

    val = validate_floor_plan(fp)
    mep = generate_mep_plan(fp)
    boq = generate_boq(proj.requirements_json, fp, proj.materials_json, mep)
    sust = calculate_sustainability(proj.requirements_json, fp, proj.materials_json)

    proj.floor_plan_json = fp
    proj.validation_json = val
    proj.mep_json = mep
    proj.boq_json = boq
    proj.sustainability_json = sust
    proj.estimated_cost_inr = float(boq["summary"]["estimated_overall_cost"])
    proj.sustainability_score = float(sust["overall_score"])
    proj.status = "Validated" if val["overall_color"] == "green" else "In Progress"

    db.commit()
    db.refresh(proj)
    return proj


@router.get("/{project_id}/model-3d")
def get_3d_model(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    proj = _get_user_project(project_id, current_user, db)
    return build_3d_model_payload(proj.floor_plan_json, proj.materials_json)


@router.post("/{project_id}/generate-mep", response_model=ProjectOut)
def regenerate_mep(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    proj = _get_user_project(project_id, current_user, db)
    mep = generate_mep_plan(proj.floor_plan_json)
    proj.mep_json = mep
    db.commit()
    db.refresh(proj)
    return proj


@router.post("/{project_id}/update-materials", response_model=ProjectOut)
def update_materials(
    project_id: int,
    payload: MaterialsUpdatePayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    proj = _get_user_project(project_id, current_user, db)
    proj.materials_json = payload.materials
    boq = generate_boq(proj.requirements_json, proj.floor_plan_json, payload.materials, proj.mep_json)
    sust = calculate_sustainability(proj.requirements_json, proj.floor_plan_json, payload.materials)
    proj.boq_json = boq
    proj.sustainability_json = sust
    proj.estimated_cost_inr = float(boq["summary"]["estimated_overall_cost"])
    proj.sustainability_score = float(sust["overall_score"])
    db.commit()
    db.refresh(proj)
    return proj


@router.post("/{project_id}/recalculate-boq", response_model=ProjectOut)
def save_or_recalculate_boq(
    project_id: int,
    payload: BOQUpdatePayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    proj = _get_user_project(project_id, current_user, db)
    boq = recalculate_boq_totals(payload.items, payload.regional_tier)
    proj.boq_json = boq
    proj.estimated_cost_inr = float(boq["summary"]["estimated_overall_cost"])
    db.commit()
    db.refresh(proj)
    return proj


@router.post("/{project_id}/calculate-sustainability", response_model=ProjectOut)
def run_sustainability(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    proj = _get_user_project(project_id, current_user, db)
    sust = calculate_sustainability(proj.requirements_json, proj.floor_plan_json, proj.materials_json)
    proj.sustainability_json = sust
    proj.sustainability_score = float(sust["overall_score"])
    proj.status = "Completed"
    db.commit()
    db.refresh(proj)
    return proj


@router.get("/{project_id}/report/pdf")
def download_pdf_report(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    proj = _get_user_project(project_id, current_user, db)
    proj_dict = ProjectOut.model_validate(proj).model_dump()
    pdf_bytes = generate_project_pdf(proj_dict)
    filename = f"FORMSTEAD_{proj.name.replace(' ', '_')}_Feasibility_Report.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/{project_id}/boq/csv")
def download_boq_csv(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    proj = _get_user_project(project_id, current_user, db)
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Category", "Group", "Description", "Quantity", "Unit", "Rate (INR)", "Total Amount (INR)"])
    for item in proj.boq_json.get("items", []):
        writer.writerow([
            item.get("category", ""),
            item.get("group", ""),
            item.get("description", ""),
            item.get("quantity", 0),
            item.get("unit", ""),
            item.get("rate", 0),
            item.get("total_amount", 0),
        ])
    summary = proj.boq_json.get("summary", {})
    writer.writerow([])
    writer.writerow(["Contingency (7%)", "", "", "", "", "", summary.get("contingency_7pct", 0)])
    writer.writerow(["Estimated Overall Project Cost", "", "", "", "", "", summary.get("estimated_overall_cost", 0)])

    filename = f"FORMSTEAD_{proj.name.replace(' ', '_')}_BOQ.csv"
    return Response(
        content=output.getvalue().encode("utf-8"),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )

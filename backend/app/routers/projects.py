from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ActivityLog, Project, User
from app.schemas import (
    DashboardSummary,
    ProjectCreate,
    ProjectOut,
    ProjectRequirements,
    ProjectUpdate,
    Setbacks,
)
from app.services.auth_service import get_current_user
from app.services.boq_engine import generate_boq
from app.services.floorplan_engine import generate_preliminary_floor_plan, validate_floor_plan
from app.services.materials_catalog import get_default_materials
from app.services.mep_service import generate_mep_plan
from app.services.sustainability_engine import calculate_sustainability
from app.services.unit_converter import to_sqft

router = APIRouter(prefix="/api/projects", tags=["Projects"])


def _build_full_project(user: User, req: ProjectRequirements, db: Session) -> Project:
    area_sqft = to_sqft(req.plot_area_value, req.plot_area_unit)
    req_dict = req.model_dump()
    fp = generate_preliminary_floor_plan(req)
    val = validate_floor_plan(fp)
    mep = generate_mep_plan(fp)
    mats = get_default_materials()
    boq = generate_boq(req_dict, fp, mats, mep)
    sust = calculate_sustainability(req_dict, fp, mats)

    est_cost = float(boq.get("summary", {}).get("estimated_overall_cost", 0.0))
    sust_score = float(sust.get("overall_score", 0.0))
    proj_status = "Validated" if val.get("overall_color") == "green" else "In Progress"

    project = Project(
        user_id=user.id,
        name=req.project_name,
        location=req.location,
        building_type=req.building_type,
        floors=req.floors,
        configuration=f"{req.bedrooms} BHK",
        design_style=req.design_style,
        status=proj_status,
        plot_area_input=req.plot_area_value,
        plot_unit=req.plot_area_unit,
        plot_area_sqft=area_sqft,
        plot_width_ft=req.plot_width_ft,
        plot_depth_ft=req.plot_depth_ft,
        estimated_cost_inr=est_cost,
        sustainability_score=sust_score,
        requirements_json=req_dict,
        floor_plan_json=fp,
        validation_json=val,
        mep_json=mep,
        materials_json=mats,
        boq_json=boq,
        sustainability_json=sust,
        notes=req.additional_notes,
    )
    db.add(project)
    db.commit()
    db.refresh(project)

    db.add(ActivityLog(user_id=user.id, project_id=project.id, action="Project Created", detail=f"Created {project.name} ({project.configuration}, {project.floors})"))
    db.commit()
    return project


@router.get("/dashboard", response_model=DashboardSummary)
def get_dashboard(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    projects = (
        db.query(Project)
        .filter(Project.user_id == current_user.id)
        .order_by(Project.updated_at.desc())
        .all()
    )
    activities = (
        db.query(ActivityLog)
        .filter(ActivityLog.user_id == current_user.id)
        .order_by(ActivityLog.created_at.desc())
        .limit(8)
        .all()
    )

    total = len(projects)
    drafts = sum(1 for p in projects if p.status in ("Draft", "In Progress"))
    completed = sum(1 for p in projects if p.status in ("Validated", "Completed"))
    total_cost = sum(p.estimated_cost_inr for p in projects)

    return DashboardSummary(
        total_projects=total,
        draft_projects=drafts,
        completed_assessments=completed,
        estimated_total_cost_inr=round(total_cost, 2),
        recent_projects=[ProjectOut.model_validate(p) for p in projects[:6]],
        recent_activity=[
            {
                "id": a.id,
                "action": a.action,
                "detail": a.detail,
                "project_id": a.project_id,
                "created_at": a.created_at.isoformat(),
            }
            for a in activities
        ],
    )


@router.get("", response_model=list[ProjectOut])
def list_projects(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return (
        db.query(Project)
        .filter(Project.user_id == current_user.id)
        .order_by(Project.updated_at.desc())
        .all()
    )


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return _build_full_project(current_user, payload.requirements, db)


@router.post("/seed-sample", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def seed_sample_project(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    sample_req = ProjectRequirements(
        project_name="Sahyadri 5-Guntha Villa",
        location="Pune, Maharashtra",
        plot_area_value=5.0,
        plot_area_unit="guntha",
        plot_width_ft=60.0,
        plot_depth_ft=90.75,
        plot_shape="Rectangular",
        road_facing="East",
        building_orientation="East",
        setbacks=Setbacks(front_ft=12.0, rear_ft=8.0, left_ft=6.0, right_ft=6.0),
        building_type="Villa",
        floors="G+1",
        bedrooms=3,
        bathrooms=3,
        kitchen=1,
        living_room=1,
        dining_area=1,
        balcony=2,
        parking=2,
        staircase=True,
        utility_area=True,
        design_style="Contemporary",
        additional_notes="Sample demonstration project: 5 Guntha G+1 3 BHK Contemporary Villa in Pune.",
        regional_tier="Pune / Tier-1",
    )
    return _build_full_project(current_user, sample_req, db)


@router.get("/{project_id}", response_model=ProjectOut)
def get_project(project_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    project = db.query(Project).filter(Project.id == project_id, Project.user_id == current_user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    return project


@router.patch("/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: int,
    payload: ProjectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = db.query(Project).filter(Project.id == project_id, Project.user_id == current_user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")

    for field in (
        "name",
        "location",
        "status",
        "requirements_json",
        "floor_plan_json",
        "validation_json",
        "mep_json",
        "materials_json",
        "boq_json",
        "sustainability_json",
        "notes",
    ):
        val = getattr(payload, field)
        if val is not None:
            setattr(project, field, val)

    if payload.boq_json and "summary" in payload.boq_json:
        project.estimated_cost_inr = float(payload.boq_json["summary"].get("estimated_overall_cost", project.estimated_cost_inr))
    if payload.sustainability_json and "overall_score" in payload.sustainability_json:
        project.sustainability_score = float(payload.sustainability_json.get("overall_score", project.sustainability_score))

    db.commit()
    db.refresh(project)
    return project


@router.post("/{project_id}/duplicate", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def duplicate_project(project_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    orig = db.query(Project).filter(Project.id == project_id, Project.user_id == current_user.id).first()
    if not orig:
        raise HTTPException(status_code=404, detail="Project not found.")

    copy = Project(
        user_id=current_user.id,
        name=f"{orig.name} (Copy)",
        location=orig.location,
        building_type=orig.building_type,
        floors=orig.floors,
        configuration=orig.configuration,
        design_style=orig.design_style,
        status="Draft",
        plot_area_input=orig.plot_area_input,
        plot_unit=orig.plot_unit,
        plot_area_sqft=orig.plot_area_sqft,
        plot_width_ft=orig.plot_width_ft,
        plot_depth_ft=orig.plot_depth_ft,
        estimated_cost_inr=orig.estimated_cost_inr,
        sustainability_score=orig.sustainability_score,
        requirements_json=dict(orig.requirements_json),
        floor_plan_json=dict(orig.floor_plan_json),
        validation_json=dict(orig.validation_json),
        mep_json=dict(orig.mep_json),
        materials_json=dict(orig.materials_json),
        boq_json=dict(orig.boq_json),
        sustainability_json=dict(orig.sustainability_json),
        notes=orig.notes,
    )
    db.add(copy)
    db.commit()
    db.refresh(copy)
    db.add(ActivityLog(user_id=current_user.id, project_id=copy.id, action="Project Duplicated", detail=f"Duplicated from {orig.name}"))
    db.commit()
    return copy


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(project_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    project = db.query(Project).filter(Project.id == project_id, Project.user_id == current_user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    name = project.name
    db.delete(project)
    db.commit()
    db.add(ActivityLog(user_id=current_user.id, action="Project Deleted", detail=f"Deleted {name}"))
    db.commit()
    return None

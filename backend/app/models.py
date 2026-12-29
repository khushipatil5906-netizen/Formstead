from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, JSON, Text
from sqlalchemy.orm import relationship
from app.database import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(60), default="Homeowner / Architect", nullable=False)
    organization = Column(String(120), default="", nullable=False)
    preferred_region = Column(String(80), default="Pune, Maharashtra", nullable=False)
    preferred_unit = Column(String(20), default="sqft", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    projects = relationship("Project", back_populates="owner", cascade="all, delete-orphan")
    activities = relationship("ActivityLog", back_populates="user", cascade="all, delete-orphan")


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    name = Column(String(180), nullable=False)
    location = Column(String(180), default="Pune, Maharashtra", nullable=False)
    building_type = Column(String(60), default="Villa", nullable=False)
    floors = Column(String(20), default="G+1", nullable=False)
    configuration = Column(String(40), default="3 BHK", nullable=False)
    design_style = Column(String(60), default="Contemporary", nullable=False)
    status = Column(String(40), default="Draft", nullable=False)  # Draft, In Progress, Validated, Completed

    plot_area_input = Column(Float, default=5.0, nullable=False)
    plot_unit = Column(String(20), default="guntha", nullable=False)
    plot_area_sqft = Column(Float, default=5445.0, nullable=False)
    plot_width_ft = Column(Float, default=60.0, nullable=False)
    plot_depth_ft = Column(Float, default=90.75, nullable=False)

    estimated_cost_inr = Column(Float, default=0.0, nullable=False)
    sustainability_score = Column(Float, default=0.0, nullable=False)

    requirements_json = Column(JSON, default=dict, nullable=False)
    floor_plan_json = Column(JSON, default=dict, nullable=False)
    validation_json = Column(JSON, default=dict, nullable=False)
    mep_json = Column(JSON, default=dict, nullable=False)
    materials_json = Column(JSON, default=dict, nullable=False)
    boq_json = Column(JSON, default=dict, nullable=False)
    sustainability_json = Column(JSON, default=dict, nullable=False)

    notes = Column(Text, default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    owner = relationship("User", back_populates="projects")


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    project_id = Column(Integer, nullable=True)
    action = Column(String(120), nullable=False)
    detail = Column(String(255), default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="activities")

import os
os.environ["DATABASE_URL"] = "sqlite:///./test_formstead.db"

from fastapi.testclient import TestClient
from app.main import app
from app.database import Base, engine

Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)

client = TestClient(app)


def test_health():
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_full_residential_workflow():
    # 1. Signup
    signup_res = client.post(
        "/api/auth/signup",
        json={
            "full_name": "Aarav Deshmukh",
            "email": "aarav@formstead.in",
            "password": "Password123",
            "role": "Architect",
        },
    )
    assert signup_res.status_code == 201
    token = signup_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Unit conversion (5 Guntha)
    conv_res = client.post("/api/planning/convert-units", json={"value": 5, "unit": "guntha"})
    assert conv_res.status_code == 200
    assert conv_res.json()["sqft"] == 5445.0

    # 3. Seed realistic 5 Guntha G+1 3BHK Pune Villa
    proj_res = client.post("/api/projects/seed-sample", headers=headers)
    assert proj_res.status_code == 201
    proj = proj_res.json()
    pid = proj["id"]
    assert proj["configuration"] == "3 BHK"
    assert proj["floors"] == "G+1"
    assert proj["plot_area_sqft"] == 5445.0
    assert len(proj["floor_plan_json"]["rooms"]) >= 8
    assert proj["validation_json"]["overall_color"] in ("green", "yellow")
    assert proj["estimated_cost_inr"] > 1000000
    assert len(proj["boq_json"]["items"]) == 13

    # 4. 3D model payload
    m3d_res = client.get(f"/api/planning/{pid}/model-3d", headers=headers)
    assert m3d_res.status_code == 200
    assert len(m3d_res.json()["rooms_3d"]) == len(proj["floor_plan_json"]["rooms"])

    # 5. PDF Report generation
    pdf_res = client.get(f"/api/planning/{pid}/report/pdf", headers=headers)
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"
    assert pdf_res.content[:4] == b"%PDF"

    # 6. CSV BOQ export
    csv_res = client.get(f"/api/planning/{pid}/boq/csv", headers=headers)
    assert csv_res.status_code == 200
    assert "Site preparation" in csv_res.text

    # 7. Dashboard summary
    dash_res = client.get("/api/projects/dashboard", headers=headers)
    assert dash_res.status_code == 200
    assert dash_res.json()["total_projects"] >= 1

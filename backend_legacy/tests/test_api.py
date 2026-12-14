import pytest

def test_root_and_health(client):
    response = client.get("/")
    assert response.status_code == 200
    assert "NexusFlow" in response.json()["system"]

    res_health = client.get("/health")
    assert res_health.status_code == 200
    assert res_health.json()["status"] == "healthy"

def test_auth_demo_login(client):
    response = client.post("/api/auth/demo-login")
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["email"] == "demo@nexusflow.io"

def test_auth_register_and_login(client):
    reg_payload = {
        "email": "tester@infotact.io",
        "full_name": "Test Engineer",
        "password": "Password@123",
        "role": "operator"
    }
    res_reg = client.post("/api/auth/register", json=reg_payload)
    assert res_reg.status_code == 201
    assert res_reg.json()["user"]["email"] == "tester@infotact.io"

    # Login
    res_login = client.post("/api/auth/login", json={
        "email": "tester@infotact.io",
        "password": "Password@123"
    })
    assert res_login.status_code == 200
    token = res_login.json()["access_token"]

    # Profile me
    res_me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert res_me.status_code == 200
    assert res_me.json()["full_name"] == "Test Engineer"

def test_devices_crud(client):
    # List devices (seeded devices should exist)
    res_list = client.get("/api/devices")
    assert res_list.status_code == 200
    devices = res_list.json()
    assert len(devices) >= 5

    # Create new device
    new_dev = {
        "id": "SOLAR-099",
        "name": "Rooftop Solar Array Monitor",
        "type": "energy",
        "location": "Building Rooftop B",
        "description": "Photovoltaic inverter power sensor"
    }
    res_create = client.post("/api/devices", json=new_dev)
    assert res_create.status_code == 201
    assert res_create.json()["id"] == "SOLAR-099"

    # Get single device
    res_get = client.get("/api/devices/SOLAR-099")
    assert res_get.status_code == 200
    assert res_get.json()["name"] == "Rooftop Solar Array Monitor"

    # Update device
    res_update = client.put("/api/devices/SOLAR-099", json={"location": "Rooftop East Wing"})
    assert res_update.status_code == 200
    assert res_update.json()["location"] == "Rooftop East Wing"

    # Toggle status
    res_toggle = client.patch("/api/devices/SOLAR-099/toggle-status")
    assert res_toggle.status_code == 200
    assert res_toggle.json()["status"] == "offline"

    # Delete device
    res_del = client.delete("/api/devices/SOLAR-099")
    assert res_del.status_code == 204

def test_telemetry_ingestion_and_stats(client):
    payload = {
        "device_id": "TEMP-001",
        "temperature": 25.4,
        "humidity": 49.2,
        "energy_consumption": 34.5,
        "air_quality": 45.0,
        "is_abnormal": False
    }
    res = client.post("/api/telemetry", json=payload)
    assert res.status_code == 201
    data = res.json()
    assert data["device_id"] == "TEMP-001"
    assert data["temperature"] == 25.4

    # Query history
    res_hist = client.get("/api/telemetry?device_id=TEMP-001&limit=10")
    assert res_hist.status_code == 200
    assert len(res_hist.json()) > 0

    # Query stats
    res_stats = client.get("/api/telemetry/stats/summary?device_id=TEMP-001")
    assert res_stats.status_code == 200
    stats = res_stats.json()
    assert "temperature" in stats
    assert stats["temperature"]["count"] > 0

def test_rule_creation_and_evaluation(client):
    # Create a custom rule
    rule_payload = {
        "name": "High Temperature Warning Test",
        "description": "Trigger when temperature exceeds 42C",
        "device_id": "TEMP-001",
        "parameter": "temperature",
        "operator": ">",
        "threshold": 42.0,
        "severity": "critical",
        "cooldown_seconds": 10
    }
    res_rule = client.post("/api/rules", json=rule_payload)
    assert res_rule.status_code == 201
    rule_id = res_rule.json()["id"]

    # Ingest abnormal telemetry exceeding 42C
    telemetry_spike = {
        "device_id": "TEMP-001",
        "temperature": 44.8,
        "humidity": 45.0,
        "energy_consumption": 35.0,
        "air_quality": 50.0,
        "is_abnormal": True
    }
    res_tel = client.post("/api/telemetry", json=telemetry_spike)
    assert res_tel.status_code == 201

    # Check alert was generated
    res_alerts = client.get("/api/alerts?device_id=TEMP-001&severity=critical")
    assert res_alerts.status_code == 200
    alerts = res_alerts.json()
    assert len(alerts) > 0
    latest_alert = alerts[0]
    assert latest_alert["severity"] == "critical"
    assert latest_alert["observed_value"] >= 44.0

    # Check acknowledge and resolve lifecycle
    alert_id = latest_alert["id"]
    res_ack = client.patch(f"/api/alerts/{alert_id}/acknowledge")
    assert res_ack.status_code == 200
    assert res_ack.json()["status"] == "acknowledged"

    res_res = client.patch(f"/api/alerts/{alert_id}/resolve")
    assert res_res.status_code == 200
    assert res_res.json()["status"] == "resolved"

def test_analytics_and_csv_export(client):
    res_overview = client.get("/api/analytics/overview")
    assert res_overview.status_code == 200
    data = res_overview.json()
    assert data["total_devices"] >= 5
    assert data["total_telemetry_readings"] > 0

    # CSV Telemetry Export
    res_csv = client.get("/api/analytics/export/csv?data_type=telemetry")
    assert res_csv.status_code == 200
    assert "Temperature" in res_csv.text
    assert "TEMP-001" in res_csv.text

    # CSV Alerts Export
    res_alert_csv = client.get("/api/analytics/export/csv?data_type=alerts")
    assert res_alert_csv.status_code == 200
    assert "Alert ID" in res_alert_csv.text

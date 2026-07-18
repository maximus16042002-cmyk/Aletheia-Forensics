from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient
from jose import jwt

from app.core.config import settings
from app.core.security import Role


def login(client: TestClient, email: str, password: str):
    return client.post("/api/v1/auth/login", json={"email": email, "password": password})


def test_valid_login_succeeds(client: TestClient) -> None:
    response = login(client, "admin@example.com", "Admin123!")

    assert response.status_code == 200
    data = response.json()
    assert data["access_token"]
    assert data["refresh_token"]
    assert data["user"]["role"] == Role.admin


def test_register_new_user_succeeds(client: TestClient) -> None:
    response = client.post(
        "/api/v1/auth/register",
        json={"full_name": "New User", "email": "new@example.com", "password": "Password123!"},
    )

    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "new@example.com"
    assert data["full_name"] == "New User"
    assert data["role"] == Role.investigator
    assert "access_token" not in data


def test_register_duplicate_email_fails(client: TestClient) -> None:
    response = client.post(
        "/api/v1/auth/register",
        json={"full_name": "New User", "email": "admin@example.com", "password": "Password123!"},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Email already registered"


def test_invalid_login_fails(client: TestClient) -> None:
    response = login(client, "admin@example.com", "wrong-password")

    assert response.status_code == 401


def test_expired_token_rejected(client: TestClient) -> None:
    expired_token = jwt.encode(
        {
            "sub": "00000000-0000-0000-0000-000000000001",
            "type": "access",
            "exp": datetime.now(UTC) - timedelta(minutes=1),
        },
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )

    response = client.get(
        "/api/v1/auth/me", headers={"Authorization": f"Bearer {expired_token}"}
    )

    assert response.status_code == 401


def test_protected_routes_require_authentication(client: TestClient) -> None:
    response = client.get("/api/v1/auth/me")

    assert response.status_code == 401


def test_admin_only_routes_enforce_authorization(client: TestClient) -> None:
    analyst_login = login(client, "analyst@example.com", "Analyst123!")
    token = analyst_login.json()["access_token"]

    response = client.get(
        "/api/v1/auth/admin-check", headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 403


def test_refresh_token_returns_new_token_pair(client: TestClient) -> None:
    login_response = login(client, "admin@example.com", "Admin123!")
    refresh_token = login_response.json()["refresh_token"]

    response = client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_token})

    assert response.status_code == 200
    assert response.json()["access_token"]
    assert response.json()["refresh_token"]

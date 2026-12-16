import pytest
from fastapi.testclient import TestClient
from sqlalchemy import update
from sqlalchemy.exc import IntegrityError

from app.database import SessionLocal
from app.models import User
from tests.conftest import register


def make_admin(username: str) -> None:
    """Like the SQL the README gives for the first admin."""
    with SessionLocal() as db:
        db.execute(update(User).where(User.username == username).values(role="admin"))
        db.commit()


def test_new_accounts_are_members(client: TestClient, auth: dict[str, str]) -> None:
    assert client.get("/auth/me", headers=auth).json()["role"] == "member"


def test_members_cant_see_or_change_other_accounts(client: TestClient, auth: dict[str, str]) -> None:
    assert client.get("/users", headers=auth).status_code == 403
    assert client.patch("/users/1/role", json={"role": "admin"}, headers=auth).status_code == 403
    assert client.get("/users").status_code == 401


def test_admins_list_accounts_and_change_roles(client: TestClient, auth: dict[str, str]) -> None:
    make_admin("pau")
    register(client, "laia", "laia@example.com")

    users = client.get("/users", headers=auth).json()
    assert [u["username"] for u in users] == ["laia", "pau"]
    assert users[0]["role"] == "member"

    laia = users[0]["id"]
    promoted = client.patch(f"/users/{laia}/role", json={"role": "admin"}, headers=auth)
    assert promoted.status_code == 200 and promoted.json()["role"] == "admin"
    assert client.patch(f"/users/{laia}/role", json={"role": "owner"}, headers=auth).status_code == 422
    assert client.patch("/users/999/role", json={"role": "member"}, headers=auth).status_code == 404


def test_admins_cant_change_their_own_role(client: TestClient, auth: dict[str, str]) -> None:
    make_admin("pau")
    me = client.get("/auth/me", headers=auth).json()
    assert client.patch(f"/users/{me['id']}/role", json={"role": "member"}, headers=auth).status_code == 400
    assert client.get("/auth/me", headers=auth).json()["role"] == "admin"


def test_the_database_rejects_unknown_roles(client: TestClient, auth: dict[str, str]) -> None:
    with SessionLocal() as db, pytest.raises(IntegrityError):
        db.execute(update(User).values(role="owner"))
        db.commit()

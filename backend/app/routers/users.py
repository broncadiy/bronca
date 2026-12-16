from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.deps import DB, AdminUser
from app.models import User
from app.schemas import MemberOut, RoleUpdate

router = APIRouter(prefix="/users", tags=["users"])


@router.get("", response_model=list[MemberOut])
def list_users(db: DB, _admin: AdminUser) -> list[User]:
    """Admins only: every account, newest first."""
    return list(db.scalars(select(User).order_by(User.created_at.desc(), User.id.desc())))


@router.patch("/{user_id}/role", response_model=MemberOut)
def change_role(user_id: int, data: RoleUpdate, db: DB, admin: AdminUser) -> User:
    """Admins only: make a member an admin, or an admin a member.

    Admins can't change their own role, so the site can never be left without an admin by accident.
    """
    if user_id == admin.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "No pots canviar el teu propi rol")
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No existeix aquest usuari")
    user.role = data.role
    db.commit()
    db.refresh(user)
    return user

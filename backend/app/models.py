from datetime import datetime, timezone
from typing import Literal

from sqlalchemy import Boolean, CheckConstraint, DateTime, Dialect, ForeignKey, Integer, String, TypeDecorator, false
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class UTCDateTime(TypeDecorator[datetime]):
    """A timezone-aware UTC datetime on every database.

    PostgreSQL keeps the timezone, but SQLite (used by the tests) returns naive datetimes,
    which can't be compared with aware ones. Values always come back as aware UTC.
    """

    impl = DateTime(timezone=True)
    cache_ok = True

    def process_result_value(self, value: datetime | None, dialect: Dialect) -> datetime | None:
        if value is not None and value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value


Role = Literal["admin", "member"]


class User(Base):
    """An account. Members comment and order; admins also publish content and manage the shop."""

    __tablename__ = "users"
    __table_args__ = (CheckConstraint("role IN ('admin', 'member')", name="role_is_known"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(String(32), unique=True, index=True)
    email: Mapped[str] = mapped_column(String(254), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(60))
    role: Mapped[str] = mapped_column(String(16), default="member", server_default="member")
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    # Two-factor authentication with an authenticator app (TOTP). The secret is set when setup
    # starts; logins only ask for a code once a first code has confirmed it (two_factor_enabled).
    totp_secret: Mapped[str | None] = mapped_column(String(32), default=None)
    two_factor_enabled: Mapped[bool] = mapped_column(Boolean, default=False, server_default=false())
    # The last 30-second time step a code was accepted for, so each code works only once.
    totp_last_step: Mapped[int | None] = mapped_column(Integer, default=None)

    refresh_tokens: Mapped[list["RefreshToken"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    recovery_codes: Mapped[list["RecoveryCode"]] = relationship(back_populates="user", cascade="all, delete-orphan")

    @property
    def recovery_codes_left(self) -> int:
        return len(self.recovery_codes)

    @property
    def is_admin(self) -> bool:
        return self.role == "admin"


class RefreshToken(Base):
    """A long-lived token that can be exchanged for a new access token.

    Only a SHA-256 hash is stored, so a database leak doesn't expose usable tokens.
    Each token is single-use: refreshing revokes it and issues a new one (rotation).
    """

    __tablename__ = "refresh_tokens"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime] = mapped_column(UTCDateTime)
    revoked_at: Mapped[datetime | None] = mapped_column(UTCDateTime, default=None)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)

    user: Mapped[User] = relationship(back_populates="refresh_tokens")


class RecoveryCode(Base):
    """A single-use code to reset the password, or to log in without the authenticator app.

    Like refresh tokens, only a SHA-256 hash is stored. A code is deleted once used.
    """

    __tablename__ = "recovery_codes"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    # Looked up together with user_id, so codes only need to be unique per user.
    code_hash: Mapped[str] = mapped_column(String(64))

    user: Mapped[User] = relationship(back_populates="recovery_codes")

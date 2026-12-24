from datetime import datetime
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, Field
from pydantic_core import PydanticCustomError

from app.models import Role
from app.security import MAX_PASSWORD_BYTES


def check_password_bytes(password: str) -> str:
    if len(password.encode()) > MAX_PASSWORD_BYTES:
        raise PydanticCustomError("password_too_long", "La contrasenya és massa llarga")
    return password


NewPassword = Annotated[str, Field(min_length=8, max_length=MAX_PASSWORD_BYTES), AfterValidator(check_password_bytes)]


class UserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=32, pattern=r"^[A-Za-z0-9_]+$")
    email: EmailStr
    password: NewPassword


class LoginRequest(BaseModel):
    login: str = Field(description="Username or email")
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    email: str
    role: Role
    two_factor_enabled: bool
    recovery_codes_left: int


class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RefreshRequest(BaseModel):
    refresh_token: str


class TwoFactorChallenge(BaseModel):
    """The password was right, but the account also needs a code: send it with the ticket."""

    two_factor_required: Literal[True] = True
    ticket: str = Field(description="Short-lived proof of the password, for POST /auth/login/2fa")


class TwoFactorLogin(BaseModel):
    ticket: str
    code: str = Field(description="6-digit code from the authenticator app, or a recovery code", max_length=32)


class PasswordConfirmation(BaseModel):
    password: str


class CodeIn(BaseModel):
    code: str = Field(max_length=32)


class TwoFactorSetupOut(BaseModel):
    secret: str = Field(description="For typing into the app by hand")
    uri: str = Field(description="otpauth:// link to show as a QR code")


class RecoveryCodesOut(BaseModel):
    recovery_codes: list[str] = Field(description="Shown once: only their hashes are stored")


class RecoverRequest(BaseModel):
    login: str = Field(description="Username or email")
    recovery_code: str = Field(max_length=32)
    new_password: NewPassword


class MemberOut(BaseModel):
    """A user as admins see it in the member list."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    email: str
    role: Role
    created_at: datetime


class RoleUpdate(BaseModel):
    role: Role

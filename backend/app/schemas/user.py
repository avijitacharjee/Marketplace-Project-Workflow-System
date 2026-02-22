from datetime import datetime
from pydantic import BaseModel, EmailStr, Field

from app.models.enums import UserRole


# --- Auth ---
class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    full_name: str = Field(min_length=1, max_length=255)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenPayload(BaseModel):
    sub: str
    role: str
    exp: int


# --- User ---
class UserResponse(BaseModel):
    id: str
    email: str
    full_name: str
    role: UserRole
    bio: str | None = None
    skills: str | None = None
    portfolio_url: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class UserListResponse(BaseModel):
    users: list[UserResponse]
    total: int


class RoleAssign(BaseModel):
    role: UserRole


class ProfileUpdate(BaseModel):
    full_name: str | None = Field(None, min_length=1, max_length=255)
    bio: str | None = None
    skills: str | None = None
    portfolio_url: str | None = Field(None, max_length=500)

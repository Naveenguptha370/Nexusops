from datetime import datetime

from pydantic import BaseModel, Field


class AdminUserUpdate(BaseModel):
    role_name: str | None = None
    department_id: str | None = None
    is_active: bool | None = None


class AdminUserOut(BaseModel):
    id: str
    email: str
    full_name: str
    role: str
    department_id: str | None = None
    department_name: str | None = None
    job_title: str | None = None
    is_active: bool
    last_login_at: datetime | None = None


class DepartmentCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    description: str | None = None


class OrganizationOut(BaseModel):
    id: str
    name: str
    slug: str
    industry: str | None = None
    description: str | None = None


class OrganizationUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    industry: str | None = Field(default=None, max_length=100)
    description: str | None = None


class AuditLogOut(BaseModel):
    id: str
    actor_name: str | None = None
    action: str
    resource_type: str
    resource_id: str | None = None
    details_json: dict | None = None
    created_at: datetime

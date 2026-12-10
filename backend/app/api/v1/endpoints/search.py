from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.database.session import get_db
from app.models.project import Project
from app.models.task import Task
from app.models.user import User

router = APIRouter(prefix="/search", tags=["Search"])


class SearchResultItem(BaseModel):
    id: str
    kind: str  # project | task | member
    title: str
    subtitle: str | None = None
    link: str


class GlobalSearchResponse(BaseModel):
    query: str
    results: list[SearchResultItem]


@router.get("", response_model=GlobalSearchResponse)
def global_search(
    q: str = Query(..., min_length=1, max_length=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> GlobalSearchResponse:
    pattern = f"%{q.strip()}%"
    org_id = current_user.organization_id
    results: list[SearchResultItem] = []

    projects = (
        db.query(Project)
        .filter(
            Project.organization_id == org_id,
            Project.is_archived.is_(False),
            (Project.name.ilike(pattern)) | (Project.code.ilike(pattern)),
        )
        .limit(5)
        .all()
    )
    for p in projects:
        results.append(
            SearchResultItem(
                id=p.id,
                kind="project",
                title=f"{p.code} · {p.name}",
                subtitle=p.status.replace("_", " ").title(),
                link=f"/projects/{p.id}",
            )
        )

    tasks = (
        db.query(Task)
        .filter(Task.organization_id == org_id, Task.title.ilike(pattern))
        .limit(5)
        .all()
    )
    for t in tasks:
        results.append(
            SearchResultItem(
                id=t.id,
                kind="task",
                title=t.title,
                subtitle=f"Priority: {t.priority} · {t.status.replace('_', ' ')}",
                link="/tasks",
            )
        )

    members = (
        db.query(User)
        .filter(
            User.organization_id == org_id,
            User.is_active.is_(True),
            (User.full_name.ilike(pattern)) | (User.job_title.ilike(pattern)),
        )
        .limit(5)
        .all()
    )
    for m in members:
        results.append(
            SearchResultItem(
                id=m.id,
                kind="member",
                title=m.full_name,
                subtitle=m.job_title or "Team Member",
                link="/team",
            )
        )

    return GlobalSearchResponse(query=q, results=results)

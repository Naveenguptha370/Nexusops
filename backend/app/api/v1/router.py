from fastapi import APIRouter

from app.api.v1.endpoints import (
    admin,
    analytics,
    auth,
    automation,
    dashboard,
    health,
    notifications,
    projects,
    search,
    tasks,
    team,
    time_tracking,
)

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(dashboard.router)
api_router.include_router(projects.router)
api_router.include_router(tasks.router)
api_router.include_router(team.router)
api_router.include_router(time_tracking.router)
api_router.include_router(analytics.router)
api_router.include_router(automation.router)
api_router.include_router(notifications.router)
api_router.include_router(admin.router)
api_router.include_router(search.router)

from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.department import Department
from app.models.organization import Organization
from app.models.role import Role
from app.models.user import User

DEFAULT_ROLES = [
    {
        "name": "super_admin",
        "display_name": "Super Admin",
        "description": "Full platform and organization administrative control.",
        "permissions": ["*"],
    },
    {
        "name": "org_admin",
        "display_name": "Organization Admin",
        "description": "Manage organization users, departments, settings, and audit logs.",
        "permissions": ["org:manage", "users:manage", "projects:manage", "tasks:manage"],
    },
    {
        "name": "project_manager",
        "display_name": "Project Manager",
        "description": "Create and manage projects, milestones, teams, and timesheet approvals.",
        "permissions": ["projects:manage", "tasks:manage", "timesheets:approve"],
    },
    {
        "name": "team_member",
        "display_name": "Team Member",
        "description": "Execute assigned tasks, log time, and collaborate.",
        "permissions": ["tasks:update", "time:log"],
    },
]


def ensure_roles(db: Session) -> dict[str, Role]:
    """Ensure standard RBAC roles exist and return a name -> Role mapping."""
    existing = {r.name: r for r in db.query(Role).all()}
    for item in DEFAULT_ROLES:
        if item["name"] not in existing:
            role = Role(**item)
            db.add(role)
            db.flush()
            existing[role.name] = role
    return existing


def seed_initial_org_and_users(db: Session) -> Organization:
    """Seed realistic enterprise organization (Vanguard Systems) if database is empty."""
    roles = ensure_roles(db)

    org = db.query(Organization).filter(Organization.slug == "vanguard-systems").first()
    if org:
        db.commit()
        return org

    org = Organization(
        name="Vanguard Systems",
        slug="vanguard-systems",
        industry="Enterprise Cloud & Operations",
        description="Global enterprise engineering and operations organization.",
    )
    db.add(org)
    db.flush()

    dept_specs = [
        ("Platform Engineering", "Core infrastructure, APIs, and reliability."),
        ("Product Design", "Human-centered UX research and interface architecture."),
        ("Operations & Delivery", "Program governance, delivery, and client success."),
        ("Data & Intelligence", "Operational analytics, reporting, and automation."),
    ]
    departments: dict[str, Department] = {}
    for name, desc in dept_specs:
        dept = Department(organization_id=org.id, name=name, description=desc)
        db.add(dept)
        db.flush()
        departments[name] = dept

    demo_password = hash_password("NexusOps!2026")
    user_specs = [
        (
            "elena.rostova@vanguardsys.io",
            "Elena Rostova",
            "super_admin",
            "Operations & Delivery",
            "VP of Operations",
        ),
        (
            "marcus.vance@vanguardsys.io",
            "Marcus Vance",
            "org_admin",
            "Platform Engineering",
            "Director of Engineering",
        ),
        (
            "priya.nair@vanguardsys.io",
            "Priya Nair",
            "project_manager",
            "Operations & Delivery",
            "Senior Technical Program Manager",
        ),
        (
            "daniel.kim@vanguardsys.io",
            "Daniel Kim",
            "project_manager",
            "Data & Intelligence",
            "Analytics Delivery Lead",
        ),
        (
            "sofia.mendez@vanguardsys.io",
            "Sofia Mendez",
            "team_member",
            "Product Design",
            "Lead Product Designer",
        ),
        (
            "liam.oconnor@vanguardsys.io",
            "Liam O'Connor",
            "team_member",
            "Platform Engineering",
            "Senior Backend Engineer",
        ),
        (
            "amara.okafor@vanguardsys.io",
            "Amara Okafor",
            "team_member",
            "Data & Intelligence",
            "Operations Data Analyst",
        ),
    ]

    for email, full_name, role_name, dept_name, job_title in user_specs:
        if not db.query(User).filter(User.email == email).first():
            db.add(
                User(
                    organization_id=org.id,
                    role_id=roles[role_name].id,
                    department_id=departments[dept_name].id,
                    email=email,
                    full_name=full_name,
                    password_hash=demo_password,
                    job_title=job_title,
                    weekly_capacity_hours=40,
                    is_active=True,
                )
            )

    db.commit()
    return org

from datetime import UTC, date, datetime, timedelta

from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.automation import (
    ActivityLog,
    AuditLog,
    AutomationExecution,
    AutomationRule,
    Notification,
)
from app.models.department import Department
from app.models.organization import Organization
from app.models.project import Milestone, Project, ProjectMember
from app.models.role import Role
from app.models.task import Task, TaskAssignee, TaskComment, TaskLabel, TaskLabelLink
from app.models.time_tracking import TimeEntry, Timesheet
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
    """Seed realistic Vanguard Systems enterprise workspace idempotently."""
    roles = ensure_roles(db)

    org = db.query(Organization).filter(Organization.slug == "vanguard-systems").first()
    if not org:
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
    departments: dict[str, Department] = {
        d.name: d
        for d in db.query(Department).filter(Department.organization_id == org.id).all()
    }
    for name, desc in dept_specs:
        if name not in departments:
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

    users: dict[str, User] = {
        u.email: u for u in db.query(User).filter(User.organization_id == org.id).all()
    }
    for email, full_name, role_name, dept_name, job_title in user_specs:
        if email not in users:
            user = User(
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
            db.add(user)
            db.flush()
            users[email] = user

    # If projects already exist for this org, operational seed is already populated
    if db.query(Project).filter(Project.organization_id == org.id).first():
        db.commit()
        return org

    today = date.today()
    now = datetime.now(UTC)

    # Seed Task Labels
    label_specs = [
        ("Architecture", "#634EE2"),
        ("Security", "#B91C1C"),
        ("Design", "#7C69EF"),
        ("Analytics", "#1F8A5B"),
        ("Urgent", "#B45309"),
    ]
    labels: dict[str, TaskLabel] = {
        lbl.name: lbl
        for lbl in db.query(TaskLabel).filter(TaskLabel.organization_id == org.id).all()
    }
    for lname, lcolor in label_specs:
        if lname not in labels:
            lbl = TaskLabel(organization_id=org.id, name=lname, color=lcolor)
            db.add(lbl)
            db.flush()
            labels[lname] = lbl

    # Seed 6 Realistic Projects
    project_specs = [
        {
            "name": "Zero-Trust Identity Gateway",
            "code": "VNG-101",
            "dept": "Platform Engineering",
            "manager": "priya.nair@vanguardsys.io",
            "status": "active",
            "health": "on_track",
            "budget": 145000.0,
            "spent_budget": 84200.0,
            "progress": 60,
            "start_date": today - timedelta(days=95),
            "end_date": today + timedelta(days=30),
            "description": "Enterprise SSO, token rotation, and policy enforcement gateway.",
        },
        {
            "name": "Executive Telemetry Warehouse",
            "code": "VNG-102",
            "dept": "Data & Intelligence",
            "manager": "daniel.kim@vanguardsys.io",
            "status": "active",
            "health": "at_risk",
            "budget": 110000.0,
            "spent_budget": 79500.0,
            "progress": 50,
            "start_date": today - timedelta(days=80),
            "end_date": today + timedelta(days=20),
            "description": "Unified operational KPI pipeline and quarterly executive reporting.",
        },
        {
            "name": "Unified Workspace Design System",
            "code": "VNG-103",
            "dept": "Product Design",
            "manager": "priya.nair@vanguardsys.io",
            "status": "completed",
            "health": "on_track",
            "budget": 68000.0,
            "spent_budget": 64100.0,
            "progress": 100,
            "start_date": today - timedelta(days=120),
            "end_date": today - timedelta(days=10),
            "description": "Accessible component primitives, typography scale, and tokens.",
        },
        {
            "name": "Q4 SOC2 Compliance Readiness",
            "code": "VNG-104",
            "dept": "Operations & Delivery",
            "manager": "daniel.kim@vanguardsys.io",
            "status": "planning",
            "health": "on_track",
            "budget": 92000.0,
            "spent_budget": 18000.0,
            "progress": 25,
            "start_date": today - timedelta(days=20),
            "end_date": today + timedelta(days=55),
            "description": "Automated audit trail verification and vendor access reviews.",
        },
        {
            "name": "Multi-Region Failover Mesh",
            "code": "VNG-105",
            "dept": "Platform Engineering",
            "manager": "priya.nair@vanguardsys.io",
            "status": "active",
            "health": "on_track",
            "budget": 165000.0,
            "spent_budget": 91000.0,
            "progress": 67,
            "start_date": today - timedelta(days=65),
            "end_date": today + timedelta(days=40),
            "description": "Active-active regional traffic routing and automated failover drills.",
        },
        {
            "name": "Automated Billing Reconciliation",
            "code": "VNG-106",
            "dept": "Data & Intelligence",
            "manager": "daniel.kim@vanguardsys.io",
            "status": "on_hold",
            "health": "off_track",
            "budget": 54000.0,
            "spent_budget": 38500.0,
            "progress": 33,
            "start_date": today - timedelta(days=50),
            "end_date": today + timedelta(days=25),
            "description": "Automated invoice matching and usage-based chargeback reports.",
        },
    ]

    projects: dict[str, Project] = {}
    for pspec in project_specs:
        proj = Project(
            organization_id=org.id,
            department_id=departments[pspec["dept"]].id,
            manager_id=users[pspec["manager"]].id,
            name=pspec["name"],
            code=pspec["code"],
            description=pspec["description"],
            status=pspec["status"],
            health=pspec["health"],
            budget=pspec["budget"],
            spent_budget=pspec["spent_budget"],
            progress=pspec["progress"],
            start_date=pspec["start_date"],
            end_date=pspec["end_date"],
        )
        db.add(proj)
        db.flush()
        projects[pspec["code"]] = proj

        for email in [
            pspec["manager"],
            "liam.oconnor@vanguardsys.io",
            "sofia.mendez@vanguardsys.io",
            "amara.okafor@vanguardsys.io",
        ]:
            db.add(ProjectMember(project_id=proj.id, user_id=users[email].id))

    # Milestones
    db.add_all(
        [
            Milestone(
                project_id=projects["VNG-101"].id,
                title="JWT Rotation & Policy Engine",
                due_date=today + timedelta(days=7),
                status="in_progress",
            ),
            Milestone(
                project_id=projects["VNG-101"].id,
                title="Zero-Trust Gateway Penetration Sign-Off",
                due_date=today + timedelta(days=21),
                status="pending",
            ),
            Milestone(
                project_id=projects["VNG-102"].id,
                title="Automated CSV & PDF Exports",
                due_date=today + timedelta(days=12),
                status="pending",
            ),
            Milestone(
                project_id=projects["VNG-103"].id,
                title="Design System v1.0 Release",
                due_date=today - timedelta(days=12),
                status="completed",
            ),
            Milestone(
                project_id=projects["VNG-105"].id,
                title="EU-West Failover Chaos Drill",
                due_date=today + timedelta(days=18),
                status="in_progress",
            ),
        ]
    )
    db.flush()

    # 18 Realistic Tasks spread across Aug–Dec so charts & workload are rich
    task_specs = [
        # VNG-101
        (
            "VNG-101",
            "Implement refresh-token reuse detection",
            "completed",
            "high",
            today - timedelta(days=45),
            "liam.oconnor@vanguardsys.io",
            ["Security", "Architecture"],
            95,
            40,
        ),
        (
            "VNG-101",
            "Configure mTLS service-to-service certificates",
            "completed",
            "high",
            today - timedelta(days=20),
            "liam.oconnor@vanguardsys.io",
            ["Security"],
            70,
            18,
        ),
        (
            "VNG-101",
            "Audit RBAC middleware across v1 endpoints",
            "in_review",
            "high",
            today + timedelta(days=3),
            "liam.oconnor@vanguardsys.io",
            ["Security"],
            25,
            None,
        ),
        (
            "VNG-101",
            "Design session revocation confirmation modal",
            "in_progress",
            "medium",
            today + timedelta(days=5),
            "sofia.mendez@vanguardsys.io",
            ["Design"],
            15,
            None,
        ),
        (
            "VNG-101",
            "Penetration test checklist sign-off",
            "todo",
            "urgent",
            today - timedelta(days=2),
            "priya.nair@vanguardsys.io",
            ["Security", "Urgent"],
            10,
            None,
        ),
        # VNG-102
        (
            "VNG-102",
            "Build monthly task velocity aggregation query",
            "completed",
            "medium",
            today - timedelta(days=50),
            "amara.okafor@vanguardsys.io",
            ["Analytics"],
            85,
            48,
        ),
        (
            "VNG-102",
            "Implement Excel multi-sheet workbook generator",
            "completed",
            "medium",
            today - timedelta(days=25),
            "amara.okafor@vanguardsys.io",
            ["Analytics"],
            55,
            24,
        ),
        (
            "VNG-102",
            "Fix overdue task drill-down filter",
            "in_progress",
            "high",
            today - timedelta(days=1),
            "amara.okafor@vanguardsys.io",
            ["Analytics", "Urgent"],
            14,
            None,
        ),
        (
            "VNG-102",
            "Configure executive PDF report typography",
            "backlog",
            "low",
            today + timedelta(days=14),
            "sofia.mendez@vanguardsys.io",
            ["Design"],
            6,
            None,
        ),
        # VNG-103 (Completed project)
        (
            "VNG-103",
            "Publish lavender & off-white token specification",
            "completed",
            "medium",
            today - timedelta(days=70),
            "sofia.mendez@vanguardsys.io",
            ["Design"],
            110,
            68,
        ),
        (
            "VNG-103",
            "Audit WCAG AA contrast across status badges",
            "completed",
            "high",
            today - timedelta(days=35),
            "sofia.mendez@vanguardsys.io",
            ["Design"],
            60,
            34,
        ),
        # VNG-104
        (
            "VNG-104",
            "Map SOC2 control owners by department",
            "completed",
            "medium",
            today - timedelta(days=10),
            "daniel.kim@vanguardsys.io",
            ["Architecture"],
            30,
            8,
        ),
        (
            "VNG-104",
            "Automate quarterly access review export",
            "todo",
            "medium",
            today + timedelta(days=10),
            "daniel.kim@vanguardsys.io",
            ["Security"],
            8,
            None,
        ),
        (
            "VNG-104",
            "Verify encryption-at-rest evidence bundle",
            "backlog",
            "high",
            today + timedelta(days=19),
            "marcus.vance@vanguardsys.io",
            ["Security"],
            4,
            None,
        ),
        # VNG-105
        (
            "VNG-105",
            "Provision secondary DNS health-check probes",
            "completed",
            "high",
            today - timedelta(days=30),
            "liam.oconnor@vanguardsys.io",
            ["Architecture"],
            58,
            29,
        ),
        (
            "VNG-105",
            "Benchmark cross-region read-replica lag",
            "in_progress",
            "medium",
            today + timedelta(days=6),
            "marcus.vance@vanguardsys.io",
            ["Architecture"],
            12,
            None,
        ),
        # VNG-106
        (
            "VNG-106",
            "Reconcile Q3 cloud usage ledger anomalies",
            "todo",
            "urgent",
            today - timedelta(days=4),
            "amara.okafor@vanguardsys.io",
            ["Analytics", "Urgent"],
            16,
            None,
        ),
        (
            "VNG-106",
            "Finalize chargeback schema for cost centers",
            "in_review",
            "medium",
            today + timedelta(days=8),
            "daniel.kim@vanguardsys.io",
            ["Analytics"],
            11,
            None,
        ),
    ]

    for idx, (
        pcode,
        title,
        tstatus,
        prio,
        due,
        assignee_email,
        lbl_names,
        created_days_ago,
        comp_days_ago,
    ) in enumerate(task_specs):
        created_dt = now - timedelta(days=created_days_ago)
        comp_dt = now - timedelta(days=comp_days_ago) if comp_days_ago is not None else None
        task = Task(
            organization_id=org.id,
            project_id=projects[pcode].id,
            created_by_id=users["priya.nair@vanguardsys.io"].id,
            title=title,
            description=f"Operational deliverable for {projects[pcode].name}.",
            status=tstatus,
            priority=prio,
            due_date=due,
            estimated_hours=8.0,
            position=idx,
            completed_at=comp_dt,
            created_at=created_dt,
            updated_at=comp_dt or created_dt,
        )
        db.add(task)
        db.flush()
        db.add(TaskAssignee(task_id=task.id, user_id=users[assignee_email].id))
        for ln in lbl_names:
            db.add(TaskLabelLink(task_id=task.id, label_id=labels[ln].id))
        if idx == 0:
            db.add(
                TaskComment(
                    task_id=task.id,
                    author_id=users["marcus.vance@vanguardsys.io"].id,
                    content="Verified token family revocation under concurrent refresh requests.",
                )
            )

    # Seed Time Entries & Timesheets across team members
    week_start = today - timedelta(days=today.weekday())
    ts_liam = Timesheet(
        organization_id=org.id,
        user_id=users["liam.oconnor@vanguardsys.io"].id,
        week_start=week_start,
        week_end=week_start + timedelta(days=6),
        total_hours=18.5,
        status="submitted",
    )
    ts_sofia = Timesheet(
        organization_id=org.id,
        user_id=users["sofia.mendez@vanguardsys.io"].id,
        week_start=week_start,
        week_end=week_start + timedelta(days=6),
        total_hours=14.0,
        status="approved",
        reviewed_by_id=users["priya.nair@vanguardsys.io"].id,
        reviewed_at=now - timedelta(hours=4),
    )
    ts_amara = Timesheet(
        organization_id=org.id,
        user_id=users["amara.okafor@vanguardsys.io"].id,
        week_start=week_start,
        week_end=week_start + timedelta(days=6),
        total_hours=11.0,
        status="draft",
    )
    db.add_all([ts_liam, ts_sofia, ts_amara])
    db.flush()

    db.add_all(
        [
            TimeEntry(
                organization_id=org.id,
                user_id=users["liam.oconnor@vanguardsys.io"].id,
                project_id=projects["VNG-101"].id,
                timesheet_id=ts_liam.id,
                description="Implemented refresh-token reuse detection and tests",
                work_date=today - timedelta(days=2),
                start_time=now - timedelta(hours=54),
                end_time=now - timedelta(hours=48),
                duration_minutes=360,
                is_running=False,
                billable=True,
            ),
            TimeEntry(
                organization_id=org.id,
                user_id=users["liam.oconnor@vanguardsys.io"].id,
                project_id=projects["VNG-105"].id,
                timesheet_id=ts_liam.id,
                description="DNS health-check failover benchmarking",
                work_date=today - timedelta(days=1),
                start_time=now - timedelta(hours=30),
                end_time=now - timedelta(hours=23),
                duration_minutes=420,
                is_running=False,
                billable=True,
            ),
            TimeEntry(
                organization_id=org.id,
                user_id=users["liam.oconnor@vanguardsys.io"].id,
                project_id=projects["VNG-101"].id,
                timesheet_id=ts_liam.id,
                description="RBAC endpoint policy audit",
                work_date=today,
                start_time=now - timedelta(hours=6),
                end_time=now - timedelta(minutes=30),
                duration_minutes=330,
                is_running=False,
                billable=True,
            ),
            TimeEntry(
                organization_id=org.id,
                user_id=users["sofia.mendez@vanguardsys.io"].id,
                project_id=projects["VNG-103"].id,
                timesheet_id=ts_sofia.id,
                description="Design system token contrast audit",
                work_date=today - timedelta(days=2),
                start_time=now - timedelta(hours=50),
                end_time=now - timedelta(hours=42),
                duration_minutes=480,
                is_running=False,
                billable=True,
            ),
            TimeEntry(
                organization_id=org.id,
                user_id=users["sofia.mendez@vanguardsys.io"].id,
                project_id=projects["VNG-101"].id,
                timesheet_id=ts_sofia.id,
                description="Session revocation modal UX flow",
                work_date=today - timedelta(days=1),
                start_time=now - timedelta(hours=28),
                end_time=now - timedelta(hours=22),
                duration_minutes=360,
                is_running=False,
                billable=False,
            ),
            TimeEntry(
                organization_id=org.id,
                user_id=users["amara.okafor@vanguardsys.io"].id,
                project_id=projects["VNG-102"].id,
                timesheet_id=ts_amara.id,
                description="Monthly velocity SQL aggregation & Excel export",
                work_date=today - timedelta(days=1),
                start_time=now - timedelta(hours=26),
                end_time=now - timedelta(hours=19, minutes=30),
                duration_minutes=390,
                is_running=False,
                billable=True,
            ),
            TimeEntry(
                organization_id=org.id,
                user_id=users["amara.okafor@vanguardsys.io"].id,
                project_id=projects["VNG-106"].id,
                timesheet_id=ts_amara.id,
                description="Q3 cloud ledger anomaly investigation",
                work_date=today,
                start_time=now - timedelta(hours=5),
                end_time=now - timedelta(minutes=30),
                duration_minutes=270,
                is_running=False,
                billable=True,
            ),
        ]
    )

    # Seed 4 Automation Rules + Executions
    r1 = AutomationRule(
        organization_id=org.id,
        created_by_id=users["elena.rostova@vanguardsys.io"].id,
        name="Notify assignee on task assignment",
        description="Sends an in-app notification whenever a task is assigned.",
        trigger_event="task_assigned",
        condition_json={},
        action_type="create_notification",
        action_config_json={"category": "assignment"},
        is_enabled=True,
    )
    r2 = AutomationRule(
        organization_id=org.id,
        created_by_id=users["priya.nair@vanguardsys.io"].id,
        name="Recalculate project progress on task completion",
        description="Updates project progress and marks project completed at 100%.",
        trigger_event="task_completed",
        condition_json={},
        action_type="update_project_progress",
        action_config_json={},
        is_enabled=True,
    )
    r3 = AutomationRule(
        organization_id=org.id,
        created_by_id=users["elena.rostova@vanguardsys.io"].id,
        name="Alert managers on overdue tasks",
        description="Generates overdue alert notifications for tasks past due date.",
        trigger_event="task_overdue",
        condition_json={},
        action_type="create_notification",
        action_config_json={"category": "overdue"},
        is_enabled=True,
    )
    r4 = AutomationRule(
        organization_id=org.id,
        created_by_id=users["daniel.kim@vanguardsys.io"].id,
        name="3-day upcoming deadline reminder",
        description="Alerts task owners 72 hours before due date.",
        trigger_event="deadline_approaching",
        condition_json={},
        action_type="create_notification",
        action_config_json={"category": "reminder"},
        is_enabled=True,
    )
    db.add_all([r1, r2, r3, r4])
    db.flush()

    db.add_all(
        [
            AutomationExecution(
                organization_id=org.id,
                rule_id=r3.id,
                trigger_event="task_overdue",
                status="success",
                details="Processed 3 overdue task(s).",
            ),
            AutomationExecution(
                organization_id=org.id,
                rule_id=r2.id,
                trigger_event="task_completed",
                status="success",
                details="Evaluated 6 projects; completed 1.",
            ),
        ]
    )

    # Seed Notifications, Activity Logs & Audit Logs
    db.add_all(
        [
            Notification(
                organization_id=org.id,
                user_id=users["elena.rostova@vanguardsys.io"].id,
                category="project",
                title="Project completed: Unified Workspace Design System",
                message="VNG-103 reached 100% completion on schedule.",
                link="/projects",
                is_read=False,
            ),
            Notification(
                organization_id=org.id,
                user_id=users["priya.nair@vanguardsys.io"].id,
                category="overdue",
                title="Task overdue: Penetration test checklist sign-off",
                message="Task in Zero-Trust Identity Gateway is past its due date.",
                link="/tasks",
                is_read=False,
            ),
            ActivityLog(
                organization_id=org.id,
                actor_id=users["liam.oconnor@vanguardsys.io"].id,
                entity_type="project",
                entity_id=projects["VNG-101"].id,
                action="task_completed",
                summary="Liam O'Connor completed 'Implement refresh-token reuse detection'",
            ),
            ActivityLog(
                organization_id=org.id,
                actor_id=users["sofia.mendez@vanguardsys.io"].id,
                entity_type="project",
                entity_id=projects["VNG-103"].id,
                action="project_completed",
                summary="Sofia Mendez completed 'Audit WCAG AA contrast across status badges'",
            ),
            ActivityLog(
                organization_id=org.id,
                actor_id=users["amara.okafor@vanguardsys.io"].id,
                entity_type="project",
                entity_id=projects["VNG-102"].id,
                action="task_completed",
                summary="Amara Okafor completed 'Implement Excel multi-sheet workbook generator'",
            ),
            AuditLog(
                organization_id=org.id,
                actor_id=users["elena.rostova@vanguardsys.io"].id,
                action="organization_initialized",
                resource_type="organization",
                resource_id=org.id,
                details_json={"name": "Vanguard Systems"},
            ),
        ]
    )

    db.commit()
    return org

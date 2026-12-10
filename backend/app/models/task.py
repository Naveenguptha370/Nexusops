from datetime import date, datetime

from sqlalchemy import (
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class Task(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Operational task belonging to a project and organization."""

    __tablename__ = "tasks"

    organization_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("organizations.id", ondelete="CASCADE"), index=True, nullable=False
    )
    project_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("projects.id", ondelete="CASCADE"), index=True, nullable=False
    )
    milestone_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("milestones.id", ondelete="SET NULL"), nullable=True
    )
    created_by_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(
        String(30), default="todo", index=True, nullable=False
    )  # backlog | todo | in_progress | in_review | completed
    priority: Mapped[str] = mapped_column(
        String(20), default="medium", index=True, nullable=False
    )  # low | medium | high | urgent
    due_date: Mapped[date | None] = mapped_column(Date, index=True, nullable=True)
    estimated_hours: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    position: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    project = relationship("Project", back_populates="tasks")
    assignees = relationship("TaskAssignee", back_populates="task", cascade="all, delete-orphan")
    comments = relationship("TaskComment", back_populates="task", cascade="all, delete-orphan")
    label_links = relationship(
        "TaskLabelLink", back_populates="task", cascade="all, delete-orphan"
    )
    attachments = relationship("Attachment", back_populates="task", cascade="all, delete-orphan")


class TaskAssignee(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Many-to-many assignment between tasks and users."""

    __tablename__ = "task_assignees"
    __table_args__ = (UniqueConstraint("task_id", "user_id", name="uq_task_assignee"),)

    task_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("tasks.id", ondelete="CASCADE"), index=True, nullable=False
    )
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )

    task = relationship("Task", back_populates="assignees")
    user = relationship("User")


class TaskComment(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Comment thread item on a task."""

    __tablename__ = "task_comments"

    task_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("tasks.id", ondelete="CASCADE"), index=True, nullable=False
    )
    author_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)

    task = relationship("Task", back_populates="comments")
    author = relationship("User")


class TaskLabel(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Organization-scoped task label."""

    __tablename__ = "task_labels"
    __table_args__ = (UniqueConstraint("organization_id", "name", name="uq_label_org_name"),)

    organization_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("organizations.id", ondelete="CASCADE"), index=True, nullable=False
    )
    name: Mapped[str] = mapped_column(String(50), nullable=False)
    color: Mapped[str] = mapped_column(String(20), default="#634EE2", nullable=False)


class TaskLabelLink(Base, UUIDPrimaryKeyMixin):
    """Join table linking tasks and labels."""

    __tablename__ = "task_label_links"
    __table_args__ = (UniqueConstraint("task_id", "label_id", name="uq_task_label"),)

    task_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("tasks.id", ondelete="CASCADE"), index=True, nullable=False
    )
    label_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("task_labels.id", ondelete="CASCADE"), index=True, nullable=False
    )

    task = relationship("Task", back_populates="label_links")
    label = relationship("TaskLabel")


class Attachment(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """File attachment metadata stored for tasks."""

    __tablename__ = "attachments"

    task_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("tasks.id", ondelete="CASCADE"), index=True, nullable=False
    )
    uploaded_by_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    file_name: Mapped[str] = mapped_column(String(255), nullable=False)
    file_path: Mapped[str] = mapped_column(String(500), nullable=False)
    content_type: Mapped[str] = mapped_column(String(120), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)

    task = relationship("Task", back_populates="attachments")

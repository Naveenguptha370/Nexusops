# NexusOps Architecture

**Tagline:** Plan Smarter. Execute Faster. Measure Everything.

## System Overview

NexusOps is a full-stack enterprise SaaS application organized into independently runnable backend and frontend services:

- **Backend (`backend/`)**: FastAPI, SQLAlchemy 2.x, Pydantic v2, Alembic, JWT + bcrypt authentication, and a local rule-based workflow automation engine. Configured to run locally with SQLite (`DATABASE_URL=sqlite:///./nexusops.db`) or enterprise PostgreSQL (`postgresql+psycopg://...`) without code changes.
- **Frontend (`frontend/`)**: React 18, TypeScript (strict), Vite, Tailwind CSS, TanStack Query, Zustand, React Router v7, Recharts, dnd-kit, React Hook Form + Zod.

## Visual Identity & Design System

- **Canvas**: Warm off-white (`#F8F7FA`)
- **Surface / Cards**: Pure white (`#FFFFFF`) with crisp `1px` neutral borders (`#E4E4E7`)
- **Primary Accent**: Refined lavender-purple (`#634EE2` / `#7C69EF`)
- **Typography**: `Manrope` (headings) + `Inter` (body, tabular numerals)

## Backend Layering

1. `app/api/v1/endpoints/` — HTTP routers, request parsing, dependency injection
2. `app/services/` — Business logic, authorization checks, transaction boundaries, workflow triggers
3. `app/repositories/` — Data access helpers and query builders
4. `app/models/` — SQLAlchemy 2.x ORM entities with organization-level isolation
5. `app/schemas/` — Pydantic v2 request/response validation schemas
6. `app/core/` — Configuration, security, logging, centralized exception handlers

## Frontend Layering

1. `src/routes/` — Lazy-loaded route definitions and protected route guards
2. `src/components/layout/` — `AppShell`, collapsible `Sidebar`, `TopBar` with global search and breadcrumbs
3. `src/components/common/` — Reusable design system primitives (`Button`, `Input`, `Select`, `Badge`, `Modal`, `Avatar`, `Tabs`, `ProgressBar`, `EmptyState`, `Skeleton`)
4. `src/features/` — Domain modules (`auth`, `dashboard`, `projects`, `tasks`, `team`, `time-tracking`, `analytics`, `automation`, `notifications`, `admin`)
5. `src/services/` — Typed Axios API clients with automatic JWT refresh-token rotation
6. `src/stores/` — Zustand stores for auth session and UI state

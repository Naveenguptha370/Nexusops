# Contributing to NexusOps

Thank you for contributing to **NexusOps**! Please follow these engineering standards to keep the codebase clean, testable, and maintainable.

## Branching & Pull Requests
1. Branch off `main` using descriptive prefixes:
   - `feature/<scope>` for new features
   - `fix/<scope>` for bug fixes
   - `docs/<scope>` for documentation
   - `test/<scope>` for test additions
   - `chore/<scope>` for tooling/config
2. Keep each PR focused on a single logical change.
3. Ensure all backend (`pytest`, `ruff check`) and frontend (`npm test`, `npm run build`) checks pass before opening or merging a PR.

## Commit Convention
Use [Conventional Commits](https://www.conventionalcommits.org/):
- `feat(auth): implement JWT refresh token rotation`
- `fix(tasks): persist Kanban column drag-and-drop status`
- `test(projects): add project milestone CRUD integration tests`
- `docs(api): document analytics export endpoints`

## Code Quality
- **Backend**: Python 3.10+, FastAPI, SQLAlchemy 2.x, Pydantic v2, formatted and linted with Ruff.
- **Frontend**: React, TypeScript (strict), Tailwind CSS, ESLint + Prettier.
- Never commit `.env` files, credentials, or local database files (`*.db`).

"""Verify SQLite durability, foreign key, and WAL concurrency PRAGMAs."""

from pathlib import Path

from sqlalchemy import create_engine, event, text

from app.database.session import configure_sqlite_connection


def test_file_sqlite_enables_wal_foreign_keys_and_busy_timeout(tmp_path: Path) -> None:
    db_file = tmp_path / "wal_check.db"
    test_engine = create_engine(
        f"sqlite:///{db_file.as_posix()}",
        connect_args={"check_same_thread": False},
    )
    event.listen(test_engine, "connect", configure_sqlite_connection)

    try:
        with test_engine.connect() as conn:
            fk = conn.execute(text("PRAGMA foreign_keys")).scalar()
            timeout = conn.execute(text("PRAGMA busy_timeout")).scalar()
            journal = str(conn.execute(text("PRAGMA journal_mode")).scalar()).lower()

        assert fk == 1
        assert timeout == 5000
        assert journal == "wal"
    finally:
        test_engine.dispose()

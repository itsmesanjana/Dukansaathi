from __future__ import annotations

import os
import sqlite3
from contextlib import contextmanager
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Iterator

DEFAULT_DB_PATH = Path(__file__).resolve().parent / "dukaansaathi.db"


def get_db_path() -> Path:
    env_path = os.getenv("DUKAANSAATHI_DB_PATH")
    return Path(env_path) if env_path else DEFAULT_DB_PATH


def get_connection(db_path: Path | None = None) -> sqlite3.Connection:
    target = db_path or get_db_path()
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(target), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


@contextmanager
def db_session(db_path: Path | None = None) -> Iterator[sqlite3.Connection]:
    conn = get_connection(db_path)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db(db_path: Path | None = None, seed: bool = True) -> None:
    with db_session(db_path) as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS customers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                normalized_name TEXT NOT NULL UNIQUE,
                phone TEXT NOT NULL DEFAULT '',
                is_demo INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS transactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_id INTEGER NOT NULL,
                type TEXT NOT NULL CHECK (type IN ('credit', 'repayment')),
                amount REAL NOT NULL CHECK (amount > 0),
                notes TEXT NOT NULL DEFAULT '',
                transaction_date TEXT NOT NULL,
                created_at TEXT NOT NULL,
                source TEXT NOT NULL DEFAULT 'voice',
                client_request_id TEXT UNIQUE,
                is_demo INTEGER NOT NULL DEFAULT 0,
                FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_transactions_customer_id
                ON transactions(customer_id);
            CREATE INDEX IF NOT EXISTS idx_transactions_date
                ON transactions(transaction_date);
            """
        )

        if seed:
            count = conn.execute("SELECT COUNT(*) FROM customers").fetchone()[0]
            if count == 0:
                seed_demo_data(conn)


def seed_demo_data(conn: sqlite3.Connection) -> None:
    today = date.today()
    now = datetime.now()

    def day_str(days_ago: int) -> str:
        return (today - timedelta(days=days_ago)).isoformat()

    def ts_str(days_ago: int, hour: int = 11, minute: int = 0) -> str:
        dt = (now - timedelta(days=days_ago)).replace(
            hour=hour, minute=minute, second=0, microsecond=0
        )
        return dt.isoformat()

    demo_customers = [
        ("Ramesh", "9876543210", ts_str(5, 9, 15)),
        ("Priya", "9820112233", ts_str(5, 10, 30)),
        ("Suresh", "9811223344", ts_str(6, 12, 0)),
        ("Lakshmi", "9845098450", ts_str(4, 15, 45)),
    ]

    customer_ids: dict[str, int] = {}
    for name, phone, created_at in demo_customers:
        cur = conn.execute(
            """
            INSERT INTO customers (name, normalized_name, phone, is_demo, created_at)
            VALUES (?, ?, ?, 1, ?)
            """,
            (name, name.strip().lower(), phone, created_at),
        )
        customer_ids[name] = int(cur.lastrowid)

    demo_transactions = [
        # Ramesh -> 450 + 250 - 200 = 500
        (customer_ids["Ramesh"], "credit", 450.0, "Atta 10kg & Toor Dal", day_str(3), ts_str(3, 10, 15), "demo-ramesh-1"),
        (customer_ids["Ramesh"], "credit", 250.0, "Mustard oil & Sugar", day_str(2), ts_str(2, 16, 40), "demo-ramesh-2"),
        (customer_ids["Ramesh"], "repayment", 200.0, "Cash jama", day_str(1), ts_str(1, 18, 10), "demo-ramesh-3"),
        # Priya -> 800 - 350 = 450
        (customer_ids["Priya"], "credit", 800.0, "Monthly kirana ration", day_str(4), ts_str(4, 11, 20), "demo-priya-1"),
        (customer_ids["Priya"], "repayment", 350.0, "UPI payment", day_str(2), ts_str(2, 19, 5), "demo-priya-2"),
        # Suresh -> 1200 + 300 - 500 = 1000
        (customer_ids["Suresh"], "credit", 1200.0, "Basmati rice bag & spices", day_str(5), ts_str(5, 13, 0), "demo-suresh-1"),
        (customer_ids["Suresh"], "repayment", 500.0, "Partial cash received", day_str(1), ts_str(1, 17, 30), "demo-suresh-2"),
        (customer_ids["Suresh"], "credit", 300.0, "Milk, bread & tea", day_str(0), ts_str(0, 9, 25), "demo-suresh-3"),
        # Lakshmi -> 600 - 600 = 0
        (customer_ids["Lakshmi"], "credit", 600.0, "Household groceries", day_str(3), ts_str(3, 14, 50), "demo-lakshmi-1"),
        (customer_ids["Lakshmi"], "repayment", 600.0, "Full settlement via UPI", day_str(0), ts_str(0, 11, 10), "demo-lakshmi-2"),
    ]

    for cid, tx_type, amount, notes, tx_date, created_at, req_id in demo_transactions:
        conn.execute(
            """
            INSERT INTO transactions (
                customer_id, type, amount, notes, transaction_date,
                created_at, source, client_request_id, is_demo
            )
            VALUES (?, ?, ?, ?, ?, ?, 'manual', ?, 1)
            """,
            (cid, tx_type, amount, notes, tx_date, created_at, req_id),
        )

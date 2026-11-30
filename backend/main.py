from __future__ import annotations

import sqlite3
from contextlib import asynccontextmanager
from datetime import date, datetime, timedelta
from typing import Any

from fastapi import FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware

from database import db_session, init_db
from models import (
    CustomerCreate,
    CustomerDetailResponse,
    CustomerOut,
    DashboardSummary,
    TransactionCreate,
    TransactionCreateResponse,
    TransactionOut,
)


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db(seed=True)
    yield


app = FastAPI(
    title="DukaanSaathi API",
    description="Voice-first digital udhaar & khata backend for Indian small businesses.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _row_to_customer(row: sqlite3.Row) -> CustomerOut:
    total_credit = round(float(row["total_credit"] or 0.0), 2)
    total_repayment = round(float(row["total_repayment"] or 0.0), 2)
    outstanding = round(max(0.0, total_credit - total_repayment), 2)
    return CustomerOut(
        id=int(row["id"]),
        name=str(row["name"]),
        phone=str(row["phone"] or ""),
        outstanding_balance=outstanding,
        total_credit=total_credit,
        total_repayment=total_repayment,
        transaction_count=int(row["transaction_count"] or 0),
        last_transaction_date=row["last_transaction_date"],
        is_demo=bool(row["is_demo"]),
        created_at=str(row["created_at"]),
    )


def _row_to_transaction(row: sqlite3.Row) -> TransactionOut:
    return TransactionOut(
        id=int(row["id"]),
        customer_id=int(row["customer_id"]),
        customer_name=str(row["customer_name"]),
        type=row["type"],
        amount=round(float(row["amount"]), 2),
        notes=str(row["notes"] or ""),
        transaction_date=str(row["transaction_date"]),
        created_at=str(row["created_at"]),
        source=row["source"] if row["source"] in ("voice", "manual") else "manual",
        is_demo=bool(row["is_demo"]),
    )


CUSTOMER_WITH_BALANCE_SQL = """
    SELECT
        c.id,
        c.name,
        c.phone,
        c.is_demo,
        c.created_at,
        COALESCE(SUM(CASE WHEN t.type = 'credit' THEN t.amount ELSE 0 END), 0) AS total_credit,
        COALESCE(SUM(CASE WHEN t.type = 'repayment' THEN t.amount ELSE 0 END), 0) AS total_repayment,
        COUNT(t.id) AS transaction_count,
        MAX(t.transaction_date) AS last_transaction_date
    FROM customers c
    LEFT JOIN transactions t ON t.customer_id = c.id
"""


def _fetch_customer_by_id(conn: sqlite3.Connection, customer_id: int) -> CustomerOut | None:
    row = conn.execute(
        f"{CUSTOMER_WITH_BALANCE_SQL} WHERE c.id = ? GROUP BY c.id",
        (customer_id,),
    ).fetchone()
    return _row_to_customer(row) if row else None


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "dukaansaathi-api"}


@app.get("/api/dashboard", response_model=DashboardSummary)
def get_dashboard() -> DashboardSummary:
    today_str = date.today().isoformat()
    with db_session() as conn:
        customer_rows = conn.execute(
            f"{CUSTOMER_WITH_BALANCE_SQL} GROUP BY c.id"
        ).fetchall()
        customers = [_row_to_customer(r) for r in customer_rows]

        total_outstanding = round(sum(c.outstanding_balance for c in customers), 2)
        customers_with_balance = sum(1 for c in customers if c.outstanding_balance > 0)

        today_stats = conn.execute(
            """
            SELECT
                COUNT(*) AS tx_count,
                COALESCE(SUM(CASE WHEN type = 'credit' THEN amount ELSE 0 END), 0) AS credit_sum,
                COALESCE(SUM(CASE WHEN type = 'repayment' THEN amount ELSE 0 END), 0) AS repay_sum
            FROM transactions
            WHERE transaction_date = ?
            """,
            (today_str,),
        ).fetchone()

        recent_rows = conn.execute(
            """
            SELECT
                t.*,
                c.name AS customer_name
            FROM transactions t
            JOIN customers c ON c.id = t.customer_id
            ORDER BY t.transaction_date DESC, t.created_at DESC, t.id DESC
            LIMIT 10
            """
        ).fetchall()

        return DashboardSummary(
            total_outstanding_udhaar=total_outstanding,
            customers_with_balance_count=customers_with_balance,
            total_customers_count=len(customers),
            transactions_today_count=int(today_stats["tx_count"] or 0),
            today_credit_total=round(float(today_stats["credit_sum"] or 0.0), 2),
            today_repayment_total=round(float(today_stats["repay_sum"] or 0.0), 2),
            recent_transactions=[_row_to_transaction(r) for r in recent_rows],
        )


@app.get("/api/customers", response_model=list[CustomerOut])
def list_customers(search: str = Query(default="", max_length=80)) -> list[CustomerOut]:
    query = search.strip().lower()
    with db_session() as conn:
        if query:
            rows = conn.execute(
                f"""
                {CUSTOMER_WITH_BALANCE_SQL}
                WHERE LOWER(c.name) LIKE ? OR c.phone LIKE ?
                GROUP BY c.id
                ORDER BY (total_credit - total_repayment) DESC, c.name COLLATE NOCASE ASC
                """,
                (f"%{query}%", f"%{query}%"),
            ).fetchall()
        else:
            rows = conn.execute(
                f"""
                {CUSTOMER_WITH_BALANCE_SQL}
                GROUP BY c.id
                ORDER BY (total_credit - total_repayment) DESC, c.name COLLATE NOCASE ASC
                """
            ).fetchall()
        return [_row_to_customer(r) for r in rows]


@app.get("/api/customers/{customer_id}", response_model=CustomerDetailResponse)
def get_customer_detail(customer_id: int) -> CustomerDetailResponse:
    with db_session() as conn:
        customer = _fetch_customer_by_id(conn, customer_id)
        if not customer:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Customer with id {customer_id} not found.",
            )
        tx_rows = conn.execute(
            """
            SELECT t.*, c.name AS customer_name
            FROM transactions t
            JOIN customers c ON c.id = t.customer_id
            WHERE t.customer_id = ?
            ORDER BY t.transaction_date DESC, t.created_at DESC, t.id DESC
            """,
            (customer_id,),
        ).fetchall()
        return CustomerDetailResponse(
            customer=customer,
            transactions=[_row_to_transaction(r) for r in tx_rows],
        )


@app.get("/api/customers/{customer_id}/transactions", response_model=list[TransactionOut])
def get_customer_transactions(customer_id: int) -> list[TransactionOut]:
    with db_session() as conn:
        customer = _fetch_customer_by_id(conn, customer_id)
        if not customer:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Customer with id {customer_id} not found.",
            )
        rows = conn.execute(
            """
            SELECT t.*, c.name AS customer_name
            FROM transactions t
            JOIN customers c ON c.id = t.customer_id
            WHERE t.customer_id = ?
            ORDER BY t.transaction_date DESC, t.created_at DESC, t.id DESC
            """,
            (customer_id,),
        ).fetchall()
        return [_row_to_transaction(r) for r in rows]


@app.post("/api/customers", response_model=CustomerOut, status_code=status.HTTP_201_CREATED)
def create_customer(payload: CustomerCreate) -> CustomerOut:
    normalized = payload.name.lower()
    now_iso = datetime.now().isoformat(timespec="seconds")

    with db_session() as conn:
        existing = conn.execute(
            "SELECT id FROM customers WHERE normalized_name = ?",
            (normalized,),
        ).fetchone()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Customer '{payload.name}' already exists.",
            )

        cur = conn.execute(
            """
            INSERT INTO customers (name, normalized_name, phone, is_demo, created_at)
            VALUES (?, ?, ?, 0, ?)
            """,
            (payload.name, normalized, payload.phone, now_iso),
        )
        created = _fetch_customer_by_id(conn, int(cur.lastrowid))
        assert created is not None
        return created


@app.get("/api/transactions", response_model=list[TransactionOut])
def list_transactions(
    limit: int = Query(default=50, ge=1, le=200),
    tx_type: str | None = Query(default=None, alias="type"),
) -> list[TransactionOut]:
    with db_session() as conn:
        if tx_type in ("credit", "repayment"):
            rows = conn.execute(
                """
                SELECT t.*, c.name AS customer_name
                FROM transactions t
                JOIN customers c ON c.id = t.customer_id
                WHERE t.type = ?
                ORDER BY t.transaction_date DESC, t.created_at DESC, t.id DESC
                LIMIT ?
                """,
                (tx_type, limit),
            ).fetchall()
        else:
            rows = conn.execute(
                """
                SELECT t.*, c.name AS customer_name
                FROM transactions t
                JOIN customers c ON c.id = t.customer_id
                ORDER BY t.transaction_date DESC, t.created_at DESC, t.id DESC
                LIMIT ?
                """,
                (limit,),
            ).fetchall()
        return [_row_to_transaction(r) for r in rows]


@app.post(
    "/api/transactions",
    response_model=TransactionCreateResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_transaction(payload: TransactionCreate) -> TransactionCreateResponse:
    if payload.customer_id is None and not payload.customer_name:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Either customer_id or customer_name must be provided.",
        )

    now = datetime.now()
    now_iso = now.isoformat(timespec="seconds")
    tx_date = payload.transaction_date or date.today().isoformat()

    with db_session() as conn:
        # 1. Idempotency / duplicate submission check via client_request_id
        if payload.client_request_id:
            dup = conn.execute(
                "SELECT id FROM transactions WHERE client_request_id = ?",
                (payload.client_request_id,),
            ).fetchone()
            if dup:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Duplicate transaction prevented: this transaction was already saved.",
                )

        # 2. Resolve or create customer
        customer: CustomerOut | None = None
        if payload.customer_id is not None:
            customer = _fetch_customer_by_id(conn, payload.customer_id)
            if not customer:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Customer with id {payload.customer_id} not found.",
                )
        else:
            assert payload.customer_name is not None
            normalized = payload.customer_name.lower()
            existing_row = conn.execute(
                "SELECT id FROM customers WHERE normalized_name = ?",
                (normalized,),
            ).fetchone()
            if existing_row:
                customer = _fetch_customer_by_id(conn, int(existing_row["id"]))
            else:
                if payload.type == "repayment":
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Cannot record repayment for '{payload.customer_name}' because they have no udhaar account yet.",
                    )
                cur = conn.execute(
                    """
                    INSERT INTO customers (name, normalized_name, phone, is_demo, created_at)
                    VALUES (?, ?, '', 0, ?)
                    """,
                    (payload.customer_name, normalized, now_iso),
                )
                customer = _fetch_customer_by_id(conn, int(cur.lastrowid))

        assert customer is not None

        # 3. Short-window identical transaction guard (even without client_request_id)
        cutoff_iso = (now - timedelta(seconds=10)).isoformat(timespec="seconds")
        recent_dup = conn.execute(
            """
            SELECT id FROM transactions
            WHERE customer_id = ?
              AND type = ?
              AND amount = ?
              AND transaction_date = ?
              AND notes = ?
              AND created_at >= ?
            """,
            (
                customer.id,
                payload.type,
                payload.amount,
                tx_date,
                payload.notes,
                cutoff_iso,
            ),
        ).fetchone()
        if recent_dup:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Duplicate transaction prevented: an identical entry was just recorded.",
            )

        # 4. Prevent negative balance on repayment
        if payload.type == "repayment" and payload.amount > customer.outstanding_balance:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Repayment of ₹{payload.amount:g} exceeds {customer.name}'s "
                    f"outstanding balance of ₹{customer.outstanding_balance:g}. "
                    "Negative balances are not allowed."
                ),
            )

        # 5. Insert transaction
        cur = conn.execute(
            """
            INSERT INTO transactions (
                customer_id, type, amount, notes, transaction_date,
                created_at, source, client_request_id, is_demo
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)
            """,
            (
                customer.id,
                payload.type,
                payload.amount,
                payload.notes,
                tx_date,
                now_iso,
                payload.source,
                payload.client_request_id,
            ),
        )
        tx_id = int(cur.lastrowid)

        tx_row = conn.execute(
            """
            SELECT t.*, c.name AS customer_name
            FROM transactions t
            JOIN customers c ON c.id = t.customer_id
            WHERE t.id = ?
            """,
            (tx_id,),
        ).fetchone()
        updated_customer = _fetch_customer_by_id(conn, customer.id)
        assert tx_row is not None and updated_customer is not None

        action_word = "added to" if payload.type == "credit" else "repaid for"
        return TransactionCreateResponse(
            transaction=_row_to_transaction(tx_row),
            customer=updated_customer,
            message=f"₹{payload.amount:g} {action_word} {updated_customer.name}'s udhaar.",
        )

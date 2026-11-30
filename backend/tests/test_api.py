from __future__ import annotations

import asyncio
import sys
from pathlib import Path
from typing import Any

import httpx
import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from database import init_db  # noqa: E402
from main import app  # noqa: E402


class SyncASGITestClient:
    """Synchronous wrapper around httpx.ASGITransport for FastAPI testing."""

    def __init__(self, asgi_app: Any) -> None:
        self._transport = httpx.ASGITransport(app=asgi_app)

    def request(self, method: str, url: str, **kwargs: Any) -> httpx.Response:
        async def _call() -> httpx.Response:
            async with httpx.AsyncClient(
                transport=self._transport, base_url="http://test"
            ) as ac:
                return await ac.request(method, url, **kwargs)

        return asyncio.run(_call())

    def get(self, url: str, **kwargs: Any) -> httpx.Response:
        return self.request("GET", url, **kwargs)

    def post(self, url: str, **kwargs: Any) -> httpx.Response:
        return self.request("POST", url, **kwargs)


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> SyncASGITestClient:
    db_file = tmp_path / "test_dukaansaathi.db"
    monkeypatch.setenv("DUKAANSAATHI_DB_PATH", str(db_file))
    init_db(db_file, seed=True)
    return SyncASGITestClient(app)


def test_seed_data_and_dashboard(client: SyncASGITestClient) -> None:
    resp = client.get("/api/dashboard")
    assert resp.status_code == 200
    data = resp.json()
    assert data["total_customers_count"] == 4
    # Ramesh 500 + Priya 450 + Suresh 1000 + Lakshmi 0 = 1950
    assert data["total_outstanding_udhaar"] == 1950.0
    assert data["customers_with_balance_count"] == 3
    assert data["transactions_today_count"] == 2
    assert len(data["recent_transactions"]) == 10


def test_customer_creation_and_search(client: SyncASGITestClient) -> None:
    create_resp = client.post(
        "/api/customers",
        json={"name": "Meena", "phone": "9898989898"},
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    assert created["name"] == "Meena"
    assert created["outstanding_balance"] == 0.0
    assert created["is_demo"] is False

    # Duplicate customer name should fail with 409
    dup_resp = client.post("/api/customers", json={"name": "meena"})
    assert dup_resp.status_code == 409

    search_resp = client.get("/api/customers", params={"search": "mee"})
    assert search_resp.status_code == 200
    assert len(search_resp.json()) == 1
    assert search_resp.json()[0]["name"] == "Meena"


def test_credit_repayment_and_negative_balance_guard(client: SyncASGITestClient) -> None:
    # Ramesh starts with 500
    customers = client.get("/api/customers", params={"search": "Ramesh"}).json()
    ramesh = customers[0]
    assert ramesh["outstanding_balance"] == 500.0

    # Add 200 credit -> 700
    credit_resp = client.post(
        "/api/transactions",
        json={
            "customer_name": "Ramesh",
            "type": "credit",
            "amount": 200,
            "notes": "Sugar & Rice",
            "client_request_id": "req-credit-1",
        },
    )
    assert credit_resp.status_code == 201
    assert credit_resp.json()["customer"]["outstanding_balance"] == 700.0

    # Repay 100 -> 600
    repay_resp = client.post(
        "/api/transactions",
        json={
            "customer_id": ramesh["id"],
            "type": "repayment",
            "amount": 100,
            "notes": "Cash",
            "client_request_id": "req-repay-1",
        },
    )
    assert repay_resp.status_code == 201
    assert repay_resp.json()["customer"]["outstanding_balance"] == 600.0

    # Attempt to repay 700 (exceeds 600) -> 400
    overpay_resp = client.post(
        "/api/transactions",
        json={
            "customer_id": ramesh["id"],
            "type": "repayment",
            "amount": 700,
            "client_request_id": "req-overpay-1",
        },
    )
    assert overpay_resp.status_code == 400
    assert "Negative balances are not allowed" in overpay_resp.json()["detail"]


def test_duplicate_transaction_prevention(client: SyncASGITestClient) -> None:
    payload = {
        "customer_name": "Priya",
        "type": "credit",
        "amount": 300,
        "notes": "Cooking oil",
        "client_request_id": "req-dup-check-1",
    }
    first = client.post("/api/transactions", json=payload)
    assert first.status_code == 201

    second = client.post("/api/transactions", json=payload)
    assert second.status_code == 409
    assert "Duplicate transaction prevented" in second.json()["detail"]


def test_customer_ledger_endpoint(client: SyncASGITestClient) -> None:
    customers = client.get("/api/customers", params={"search": "Suresh"}).json()
    suresh_id = customers[0]["id"]

    detail = client.get(f"/api/customers/{suresh_id}")
    assert detail.status_code == 200
    assert detail.json()["customer"]["outstanding_balance"] == 1000.0
    assert len(detail.json()["transactions"]) == 3

    txs = client.get(f"/api/customers/{suresh_id}/transactions")
    assert txs.status_code == 200
    assert len(txs.json()) == 3

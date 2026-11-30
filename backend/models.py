from __future__ import annotations

from datetime import date
from typing import Literal

from pydantic import BaseModel, Field, field_validator


class CustomerCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)
    phone: str = Field(default="", max_length=20)

    @field_validator("name")
    @classmethod
    def clean_name(cls, v: str) -> str:
        cleaned = " ".join(v.strip().split())
        if not cleaned:
            raise ValueError("Customer name cannot be empty.")
        return cleaned

    @field_validator("phone")
    @classmethod
    def clean_phone(cls, v: str) -> str:
        return v.strip()


class CustomerOut(BaseModel):
    id: int
    name: str
    phone: str
    outstanding_balance: float
    total_credit: float
    total_repayment: float
    transaction_count: int
    last_transaction_date: str | None = None
    is_demo: bool
    created_at: str


class TransactionCreate(BaseModel):
    customer_id: int | None = None
    customer_name: str | None = Field(default=None, max_length=80)
    type: Literal["credit", "repayment"]
    amount: float = Field(..., gt=0, le=10_000_000)
    notes: str = Field(default="", max_length=240)
    transaction_date: str | None = None
    source: Literal["voice", "manual"] = "voice"
    client_request_id: str | None = Field(default=None, max_length=120)

    @field_validator("amount")
    @classmethod
    def round_amount(cls, v: float) -> float:
        rounded = round(float(v), 2)
        if rounded <= 0:
            raise ValueError("Amount must be greater than zero.")
        return rounded

    @field_validator("customer_name")
    @classmethod
    def clean_customer_name(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = " ".join(v.strip().split())
        return cleaned or None

    @field_validator("notes")
    @classmethod
    def clean_notes(cls, v: str) -> str:
        return v.strip()

    @field_validator("transaction_date")
    @classmethod
    def validate_date(cls, v: str | None) -> str:
        if not v:
            return date.today().isoformat()
        # Validate YYYY-MM-DD
        date.fromisoformat(v)
        return v


class TransactionOut(BaseModel):
    id: int
    customer_id: int
    customer_name: str
    type: Literal["credit", "repayment"]
    amount: float
    notes: str
    transaction_date: str
    created_at: str
    source: Literal["voice", "manual"]
    is_demo: bool


class TransactionCreateResponse(BaseModel):
    transaction: TransactionOut
    customer: CustomerOut
    message: str


class CustomerDetailResponse(BaseModel):
    customer: CustomerOut
    transactions: list[TransactionOut]


class DashboardSummary(BaseModel):
    total_outstanding_udhaar: float
    customers_with_balance_count: int
    total_customers_count: int
    transactions_today_count: int
    today_credit_total: float
    today_repayment_total: float
    recent_transactions: list[TransactionOut]

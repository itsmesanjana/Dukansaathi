import type {
  Customer,
  CustomerDetail,
  DashboardSummary,
  Transaction,
  TransactionType,
} from "../types";

const API_BASE = import.meta.env.VITE_API_URL ?? "";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { detail?: string };
      if (body.detail) detail = body.detail;
    } catch {
      // ignore json parse error
    }
    throw new Error(detail);
  }

  return (await res.json()) as T;
}

export function fetchDashboard(): Promise<DashboardSummary> {
  return request<DashboardSummary>("/api/dashboard");
}

export function fetchCustomers(search = ""): Promise<Customer[]> {
  const params = search.trim()
    ? `?search=${encodeURIComponent(search.trim())}`
    : "";
  return request<Customer[]>(`/api/customers${params}`);
}

export function fetchCustomerDetail(customerId: number): Promise<CustomerDetail> {
  return request<CustomerDetail>(`/api/customers/${customerId}`);
}

export function createCustomer(payload: {
  name: string;
  phone?: string;
}): Promise<Customer> {
  return request<Customer>("/api/customers", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchTransactions(limit = 50): Promise<Transaction[]> {
  return request<Transaction[]>(`/api/transactions?limit=${limit}`);
}

export function createTransaction(payload: {
  customer_id?: number;
  customer_name?: string;
  type: TransactionType;
  amount: number;
  notes?: string;
  transaction_date?: string;
  source?: "voice" | "manual";
  client_request_id?: string;
}): Promise<{ transaction: Transaction; customer: Customer; message: string }> {
  return request("/api/transactions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

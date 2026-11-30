import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Store,
  X,
} from "lucide-react";
import {
  createCustomer,
  createTransaction,
  fetchCustomerDetail,
  fetchCustomers,
  fetchDashboard,
} from "./api/client";
import { CustomerDirectory } from "./components/CustomerDirectory";
import { CustomerLedgerModal } from "./components/CustomerLedgerModal";
import { DashboardStats } from "./components/DashboardStats";
import { RecentActivity } from "./components/RecentActivity";
import { VoiceAssistantCard } from "./components/VoiceAssistantCard";
import type {
  Customer,
  CustomerDetail,
  DashboardSummary,
  ParsedTransactionDraft,
  TransactionType,
} from "./types";

interface ToastState {
  type: "success" | "error";
  message: string;
}

export function App() {
  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(
    null
  );
  const [customerDetail, setCustomerDetail] = useState<CustomerDetail | null>(
    null
  );
  const [detailLoading, setDetailLoading] = useState(false);

  const showToast = useCallback((type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 4500);
  }, []);

  const loadData = useCallback(async (search = "") => {
    setLoading(true);
    setApiError(null);
    try {
      const [dashData, custData] = await Promise.all([
        fetchDashboard(),
        fetchCustomers(search),
      ]);
      setDashboard(dashData);
      setCustomers(custData);
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : "Backend se connect nahi ho paya. Make sure FastAPI server is running on port 8000."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(searchQuery);
  }, [loadData, searchQuery]);

  const openCustomerLedger = useCallback(async (customerId: number) => {
    setSelectedCustomerId(customerId);
    setDetailLoading(true);
    try {
      const detail = await fetchCustomerDetail(customerId);
      setCustomerDetail(detail);
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Could not load customer ledger."
      );
      setSelectedCustomerId(null);
    } finally {
      setDetailLoading(false);
    }
  }, [showToast]);

  const refreshAll = useCallback(
    async (activeCustomerId: number | null) => {
      await loadData(searchQuery);
      if (activeCustomerId !== null) {
        const detail = await fetchCustomerDetail(activeCustomerId);
        setCustomerDetail(detail);
      }
    },
    [loadData, searchQuery]
  );

  const handleConfirmVoiceTransaction = async (
    draft: ParsedTransactionDraft,
    clientRequestId: string
  ) => {
    const res = await createTransaction({
      customer_id: draft.matchedCustomer?.id,
      customer_name: draft.matchedCustomer ? undefined : draft.customerName,
      type: draft.intent,
      amount: draft.amount,
      notes: draft.notes,
      transaction_date: draft.transactionDate,
      source: "voice",
      client_request_id: clientRequestId,
    });
    showToast("success", res.message);
    await refreshAll(selectedCustomerId);
    return { customer: res.customer, message: res.message };
  };

  const handleManualLedgerTransaction = async (payload: {
    customer_id: number;
    type: TransactionType;
    amount: number;
    notes?: string;
    transaction_date?: string;
    source: "manual";
    client_request_id: string;
  }) => {
    const res = await createTransaction(payload);
    showToast("success", res.message);
    await refreshAll(payload.customer_id);
  };

  const handleAddCustomer = async (payload: {
    name: string;
    phone?: string;
  }) => {
    const created = await createCustomer(payload);
    showToast("success", `${created.name} added to khata.`);
    await loadData(searchQuery);
  };

  return (
    <div className="min-h-screen bg-ivory-100 text-charcoal-900">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-ivory-100/90 backdrop-blur-md border-b border-ivory-300">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-forest-700 text-white flex items-center justify-center shadow-sm">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-charcoal-900 leading-none">
                DukaanSaathi
              </h1>
              <p className="text-[11px] font-medium text-charcoal-500 mt-0.5">
                Voice-First Digital Udhaar Khata
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-full bg-forest-50 text-forest-800 border border-forest-100">
              Speak → Confirm → Save
            </span>
            <span className="hidden sm:inline-flex items-center text-[11px] font-semibold px-2.5 py-1 rounded-full bg-ivory-200 text-charcoal-700">
              Demo Data Pre-loaded
            </span>
            <button
              type="button"
              onClick={() => loadData(searchQuery)}
              aria-label="Refresh ledger"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-ivory-300 hover:bg-ivory-200 px-3 py-2 text-xs font-semibold text-charcoal-700 transition-colors"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-16">
        {apiError && (
          <div
            role="alert"
            className="rounded-2xl bg-red-50 border border-red-200 p-4 flex items-start gap-3 text-red-900"
          >
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold">Backend Connection Error</p>
              <p className="mt-0.5 text-red-800">{apiError}</p>
            </div>
          </div>
        )}

        {/* Primary Action: Voice Assistant */}
        <VoiceAssistantCard
          customers={customers}
          onConfirmTransaction={handleConfirmVoiceTransaction}
          onSelectCustomer={openCustomerLedger}
        />

        {/* KPI Summary Cards */}
        <DashboardStats summary={dashboard} loading={loading} />

        {/* Two-Column Directory & Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7">
            <CustomerDirectory
              customers={customers}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onSelectCustomer={openCustomerLedger}
              onAddCustomer={handleAddCustomer}
              loading={loading}
            />
          </div>
          <div className="lg:col-span-5">
            <RecentActivity
              transactions={dashboard?.recent_transactions ?? []}
              onSelectCustomer={openCustomerLedger}
              loading={loading}
            />
          </div>
        </div>
      </main>

      {/* Customer Ledger Slide-over / Modal */}
      {selectedCustomerId !== null && (
        <CustomerLedgerModal
          detail={customerDetail}
          loading={detailLoading}
          onClose={() => {
            setSelectedCustomerId(null);
            setCustomerDetail(null);
          }}
          onRecordManualTransaction={handleManualLedgerTransaction}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-2xl shadow-card border px-4 py-3 flex items-center gap-2.5 ${
            toast.type === "success"
              ? "bg-forest-800 text-white border-forest-700"
              : "bg-red-700 text-white border-red-600"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 shrink-0" />
          )}
          <span className="text-sm font-medium">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="ml-2 opacity-80 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default App;

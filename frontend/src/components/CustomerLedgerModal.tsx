import React, { useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Mic,
  Phone,
  Plus,
  X,
} from "lucide-react";
import type {
  CustomerDetail,
  TransactionType,
} from "../types";

interface CustomerLedgerModalProps {
  detail: CustomerDetail | null;
  loading: boolean;
  onClose: () => void;
  onRecordManualTransaction: (payload: {
    customer_id: number;
    type: TransactionType;
    amount: number;
    notes?: string;
    transaction_date?: string;
    source: "manual";
    client_request_id: string;
  }) => Promise<void>;
}

export const CustomerLedgerModal: React.FC<CustomerLedgerModalProps> = ({
  detail,
  loading,
  onClose,
  onRecordManualTransaction,
}) => {
  const [entryType, setEntryType] = useState<TransactionType | null>(null);
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!detail && !loading) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !entryType || saving) return;
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError("Please enter a valid positive amount.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onRecordManualTransaction({
        customer_id: detail.customer.id,
        type: entryType,
        amount: Math.round(numeric * 100) / 100,
        notes: notes.trim(),
        transaction_date: new Date().toISOString().slice(0, 10),
        source: "manual",
        client_request_id: crypto.randomUUID(),
      });
      setEntryType(null);
      setAmount("");
      setNotes("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save transaction."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-charcoal-900/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Customer Udhaar Ledger"
    >
      <div className="w-full sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white border border-ivory-300 shadow-card p-5 sm:p-6">
        {loading && !detail ? (
          <div className="py-12 text-center text-sm text-charcoal-500">
            Loading customer ledger...
          </div>
        ) : (
          detail && (
            <>
              {/* Header */}
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-ivory-200">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-bold text-charcoal-900">
                      {detail.customer.name}
                    </h3>
                    {detail.customer.is_demo && (
                      <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-ivory-200 text-charcoal-500">
                        Demo Data
                      </span>
                    )}
                  </div>
                  {detail.customer.phone && (
                    <p className="text-xs text-charcoal-500 inline-flex items-center gap-1 mt-1">
                      <Phone className="w-3.5 h-3.5" />
                      {detail.customer.phone}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close ledger"
                  className="p-2 rounded-xl bg-ivory-100 hover:bg-ivory-200 text-charcoal-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Balance Banner */}
              <div className="mt-4 rounded-2xl bg-ivory-50 border border-ivory-300 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-500">
                    Outstanding Balance
                  </p>
                  <p className="text-3xl font-extrabold text-charcoal-900 mt-0.5">
                    ₹
                    {detail.customer.outstanding_balance.toLocaleString(
                      "en-IN"
                    )}
                  </p>
                  <p className="text-xs text-charcoal-500 mt-1">
                    Total Credit: ₹
                    {detail.customer.total_credit.toLocaleString("en-IN")} ·
                    Repaid: ₹
                    {detail.customer.total_repayment.toLocaleString("en-IN")}
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEntryType("credit");
                      setError(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-950"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Udhaar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEntryType("repayment");
                      setError(null);
                    }}
                    disabled={detail.customer.outstanding_balance <= 0}
                    className="inline-flex items-center gap-1 rounded-xl bg-forest-700 hover:bg-forest-800 disabled:opacity-45 px-3 py-2 text-xs font-semibold text-white"
                  >
                    <ArrowDownLeft className="w-3.5 h-3.5" />
                    Repayment
                  </button>
                </div>
              </div>

              {/* Quick Manual Entry inside Ledger */}
              {entryType && (
                <form
                  onSubmit={handleSave}
                  className="mt-4 rounded-2xl bg-ivory-100 border border-ivory-300 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-charcoal-700">
                      {entryType === "credit"
                        ? "New Credit (Udhaar)"
                        : "Record Repayment (Jama)"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEntryType(null)}
                      className="text-xs text-charcoal-500 hover:text-charcoal-900"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="number"
                      required
                      min="1"
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="Amount in ₹"
                      className="rounded-xl border border-ivory-300 bg-white px-3 py-2 text-sm font-semibold text-charcoal-900 focus:outline-none focus:border-forest-700"
                    />
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Notes (optional)"
                      className="rounded-xl border border-ivory-300 bg-white px-3 py-2 text-sm text-charcoal-900 focus:outline-none focus:border-forest-700"
                    />
                  </div>
                  {error && (
                    <p className="text-xs font-medium text-red-700">{error}</p>
                  )}
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-xl bg-forest-700 hover:bg-forest-800 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white"
                    >
                      {saving ? "Saving..." : "Confirm & Save"}
                    </button>
                  </div>
                </form>
              )}

              {/* Transaction History */}
              <div className="mt-5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-charcoal-500 mb-3">
                  Transaction History ({detail.transactions.length})
                </h4>
                {detail.transactions.length === 0 ? (
                  <p className="py-6 text-center text-sm text-charcoal-500">
                    No transactions recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {detail.transactions.map((tx) => {
                      const isCredit = tx.type === "credit";
                      return (
                        <div
                          key={tx.id}
                          className="rounded-2xl border border-ivory-200 bg-white p-3.5 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                isCredit
                                  ? "bg-amber-50 text-amber-800"
                                  : "bg-forest-50 text-forest-700"
                              }`}
                            >
                              {isCredit ? (
                                <ArrowUpRight className="w-4 h-4" />
                              ) : (
                                <ArrowDownLeft className="w-4 h-4" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-charcoal-900">
                                  {isCredit ? "Udhaar Given" : "Repayment Jama"}
                                </span>
                                {tx.source === "voice" && (
                                  <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-forest-50 text-forest-700">
                                    <Mic className="w-2.5 h-2.5" />
                                    Voice
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-charcoal-500 truncate">
                                {tx.transaction_date}
                                {tx.notes ? ` · ${tx.notes}` : ""}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`text-sm font-bold shrink-0 ${
                              isCredit ? "text-amber-800" : "text-forest-700"
                            }`}
                          >
                            {isCredit ? "+" : "-"}₹
                            {tx.amount.toLocaleString("en-IN")}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )
        )}
      </div>
    </div>
  );
};

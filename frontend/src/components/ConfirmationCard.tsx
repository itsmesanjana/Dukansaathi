import React, { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  Check,
  FileText,
  IndianRupee,
  Loader2,
  User,
  X,
} from "lucide-react";
import type {
  Customer,
  ParsedTransactionDraft,
  TransactionType,
} from "../types";
import { buildConfirmationPrompt } from "../utils/intentParser";

interface ConfirmationCardProps {
  draft: ParsedTransactionDraft;
  customers: Customer[];
  isSaving: boolean;
  onConfirm: (editedDraft: ParsedTransactionDraft) => void;
  onCancel: () => void;
}

export const ConfirmationCard: React.FC<ConfirmationCardProps> = ({
  draft,
  customers,
  isSaving,
  onConfirm,
  onCancel,
}) => {
  const [customerName, setCustomerName] = useState(draft.customerName);
  const [amountStr, setAmountStr] = useState(
    draft.amount > 0 ? String(draft.amount) : ""
  );
  const [intent, setIntent] = useState<TransactionType>(draft.intent);
  const [transactionDate, setTransactionDate] = useState(draft.transactionDate);
  const [notes, setNotes] = useState(draft.notes);

  const matchedCustomer = useMemo(
    () =>
      customers.find(
        (c) => c.name.trim().toLowerCase() === customerName.trim().toLowerCase()
      ),
    [customers, customerName]
  );

  const parsedAmount = Number(amountStr);
  const isValid =
    customerName.trim().length > 0 &&
    Number.isFinite(parsedAmount) &&
    parsedAmount > 0 &&
    transactionDate.length === 10;

  const livePrompt = isValid
    ? buildConfirmationPrompt(intent, customerName.trim(), parsedAmount)
    : "Kripya neeche details check karke confirm karein.";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || isSaving) return;
    onConfirm({
      ...draft,
      customerName: customerName.trim(),
      amount: Math.round(parsedAmount * 100) / 100,
      intent,
      transactionDate,
      notes: notes.trim(),
      matchedCustomer,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-5 rounded-2xl border-2 border-forest-700/25 bg-ivory-50 p-5 shadow-soft"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-ivory-300">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-forest-700">
            Confirm Before Saving
          </p>
          <p className="text-base sm:text-lg font-bold text-charcoal-900 mt-0.5">
            {livePrompt}
          </p>
        </div>
        {matchedCustomer ? (
          <span className="self-start sm:self-auto text-xs font-semibold px-3 py-1 rounded-full bg-white border border-ivory-300 text-charcoal-700">
            Current Balance: ₹
            {matchedCustomer.outstanding_balance.toLocaleString("en-IN")}
          </span>
        ) : customerName.trim() ? (
          <span className="self-start sm:self-auto text-xs font-semibold px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
            New Customer Account
          </span>
        ) : null}
      </div>

      {/* Editable Fields */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {/* Customer Name */}
        <div>
          <label className="block text-xs font-semibold text-charcoal-700 mb-1">
            Customer Name
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-charcoal-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Ramesh"
              className="w-full rounded-xl border border-ivory-300 bg-white pl-9 pr-3 py-2.5 text-sm font-medium text-charcoal-900 focus:outline-none focus:border-forest-700"
            />
          </div>
        </div>

        {/* Amount */}
        <div>
          <label className="block text-xs font-semibold text-charcoal-700 mb-1">
            Amount (₹)
          </label>
          <div className="relative">
            <IndianRupee className="w-4 h-4 text-charcoal-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="number"
              required
              min="1"
              step="0.01"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              placeholder="200"
              className="w-full rounded-xl border border-ivory-300 bg-white pl-9 pr-3 py-2.5 text-sm font-bold text-charcoal-900 focus:outline-none focus:border-forest-700"
            />
          </div>
        </div>

        {/* Transaction Type */}
        <div>
          <label className="block text-xs font-semibold text-charcoal-700 mb-1">
            Transaction Type
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setIntent("credit")}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-3 text-xs font-semibold border transition-colors ${
                intent === "credit"
                  ? "bg-amber-100 border-amber-400 text-amber-950"
                  : "bg-white border-ivory-300 text-charcoal-700 hover:bg-ivory-100"
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              Udhaar Given
            </button>
            <button
              type="button"
              onClick={() => setIntent("repayment")}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-3 text-xs font-semibold border transition-colors ${
                intent === "repayment"
                  ? "bg-forest-100 border-forest-600 text-forest-900"
                  : "bg-white border-ivory-300 text-charcoal-700 hover:bg-ivory-100"
              }`}
            >
              <ArrowDownLeft className="w-4 h-4" />
              Repayment (Jama)
            </button>
          </div>
        </div>

        {/* Date */}
        <div>
          <label className="block text-xs font-semibold text-charcoal-700 mb-1">
            Date
          </label>
          <div className="relative">
            <Calendar className="w-4 h-4 text-charcoal-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="date"
              required
              value={transactionDate}
              onChange={(e) => setTransactionDate(e.target.value)}
              className="w-full rounded-xl border border-ivory-300 bg-white pl-9 pr-3 py-2.5 text-sm text-charcoal-900 focus:outline-none focus:border-forest-700"
            />
          </div>
        </div>

        {/* Optional Notes */}
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-charcoal-700 mb-1">
            Notes (Optional)
          </label>
          <div className="relative">
            <FileText className="w-4 h-4 text-charcoal-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Atta, Dal, Sugar or Cash / UPI"
              className="w-full rounded-xl border border-ivory-300 bg-white pl-9 pr-3 py-2.5 text-sm text-charcoal-900 focus:outline-none focus:border-forest-700"
            />
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-5 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSaving}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-ivory-300 bg-white hover:bg-ivory-200 px-4 py-2.5 text-sm font-semibold text-charcoal-700 transition-colors"
        >
          <X className="w-4 h-4" />
          Cancel
        </button>
        <button
          type="submit"
          disabled={!isValid || isSaving}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest-700 hover:bg-forest-800 disabled:opacity-50 disabled:cursor-not-allowed px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-colors"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Check className="w-4 h-4" />
              Confirm &amp; Save
            </>
          )}
        </button>
      </div>
    </form>
  );
};

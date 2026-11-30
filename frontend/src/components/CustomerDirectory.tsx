import React, { useState } from "react";
import {
  ChevronRight,
  Phone,
  Plus,
  Search,
  UserPlus,
  X,
} from "lucide-react";
import type { Customer } from "../types";

interface CustomerDirectoryProps {
  customers: Customer[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectCustomer: (customerId: number) => void;
  onAddCustomer: (payload: { name: string; phone?: string }) => Promise<void>;
  loading: boolean;
}

export const CustomerDirectory: React.FC<CustomerDirectoryProps> = ({
  customers,
  searchQuery,
  onSearchChange,
  onSelectCustomer,
  onAddCustomer,
  loading,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || submitting) return;
    setSubmitting(true);
    setFormError(null);
    try {
      await onAddCustomer({ name: newName.trim(), phone: newPhone.trim() });
      setNewName("");
      setNewPhone("");
      setShowAddForm(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not add customer."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label="Customer Directory"
      className="rounded-3xl bg-white border border-ivory-300 shadow-soft p-5 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-charcoal-900">
            Customer Khata Directory
          </h3>
          <p className="text-xs text-charcoal-500">
            Tap any customer to view their complete udhaar &amp; repayment ledger
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowAddForm((prev) => !prev);
            setFormError(null);
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-ivory-100 hover:bg-ivory-200 border border-ivory-300 px-3.5 py-2 text-xs font-semibold text-charcoal-900 transition-colors"
        >
          {showAddForm ? (
            <>
              <X className="w-4 h-4" />
              Close
            </>
          ) : (
            <>
              <UserPlus className="w-4 h-4 text-forest-700" />
              Add Customer
            </>
          )}
        </button>
      </div>

      {/* Add Customer Inline Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreate}
          className="mt-4 rounded-2xl bg-ivory-50 border border-ivory-300 p-4 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Customer Name (e.g. Meena)"
              className="rounded-xl border border-ivory-300 bg-white px-3.5 py-2.5 text-sm text-charcoal-900 focus:outline-none focus:border-forest-700"
            />
            <input
              type="tel"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="Phone Number (Optional)"
              className="rounded-xl border border-ivory-300 bg-white px-3.5 py-2.5 text-sm text-charcoal-900 focus:outline-none focus:border-forest-700"
            />
          </div>
          {formError && (
            <p className="text-xs font-medium text-red-700">{formError}</p>
          )}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || !newName.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-forest-700 hover:bg-forest-800 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white"
            >
              <Plus className="w-4 h-4" />
              {submitting ? "Adding..." : "Save Customer"}
            </button>
          </div>
        </form>
      )}

      {/* Search Bar */}
      <div className="mt-4 relative">
        <Search className="w-4 h-4 text-charcoal-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search customer by name or phone..."
          aria-label="Search customers"
          className="w-full rounded-xl border border-ivory-300 bg-ivory-50 pl-10 pr-4 py-2.5 text-sm text-charcoal-900 placeholder:text-charcoal-500/70 focus:outline-none focus:bg-white focus:border-forest-700"
        />
      </div>

      {/* Customer List */}
      <div className="mt-4 divide-y divide-ivory-200">
        {loading && customers.length === 0 ? (
          <p className="py-8 text-center text-sm text-charcoal-500">
            Loading customers...
          </p>
        ) : customers.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-medium text-charcoal-700">
              No customers found
            </p>
            <p className="text-xs text-charcoal-500 mt-1">
              Try a different search or add a new customer above.
            </p>
          </div>
        ) : (
          customers.map((customer) => {
            const hasBalance = customer.outstanding_balance > 0;
            return (
              <button
                key={customer.id}
                type="button"
                onClick={() => onSelectCustomer(customer.id)}
                className="w-full py-3.5 px-2 -mx-2 rounded-2xl hover:bg-ivory-50 transition-colors flex items-center justify-between gap-3 text-left group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-forest-50 border border-forest-100 text-forest-800 font-bold text-sm flex items-center justify-center shrink-0">
                    {customer.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-charcoal-900 truncate">
                        {customer.name}
                      </span>
                      {customer.is_demo && (
                        <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-ivory-200 text-charcoal-500">
                          Demo
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-charcoal-500 mt-0.5">
                      {customer.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          {customer.phone}
                        </span>
                      )}
                      <span>· {customer.transaction_count} entries</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <p
                      className={`text-sm font-bold ${
                        hasBalance ? "text-amber-800" : "text-forest-700"
                      }`}
                    >
                      ₹{customer.outstanding_balance.toLocaleString("en-IN")}
                    </p>
                    <p className="text-[11px] text-charcoal-500">
                      {hasBalance ? "Baaki" : "Settled"}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-charcoal-500 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
};

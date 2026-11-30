import React from "react";
import { ArrowDownLeft, ArrowUpRight, Mic } from "lucide-react";
import type { Transaction } from "../types";

interface RecentActivityProps {
  transactions: Transaction[];
  onSelectCustomer: (customerId: number) => void;
  loading: boolean;
}

export const RecentActivity: React.FC<RecentActivityProps> = ({
  transactions,
  onSelectCustomer,
  loading,
}) => {
  return (
    <section
      aria-label="Recent Activity"
      className="rounded-3xl bg-white border border-ivory-300 shadow-soft p-5 sm:p-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-charcoal-900">
            Recent Khata Activity
          </h3>
          <p className="text-xs text-charcoal-500">
            Latest credit &amp; repayment entries across your shop
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-2.5">
        {loading && transactions.length === 0 ? (
          <p className="py-8 text-center text-sm text-charcoal-500">
            Loading recent activity...
          </p>
        ) : transactions.length === 0 ? (
          <p className="py-8 text-center text-sm text-charcoal-500">
            No transactions yet. Use the voice assistant above to add one!
          </p>
        ) : (
          transactions.map((tx) => {
            const isCredit = tx.type === "credit";
            return (
              <button
                key={tx.id}
                type="button"
                onClick={() => onSelectCustomer(tx.customer_id)}
                className="w-full rounded-2xl border border-ivory-200 hover:border-ivory-300 hover:bg-ivory-50 p-3.5 flex items-center justify-between gap-3 text-left transition-colors"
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
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-semibold text-charcoal-900">
                        {tx.customer_name}
                      </span>
                      <span className="text-xs text-charcoal-500">
                        {isCredit ? "took udhaar" : "repaid"}
                      </span>
                      {tx.source === "voice" && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-forest-50 text-forest-700">
                          <Mic className="w-2.5 h-2.5" />
                          Voice
                        </span>
                      )}
                      {tx.is_demo && (
                        <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-ivory-200 text-charcoal-500">
                          Demo
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-charcoal-500 truncate mt-0.5">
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
                  {isCredit ? "+" : "-"}₹{tx.amount.toLocaleString("en-IN")}
                </span>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
};

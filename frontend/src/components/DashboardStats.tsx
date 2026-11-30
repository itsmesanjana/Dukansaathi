import React from "react";
import { BookOpen, IndianRupee, TrendingUp, Users } from "lucide-react";
import type { DashboardSummary } from "../types";

interface DashboardStatsProps {
  summary: DashboardSummary | null;
  loading: boolean;
}

export const DashboardStats: React.FC<DashboardStatsProps> = ({
  summary,
  loading,
}) => {
  if (loading && !summary) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-28 rounded-2xl bg-white border border-ivory-300 animate-pulse p-5"
          />
        ))}
      </div>
    );
  }

  const totalOutstanding = summary?.total_outstanding_udhaar ?? 0;
  const customersWithBalance = summary?.customers_with_balance_count ?? 0;
  const totalCustomers = summary?.total_customers_count ?? 0;
  const todayCount = summary?.transactions_today_count ?? 0;
  const todayCredit = summary?.today_credit_total ?? 0;
  const todayRepayment = summary?.today_repayment_total ?? 0;

  return (
    <section
      aria-label="Shop Udhaar Summary"
      className="grid grid-cols-1 sm:grid-cols-3 gap-4"
    >
      {/* Total Outstanding Udhaar */}
      <div className="rounded-2xl bg-forest-800 text-white p-5 shadow-card flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-forest-100">
            Total Outstanding Udhaar
          </span>
          <span className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center">
            <IndianRupee className="w-4 h-4 text-forest-100" />
          </span>
        </div>
        <div className="mt-3">
          <p className="text-3xl font-extrabold tracking-tight tabular-nums">
            ₹{totalOutstanding.toLocaleString("en-IN")}
          </p>
          <p className="text-xs text-forest-100/80 mt-1">
            Calculated live from all customer ledgers
          </p>
        </div>
      </div>

      {/* Customers with Balance */}
      <div className="rounded-2xl bg-white border border-ivory-300 p-5 shadow-soft flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-charcoal-500">
            Customers with Udhaar
          </span>
          <span className="w-8 h-8 rounded-xl bg-ivory-100 flex items-center justify-center">
            <Users className="w-4 h-4 text-forest-700" />
          </span>
        </div>
        <div className="mt-3">
          <p className="text-3xl font-extrabold text-charcoal-900">
            {customersWithBalance}
            <span className="text-base font-medium text-charcoal-500 ml-1.5">
              / {totalCustomers} total
            </span>
          </p>
          <p className="text-xs text-charcoal-500 mt-1">
            Active accounts with pending balance
          </p>
        </div>
      </div>

      {/* Transactions Today */}
      <div className="rounded-2xl bg-white border border-ivory-300 p-5 shadow-soft flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-charcoal-500">
            Recorded Today
          </span>
          <span className="w-8 h-8 rounded-xl bg-ivory-100 flex items-center justify-center">
            {todayCount > 0 ? (
              <TrendingUp className="w-4 h-4 text-forest-700" />
            ) : (
              <BookOpen className="w-4 h-4 text-charcoal-500" />
            )}
          </span>
        </div>
        <div className="mt-3">
          <p className="text-3xl font-extrabold text-charcoal-900">
            {todayCount}
            <span className="text-base font-medium text-charcoal-500 ml-1.5">
              entries
            </span>
          </p>
          <p className="text-xs text-charcoal-500 mt-1">
            +₹{todayCredit.toLocaleString("en-IN")} credit · -₹
            {todayRepayment.toLocaleString("en-IN")} repaid
          </p>
        </div>
      </div>
    </section>
  );
};

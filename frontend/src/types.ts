export type TransactionType = "credit" | "repayment";

export type VoiceLanguageCode = "hi-IN" | "en-IN" | "te-IN" | "mr-IN";

export interface LanguageOption {
  code: VoiceLanguageCode;
  label: string;
  nativeLabel: string;
  hint: string;
}

export interface Customer {
  id: number;
  name: string;
  phone: string;
  outstanding_balance: number;
  total_credit: number;
  total_repayment: number;
  transaction_count: number;
  last_transaction_date: string | null;
  is_demo: boolean;
  created_at: string;
}

export interface Transaction {
  id: number;
  customer_id: number;
  customer_name: string;
  type: TransactionType;
  amount: number;
  notes: string;
  transaction_date: string;
  created_at: string;
  source: "voice" | "manual";
  is_demo: boolean;
}

export interface CustomerDetail {
  customer: Customer;
  transactions: Transaction[];
}

export interface DashboardSummary {
  total_outstanding_udhaar: number;
  customers_with_balance_count: number;
  total_customers_count: number;
  transactions_today_count: number;
  today_credit_total: number;
  today_repayment_total: number;
  recent_transactions: Transaction[];
}

export interface ParsedTransactionDraft {
  intent: TransactionType;
  customerName: string;
  amount: number;
  transactionDate: string;
  notes: string;
  rawTranscript: string;
  confirmationPrompt: string;
  matchedCustomer?: Customer;
}

export type ParseResult =
  | {
      status: "transaction";
      intent: TransactionType;
      customerName: string;
      amount: number;
      notes: string;
      confirmationPrompt: string;
    }
  | {
      status: "balance_query";
      customerName: string;
    }
  | {
      status: "incomplete";
      intent?: TransactionType;
      customerName?: string;
      amount?: number;
      reason: string;
    }
  | {
      status: "unsupported";
      reason: string;
    };

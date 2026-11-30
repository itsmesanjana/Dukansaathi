import type { ParseResult, TransactionType } from "../types";

const DEVANAGARI_DIGITS = "०१२३४५६७८९";
const TELUGU_DIGITS = "౦౧౨౩౪౫౬౭౮౯";

function normalizeNumerals(input: string): string {
  return input
    .replace(/[०-९]/g, (ch) => String(DEVANAGARI_DIGITS.indexOf(ch)))
    .replace(/[౦-౯]/g, (ch) => String(TELUGU_DIGITS.indexOf(ch)));
}

const SPOKEN_NUMBER_WORDS: Record<string, number> = {
  "ek sau": 100,
  "do sau": 200,
  "teen sau": 300,
  "char sau": 400,
  "chaar sau": 400,
  "paanch sau": 500,
  "panch sau": 500,
  "chhe sau": 600,
  "saat sau": 700,
  "aath sau": 800,
  "nau sau": 900,
  "ek hazaar": 1000,
  "ek hajar": 1000,
  "do hazaar": 2000,
  "pachas": 50,
  "pachaas": 50,
  "sau": 100,
  "hazaar": 1000,
  "hajar": 1000,
};

function extractAmount(normalized: string): number | undefined {
  const numericMatch = normalized.match(/₹?\s*(\d+(?:,\d+)*(?:\.\d{1,2})?)/);
  if (numericMatch) {
    const val = Number(numericMatch[1].replace(/,/g, ""));
    if (Number.isFinite(val) && val > 0) {
      return Math.round(val * 100) / 100;
    }
  }

  const lower = normalized.toLowerCase();
  for (const [phrase, val] of Object.entries(SPOKEN_NUMBER_WORDS)) {
    const pattern = new RegExp(`\\b${phrase}\\b`, "i");
    if (pattern.test(lower)) {
      return val;
    }
  }

  return undefined;
}

const BALANCE_PATTERNS = [
  /\bkitn[aei]\s+(?:udhaar|udhar|pais[ae]|baaki|baki)\b/i,
  /\b(?:baaki|baki|bakaya)\s+hai\b/i,
  /\b(?:balance|due|pending)\b/i,
  /\bhow\s+much\b/i,
  /कितन[ाेी]\s+(?:उधार|पैसे|बाकी|बकाया)/,
  /(?:बाकी|बकाया)\s+है/,
  /किती\s+(?:उधार|बाकी)/,
  /ఎంత\s+(?:బాకీ|ఉధార్)/,
];

const REPAYMENT_PATTERNS = [
  /\bwapas\b/i,
  /\bvapas\b/i,
  /\bjama\b/i,
  /\b(?:paid|repaid|repayment|returned|return|received|settled|clear)\b/i,
  /\bchuk[ae]?y?[ae]?\b/i,
  /\bdiye\b/i,
  /\bde\s+diya\b/i,
  /वापस|जमा|चुकाया|दिए|दिले|परत|ఇచ్చారు|జమ/,
];

const CREDIT_PATTERNS = [
  /\budhaar\b/i,
  /\budhar\b/i,
  /\bcredit\b/i,
  /\blikh\s*(?:do|lo|de)?\b/i,
  /\blikho\b/i,
  /\badd\b/i,
  /\bliya\b/i,
  /\bdiya\b/i,
  /\bkhata\b/i,
  /उधार|लिख\s*दो|लिखो|लिया|बाकी\s*लिख|ఉధార్|అప్పు/,
];

const STOP_WORDS = new Set([
  "ne",
  "ko",
  "ka",
  "ki",
  "ke",
  "se",
  "mein",
  "me",
  "par",
  "pe",
  "ka",
  "rupaye",
  "rupee",
  "rupees",
  "rs",
  "inr",
  "paisa",
  "paise",
  "udhaar",
  "udhar",
  "credit",
  "debit",
  "jama",
  "wapas",
  "vapas",
  "paid",
  "repaid",
  "repayment",
  "return",
  "returned",
  "received",
  "add",
  "to",
  "for",
  "from",
  "of",
  "in",
  "on",
  "by",
  "the",
  "a",
  "an",
  "likh",
  "likho",
  "do",
  "de",
  "lo",
  "liya",
  "liye",
  "diya",
  "diye",
  "hai",
  "hain",
  "ho",
  "gaya",
  "gaye",
  "kitna",
  "kitne",
  "kitni",
  "baaki",
  "baki",
  "bakaya",
  "balance",
  "how",
  "much",
  "due",
  "pending",
  "is",
  "are",
  "what",
  "please",
  "ji",
  "bhai",
  "bhaiya",
  "account",
  "khata",
  "name",
  "naam",
  // Hindi / Marathi / Telugu common particles
  "ने",
  "को",
  "का",
  "की",
  "के",
  "से",
  "में",
  "रुपये",
  "रुपए",
  "उधार",
  "वापस",
  "जमा",
  "लिख",
  "दो",
  "लिया",
  "दिया",
  "दिए",
  "कितना",
  "कितने",
  "बाकी",
  "है",
  "किती",
  "दिले",
  "ఎంత",
  "బాకీ",
  "ఇచ్చారు",
  "రూపాయలు",
]);

function titleCase(str: string): string {
  return str
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

function extractCustomerName(
  normalized: string,
  knownCustomerNames: string[] = []
): string | undefined {
  const lower = normalized.toLowerCase();

  // 1. Prefer exact word match against existing shop customers
  for (const known of knownCustomerNames) {
    const trimmed = known.trim();
    if (!trimmed) continue;
    const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(^|\\s|[.,?!])${escaped}($|\\s|[.,?!])`, "i");
    if (regex.test(lower)) {
      return trimmed;
    }
  }

  // 2. Strip numbers, currency symbols, punctuation, and known command stop-words
  let cleaned = normalized
    .replace(/₹/g, " ")
    .replace(/\d+(?:,\d+)*(?:\.\d{1,2})?/g, " ")
    .replace(/[.,?!।|'"()\-:;]/g, " ");

  for (const phrase of Object.keys(SPOKEN_NUMBER_WORDS)) {
    cleaned = cleaned.replace(new RegExp(`\\b${phrase}\\b`, "gi"), " ");
  }

  const tokens = cleaned
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t.toLowerCase()));

  if (tokens.length === 0) return undefined;

  // Take up to 2 tokens for a person's name (e.g. "Ramesh" or "Ramesh Kumar")
  const candidate = tokens.slice(0, 2).join(" ");
  return titleCase(candidate);
}

export function buildConfirmationPrompt(
  intent: TransactionType,
  customerName: string,
  amount: number
): string {
  const formatted = amount.toLocaleString("en-IN");
  if (intent === "credit") {
    return `${customerName} ke naam ₹${formatted} udhaar add karun?`;
  }
  return `${customerName} ka ₹${formatted} repayment (jama) record karun?`;
}

export function parseVoiceCommand(
  rawText: string,
  knownCustomerNames: string[] = []
): ParseResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      status: "unsupported",
      reason: "Kuch sunai nahi diya. Kripya dobara bolein ya type karein.",
    };
  }

  const normalized = normalizeNumerals(trimmed);
  const amount = extractAmount(normalized);
  const customerName = extractCustomerName(normalized, knownCustomerNames);

  const isBalanceQuery = BALANCE_PATTERNS.some((p) => p.test(normalized));
  const isRepayment = REPAYMENT_PATTERNS.some((p) => p.test(normalized));
  const isCredit = CREDIT_PATTERNS.some((p) => p.test(normalized));

  // Balance query takes precedence when no transaction amount is given
  if (isBalanceQuery && amount === undefined) {
    if (!customerName) {
      return {
        status: "incomplete",
        reason:
          "Customer ka naam samajh nahi aaya. Example: 'Kitna udhaar baaki hai Ramesh ka?'",
      };
    }
    return {
      status: "balance_query",
      customerName,
    };
  }

  let intent: TransactionType | undefined;
  if (isRepayment) {
    intent = "repayment";
  } else if (isCredit) {
    intent = "credit";
  }

  if (!intent) {
    return {
      status: "unsupported",
      reason:
        "Yeh command samajh nahi aayi. Udhaar add karne, repayment record karne, ya balance poochne ke liye bolein (e.g., 'Ramesh ko 200 rupaye udhaar likh do').",
    };
  }

  if (!customerName || amount === undefined) {
    const missing = !customerName && amount === undefined
      ? "customer ka naam aur rakam (amount)"
      : !customerName
        ? "customer ka naam"
        : "rakam (amount in ₹)";
    return {
      status: "incomplete",
      intent,
      customerName,
      amount,
      reason: `Kripya ${missing} batayein. Aap neeche edit bhi kar sakte hain.`,
    };
  }

  return {
    status: "transaction",
    intent,
    customerName,
    amount,
    notes: "",
    confirmationPrompt: buildConfirmationPrompt(intent, customerName, amount),
  };
}

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
} from "lucide-react";
import type {
  Customer,
  ParsedTransactionDraft,
  VoiceLanguageCode,
} from "../types";
import { parseVoiceCommand } from "../utils/intentParser";
import {
  getSpeechRecognitionConstructor,
  isSpeechRecognitionSupported,
  speakText,
  VOICE_LANGUAGES,
  type SpeechRecognitionLike,
} from "../utils/speech";
import { ConfirmationCard } from "./ConfirmationCard";

export type AssistantPhase =
  | "idle"
  | "listening"
  | "processing"
  | "confirming"
  | "saving"
  | "success"
  | "balance_result"
  | "error";

interface VoiceAssistantCardProps {
  customers: Customer[];
  onConfirmTransaction: (
    draft: ParsedTransactionDraft,
    clientRequestId: string
  ) => Promise<{ customer: Customer; message: string }>;
  onSelectCustomer: (customerId: number) => void;
}

const SAMPLE_COMMANDS = [
  "Ramesh ne 200 rupaye ka udhaar liya.",
  "Suresh ko 500 ka udhaar likh do.",
  "Add 300 rupees credit to Priya.",
  "Ramesh ne 100 rupaye wapas diye.",
  "Kitna udhaar baaki hai Ramesh ka?",
];

export const VoiceAssistantCard: React.FC<VoiceAssistantCardProps> = ({
  customers,
  onConfirmTransaction,
  onSelectCustomer,
}) => {
  const [language, setLanguage] = useState<VoiceLanguageCode>("hi-IN");
  const [phase, setPhase] = useState<AssistantPhase>("idle");
  const [transcript, setTranscript] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [balanceResult, setBalanceResult] = useState<{
    customer: Customer;
    spokenText: string;
  } | null>(null);
  const [draft, setDraft] = useState<ParsedTransactionDraft | null>(null);
  const [clientRequestId, setClientRequestId] = useState<string>("");
  const [speechSupported] = useState<boolean>(() =>
    isSpeechRecognitionSupported()
  );

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const activeLang =
    VOICE_LANGUAGES.find((l) => l.code === language) ?? VOICE_LANGUAGES[0];

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  const processCommandText = (rawText: string) => {
    setPhase("processing");
    setErrorMessage(null);
    setSuccessMessage(null);
    setBalanceResult(null);

    const knownNames = customers.map((c) => c.name);
    const parsed = parseVoiceCommand(rawText, knownNames);

    if (parsed.status === "unsupported") {
      setPhase("error");
      setErrorMessage(parsed.reason);
      return;
    }

    if (parsed.status === "incomplete") {
      // If we at least know the intent, open editable confirmation card so user can fill the rest
      if (parsed.intent) {
        const today = new Date().toISOString().slice(0, 10);
        const matched = parsed.customerName
          ? customers.find(
              (c) =>
                c.name.toLowerCase() === parsed.customerName!.toLowerCase()
            )
          : undefined;
        setDraft({
          intent: parsed.intent,
          customerName: parsed.customerName ?? "",
          amount: parsed.amount ?? 0,
          transactionDate: today,
          notes: "",
          rawTranscript: rawText,
          confirmationPrompt: parsed.reason,
          matchedCustomer: matched,
        });
        setClientRequestId(crypto.randomUUID());
        setPhase("confirming");
        return;
      }
      setPhase("error");
      setErrorMessage(parsed.reason);
      return;
    }

    if (parsed.status === "balance_query") {
      const matched = customers.find(
        (c) => c.name.toLowerCase() === parsed.customerName.toLowerCase()
      );
      if (!matched) {
        setPhase("error");
        setErrorMessage(
          `Customer '${parsed.customerName}' khata mein nahi mila. Neeche Customer Directory mein naam check karein.`
        );
        return;
      }
      const spoken =
        matched.outstanding_balance > 0
          ? `${matched.name} ka ₹${matched.outstanding_balance.toLocaleString("en-IN")} udhaar baaki hai.`
          : `${matched.name} ka koi udhaar baaki nahi hai. Hisaab clear hai.`;
      setBalanceResult({ customer: matched, spokenText: spoken });
      setPhase("balance_result");
      speakText(spoken, language);
      return;
    }

    // Valid transaction intent -> show editable confirmation card (never save before confirmation!)
    const matched = customers.find(
      (c) => c.name.toLowerCase() === parsed.customerName.toLowerCase()
    );
    const today = new Date().toISOString().slice(0, 10);
    setDraft({
      intent: parsed.intent,
      customerName: matched ? matched.name : parsed.customerName,
      amount: parsed.amount,
      transactionDate: today,
      notes: parsed.notes,
      rawTranscript: rawText,
      confirmationPrompt: parsed.confirmationPrompt,
      matchedCustomer: matched,
    });
    setClientRequestId(crypto.randomUUID());
    setPhase("confirming");
    speakText(parsed.confirmationPrompt, language);
  };

  const startListening = () => {
    const SpeechRec = getSpeechRecognitionConstructor();
    if (!SpeechRec) {
      setPhase("error");
      setErrorMessage(
        "Aapke browser mein Web Speech API uplabdh nahi hai. Neeche text box mein command type karke test karein."
      );
      return;
    }

    try {
      recognitionRef.current?.abort();
      const rec = new SpeechRec();
      rec.lang = language;
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;

      let latestTranscript = "";

      rec.onresult = (event) => {
        let combined = "";
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0].transcript;
        }
        latestTranscript = combined.trim();
        setTranscript(latestTranscript);
      };

      rec.onerror = (event) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setErrorMessage(
            "Microphone permission denied hai. Browser settings mein mic allow karein ya neeche manual text input use karein."
          );
        } else if (event.error === "no-speech") {
          setErrorMessage(
            "Koi awaaz sunai nahi di. Mic dabakar saaf bolein ya neeche type karein."
          );
        } else {
          setErrorMessage(
            `Voice recognition error (${event.error}). Aap neeche text box mein type karke bhi command chala sakte hain.`
          );
        }
        setPhase("error");
      };

      rec.onend = () => {
        setPhase((current) => {
          if (current === "listening") {
            if (latestTranscript) {
              setTimeout(() => processCommandText(latestTranscript), 0);
              return "processing";
            }
            return "idle";
          }
          return current;
        });
      };

      recognitionRef.current = rec;
      setErrorMessage(null);
      setSuccessMessage(null);
      setBalanceResult(null);
      setDraft(null);
      setTranscript("");
      setPhase("listening");
      rec.start();
    } catch {
      setPhase("error");
      setErrorMessage(
        "Microphone start nahi ho paya. Kripya manual text input ka upyog karein."
      );
    }
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transcript.trim()) return;
    processCommandText(transcript);
  };

  const handleConfirmSave = async (editedDraft: ParsedTransactionDraft) => {
    if (phase === "saving") return;
    setPhase("saving");
    setErrorMessage(null);

    try {
      const result = await onConfirmTransaction(editedDraft, clientRequestId);
      const formattedAmount = editedDraft.amount.toLocaleString("en-IN");
      const spokenSuccess =
        editedDraft.intent === "credit"
          ? `₹${formattedAmount} ${result.customer.name} ke udhaar mein add ho gaye.`
          : `₹${formattedAmount} ${result.customer.name} ke udhaar se kam ho gaye.`;

      setDraft(null);
      setSuccessMessage(spokenSuccess);
      setPhase("success");
      speakText(spokenSuccess, language);
    } catch (err) {
      setPhase("confirming");
      setErrorMessage(
        err instanceof Error ? err.message : "Transaction save nahi ho paya."
      );
    }
  };

  const handleCancelConfirmation = () => {
    setDraft(null);
    setErrorMessage(null);
    setPhase("idle");
  };

  const statusBadge = (() => {
    switch (phase) {
      case "listening":
        return {
          text: "Listening...",
          cls: "bg-forest-100 text-forest-800 border-forest-600/20",
        };
      case "processing":
        return {
          text: "Understanding...",
          cls: "bg-amber-100 text-amber-800 border-amber-300",
        };
      case "confirming":
      case "saving":
        return {
          text: "Awaiting Confirmation",
          cls: "bg-amber-100 text-amber-900 border-amber-300",
        };
      case "success":
        return {
          text: "Saved to Ledger",
          cls: "bg-forest-100 text-forest-800 border-forest-600/20",
        };
      case "balance_result":
        return {
          text: "Balance Checked",
          cls: "bg-forest-100 text-forest-800 border-forest-600/20",
        };
      case "error":
        return {
          text: "Needs Attention",
          cls: "bg-red-100 text-red-800 border-red-200",
        };
      default:
        return {
          text: "Ready to Listen",
          cls: "bg-ivory-200 text-charcoal-700 border-ivory-300",
        };
    }
  })();

  return (
    <section
      aria-label="Voice Assistant"
      className="rounded-3xl bg-white border border-ivory-300 shadow-card p-5 sm:p-7"
    >
      {/* Top Row: Title + Status + Language Selector */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-forest-700 bg-forest-50 border border-forest-100 px-2.5 py-1 rounded-full">
              <Sparkles className="w-3.5 h-3.5" />
              Bol Kar Likhein
            </span>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border ${statusBadge.cls}`}
            >
              {phase === "listening" && (
                <span className="w-2 h-2 rounded-full bg-forest-700 animate-pulse" />
              )}
              {statusBadge.text}
            </span>
          </div>
          <h2 className="mt-2 text-xl sm:text-2xl font-bold text-charcoal-900 tracking-tight">
            Voice Udhaar Assistant
          </h2>
          <p className="text-sm text-charcoal-500 mt-0.5">
            Tap the mic and speak naturally in Hindi, Hinglish, or English.
          </p>
        </div>

        {/* Language Pills */}
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="Voice language selection"
        >
          {VOICE_LANGUAGES.map((lang) => {
            const active = lang.code === language;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => setLanguage(lang.code)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                  active
                    ? "bg-forest-700 text-white border-forest-700 shadow-sm"
                    : "bg-ivory-100 text-charcoal-700 border-ivory-300 hover:bg-ivory-200"
                }`}
              >
                {lang.nativeLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Center Mic + Waveform */}
      <div className="mt-6 flex flex-col items-center justify-center rounded-2xl bg-ivory-50 border border-ivory-200 py-7 px-4">
        <div className="relative flex items-center justify-center">
          {phase === "listening" && (
            <span
              aria-hidden="true"
              className="absolute w-24 h-24 rounded-full bg-forest-600/25 animate-mic-ripple"
            />
          )}
          <button
            type="button"
            onClick={phase === "listening" ? stopListening : startListening}
            aria-label={
              phase === "listening" ? "Stop listening" : "Start voice command"
            }
            className={`relative z-10 w-20 h-20 rounded-full flex items-center justify-center transition-all shadow-lg focus:outline-none focus:ring-4 focus:ring-forest-600/30 ${
              phase === "listening"
                ? "bg-red-600 hover:bg-red-700 text-white scale-105"
                : speechSupported
                  ? "bg-forest-700 hover:bg-forest-800 text-white hover:scale-105"
                  : "bg-charcoal-700 text-white hover:bg-charcoal-900"
            }`}
          >
            {phase === "listening" ? (
              <MicOff className="w-8 h-8" />
            ) : phase === "processing" ? (
              <Loader2 className="w-8 h-8 animate-spin" />
            ) : (
              <Mic className="w-8 h-8" />
            )}
          </button>
        </div>

        {/* Animated Waveform when listening */}
        {phase === "listening" ? (
          <div
            className="mt-5 flex items-center justify-center gap-1.5 h-8"
            aria-label="Listening waveform"
          >
            {[0, 0.15, 0.3, 0.1, 0.25, 0.05, 0.2, 0.35, 0.12].map(
              (delay, idx) => (
                <span
                  key={idx}
                  style={{ animationDelay: `${delay}s` }}
                  className="w-1.5 h-7 rounded-full bg-forest-700 animate-wave-bar"
                />
              )
            )}
          </div>
        ) : (
          <div className="mt-3.5 text-center space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-forest-700">
              {speechSupported ? "Tap Mic to Speak" : "Type Command Below"}
            </p>
            <p className="text-xs sm:text-sm text-charcoal-500">
              {speechSupported ? (
                <>
                  Try saying:{" "}
                  <span className="font-medium text-charcoal-700">
                    &ldquo;{activeLang.hint}&rdquo;
                  </span>
                </>
              ) : (
                "Browser speech recognition unavailable — type your command below to test."
              )}
            </p>
          </div>
        )}

        {/* Editable Transcript / Manual Fallback Input */}
        <form
          onSubmit={handleManualSubmit}
          className="mt-5 w-full max-w-2xl flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Bol kar ya yahan type karke try karein: e.g. Ramesh ko 200 rupaye udhaar likh do"
            aria-label="Voice transcript or manual command input"
            className="flex-1 rounded-xl border border-ivory-300 bg-white px-4 py-3 text-sm text-charcoal-900 placeholder:text-charcoal-500/70 focus:outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/15"
          />
          <button
            type="submit"
            disabled={!transcript.trim() || phase === "saving"}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest-700 hover:bg-forest-800 disabled:opacity-45 disabled:cursor-not-allowed text-white font-semibold text-sm px-5 py-3 transition-colors"
          >
            <Send className="w-4 h-4" />
            Understand
          </button>
        </form>

        {/* Quick-try Sample Chips */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 max-w-2xl">
          <span className="text-[11px] font-semibold text-charcoal-500 mr-1">
            1-Tap Demo:
          </span>
          {SAMPLE_COMMANDS.map((cmd, idx) => (
            <button
              key={cmd}
              type="button"
              onClick={() => {
                setTranscript(cmd);
                processCommandText(cmd);
              }}
              className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                idx === 0
                  ? "bg-forest-50 border-forest-600/30 text-forest-800 font-semibold hover:bg-forest-100"
                  : "bg-white border-ivory-300 text-charcoal-700 hover:border-forest-600 hover:text-forest-800"
              }`}
            >
              {cmd}
            </button>
          ))}
        </div>
      </div>

      {/* Feedback Area: Error, Success, Balance Query, or Confirmation Card */}
      {errorMessage && (
        <div
          role="alert"
          className="mt-4 rounded-2xl bg-red-50 border border-red-200 p-4 flex items-start gap-3 text-red-900"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="text-sm leading-relaxed">{errorMessage}</div>
        </div>
      )}

      {phase === "success" && successMessage && (
        <div
          role="status"
          className="mt-4 rounded-2xl bg-forest-50 border border-forest-100 p-4 flex items-center justify-between gap-3 text-forest-900"
        >
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-forest-700 shrink-0" />
            <p className="text-sm font-semibold">{successMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => speakText(successMessage, language)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-forest-800 hover:underline shrink-0"
          >
            <Volume2 className="w-4 h-4" />
            Replay
          </button>
        </div>
      )}

      {phase === "balance_result" && balanceResult && (
        <div
          role="status"
          className="mt-4 rounded-2xl bg-forest-50 border border-forest-100 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-forest-700">
              Balance Inquiry
            </p>
            <p className="text-base font-bold text-charcoal-900 mt-0.5">
              {balanceResult.spokenText}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => speakText(balanceResult.spokenText, language)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-forest-100 text-xs font-semibold text-forest-800 hover:bg-forest-100/50"
            >
              <Volume2 className="w-4 h-4" />
              Speak
            </button>
            <button
              type="button"
              onClick={() => onSelectCustomer(balanceResult.customer.id)}
              className="px-3.5 py-2 rounded-xl bg-forest-700 text-white text-xs font-semibold hover:bg-forest-800"
            >
              Open Ledger
            </button>
          </div>
        </div>
      )}

      {(phase === "confirming" || phase === "saving") && draft && (
        <ConfirmationCard
          draft={draft}
          customers={customers}
          isSaving={phase === "saving"}
          onConfirm={handleConfirmSave}
          onCancel={handleCancelConfirmation}
        />
      )}
    </section>
  );
};

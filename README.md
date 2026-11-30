# DukaanSaathi

**Voice-First Digital Udhaar Assistant for Indian Small Businesses**

---

## Overview

**DukaanSaathi** is a mobile-first, voice-powered digital bookkeeping (*udhaar/khata*) assistant built for Indian kirana shopkeepers, street vendors, micro-retailers, and home-based businesses. It enables shopkeepers to record customer credit (*udhaar*), repayments (*jama*), and balance inquiries through natural voice or text commands—with an editable confirmation step before any data is saved.

It runs **100% locally** with **no paid APIs, no API keys, no `.env` file, and no mandatory login**.

---

## Problem Statement

- Millions of small shopkeepers in India track daily customer credit (*udhaar*) in paper notebooks or from memory.
- Manual bookkeeping is time-consuming during busy shop hours, prone to calculation mistakes, and hard to search when a customer asks for their total balance.
- Traditional accounting or spreadsheet tools require multi-field form entry and English/technical familiarity, creating friction for shopkeepers.

---

## Solution

DukaanSaathi replaces manual form-filling with a simple, safe voice-first workflow:

1. **Speak** in Hindi, Hinglish, or English (with language options for `hi-IN`, `en-IN`, `te-IN`, and `mr-IN`).
2. **Transcribe & Understand** using Browser Web Speech API + deterministic rule-based intent extraction.
3. **Preview & Confirm** on an editable confirmation card (customer name, amount in `₹`, type, date, notes)—never saving uncertain or unconfirmed entries.
4. **Save & Update Ledger** in persistent SQLite, recalculating customer balances live from transactions.
5. **Speak Response** back to the shopkeeper via Browser `SpeechSynthesis`.

---

## Implemented Features

- **Voice Udhaar Assistant** (`VoiceAssistantCard.tsx`):
  - Animated microphone button with listening waveform and status states (`Ready`, `Listening`, `Understanding`, `Awaiting Confirmation`, `Saved`, `Balance Checked`, `Needs Attention`).
  - Language selector pills: Hindi/Hinglish (`hi-IN`), English (`en-IN`), Telugu (`te-IN`), Marathi (`mr-IN`).
  - Manual text input + editable transcription fallback if microphone/Web Speech API is unavailable or permission is denied.
  - One-tap quick-test sample command chips.
- **Rule-Based Intent Parser** (`intentParser.ts`):
  - Supports credit entries (`"Ramesh ne 200 rupaye ka udhaar liya."`, `"Suresh ko 500 ka udhaar likh do."`, `"Add 300 rupees credit to Priya."`), repayments (`"Ramesh ne 100 rupaye wapas diye."`), and balance queries (`"Kitna udhaar baaki hai Ramesh ka?"`), plus Devanagari/Telugu numeral normalization.
  - Explicitly rejects unsupported or incomplete commands instead of guessing.
- **Safe Confirmation Card** (`ConfirmationCard.tsx`):
  - Editable customer name, amount (`₹`), transaction type (`Udhaar Given` / `Repayment`), date, and optional notes.
  - Duplicate-submission protection via `client_request_id` and a 10-second identical-entry backend guard.
- **Dashboard & Customer Ledger**:
  - Live KPIs: Total Outstanding Udhaar, Customers with Udhaar, and Today's Recorded Entries.
  - Searchable Customer Khata Directory with `+ Add Customer` form and clearly labeled **Demo** accounts (`Ramesh`, `Priya`, `Suresh`, `Lakshmi`).
  - Per-customer ledger modal showing credit/repayment history, voice/manual source tags, and quick manual entry.
- **Persistent SQLite Backend (FastAPI)**:
  - Balances computed dynamically from `transactions` (never hardcoded).
  - Negative-balance guard prevents repayments exceeding a customer's outstanding balance.

---

## Core Voice Workflow

```text
Speak -> Transcribe (Web Speech API) -> Understand (Rule-Based Parser)
  -> Preview (Editable Confirmation Card) -> Confirm -> Save (FastAPI + SQLite)
  -> Update Ledger & Dashboard -> Speak Response (SpeechSynthesis)
```

---

## Technology Stack

- **Frontend:** React 18, TypeScript, Vite 5, Tailwind CSS 3, Lucide Icons
- **Speech & Audio:** Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) & `SpeechSynthesis` API
- **Backend:** Python 3.12, FastAPI, Uvicorn, Pydantic
- **Database:** SQLite (`dukaansaathi.db`)
- **Testing:** Vitest (frontend parser unit tests), Pytest + HTTPX (backend API tests)
- **Containerization:** Docker & Docker Compose (`nginx` serving frontend + proxying `/api/` to FastAPI)

---

## Architecture

```text
Dukaansaathi/
├── backend/
│   ├── main.py              # FastAPI REST endpoints & validation
│   ├── database.py          # SQLite schema, connection & demo seed data
│   ├── models.py            # Pydantic request/response schemas
│   ├── requirements.txt
│   ├── Dockerfile
│   └── tests/test_api.py    # API & balance-guard tests
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── api/client.ts    # REST client
│   │   ├── utils/
│   │   │   ├── intentParser.ts
│   │   │   ├── intentParser.test.ts
│   │   │   └── speech.ts
│   │   └── components/      # VoiceAssistantCard, ConfirmationCard, DashboardStats, etc.
│   ├── nginx.conf           # Production static + /api/ reverse proxy
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
├── .env.example
├── DukaanSaathi_Pitch_Deck.pdf
├── DEMO_SCRIPT.md
└── SUBMISSION_CHECKLIST.md
```

---

## Installation Instructions (Local)

No `.env` file or API keys are required.

### 1. Start the Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000
```

### 2. Start the Frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev -- --port 5173
```

---

## Docker Instructions

Run the entire stack (FastAPI + SQLite persistent volume + React/Nginx frontend) without any `.env` file:

```powershell
docker compose up --build
```

SQLite data is persisted in the named Docker volume `dukaansaathi_data` (`/data/dukaansaathi.db`).

---

## Port and Access URL

- **Application URL:** `http://localhost:5173` (both local Vite dev and Docker Compose)
- **Backend API & Swagger Docs:** `http://127.0.0.1:8000/docs` (or `http://localhost:8000/docs` in Docker)

> **Tip:** Use Google Chrome or Microsoft Edge for full Web Speech API microphone support.

---

## Environment Variables

The app runs out-of-the-box with **zero environment variables**. Optional overrides (documented in `.env.example`):

- `DUKAANSAATHI_DB_PATH` — Custom path for the SQLite database file (defaults to `backend/dukaansaathi.db`, or `/data/dukaansaathi.db` in Docker).
- `VITE_API_URL` — Custom backend base URL if not using the built-in Vite/Nginx `/api` proxy.

---

## Limitations

- Rule-based intent parser supports common Hindi, Hinglish, and English udhaar/repayment/balance patterns; complex multi-item sentences or arbitrary conversational queries are intentionally rejected rather than guessed.
- Browser Web Speech API requires Chrome or Edge (and microphone permission); Firefox/Safari users or environments without a mic must use the built-in manual text input fallback.
- Single-shop prototype without user authentication or cloud sync.

---

## Future Improvements

- Expand regional vocabulary and item-level note extraction for Telugu, Marathi, Tamil, and Gujarati.
- Optional WhatsApp/SMS payment reminder links for customers with pending balances.
- Offline-first PWA support with background sync when connectivity returns.
- Multi-shop/staff profiles and exportable monthly khata summaries (CSV/PDF).

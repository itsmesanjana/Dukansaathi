# DukaanSaathi — Final Hackathon Submission Checklist

## 1. GitHub Public Repository
- [ ] Repository is **Public** on GitHub.
- [ ] All code (`backend/`, `frontend/`, `docker-compose.yml`, `.env.example`, `README.md`, `DukaanSaathi_Pitch_Deck.pdf`, `DEMO_SCRIPT.md`, `SUBMISSION_CHECKLIST.md`) is pushed.
- [ ] `.env`, `*.db` runtime databases, `node_modules/`, and `.venv/` are excluded via `.gitignore`.
- [ ] **GitHub URL:** `________________________________________`

## 2. Docker & Local Startup
- [x] `docker-compose.yml` exists in project root with persistent SQLite volume (`dukaansaathi_data`).
- [x] `.env.example` exists in project root.
- [x] Application starts and works **without** a `.env` file or any API keys.
- [ ] Tested `docker compose up --build` (if Docker Desktop is running on your machine).

## 3. Core Application Testing
- [x] Main screen loads at `http://localhost:5173` without errors.
- [x] Voice / text command `"Ramesh ne 200 rupaye ka udhaar liya."` opens the confirmation card.
- [x] Confirming saves to SQLite, updates Ramesh's balance & dashboard KPIs, and speaks confirmation.
- [x] Repayment command (`"Ramesh ne 100 rupaye wapas diye."`) reduces balance and blocks negative balances.
- [x] Balance query (`"Kitna udhaar baaki hai Ramesh ka?"`) reports the current balance.
- [x] Duplicate submission is prevented.

## 4. Documentation & Pitch Deliverables
- [x] `README.md` updated with setup, Docker, architecture, ports, limitations, and future work.
- [x] `DukaanSaathi_Pitch_Deck.pdf` created in project root (5 slides, text-readable).
- [x] `DEMO_SCRIPT.md` created for a ~2-minute screen recording.

## 5. Demo Video (Manual Step)
- [ ] Recorded screen demo (~2 minutes, under 3 minutes) following `DEMO_SCRIPT.md`.
- [ ] Uploaded to YouTube (Unlisted or Public).
- [ ] **YouTube URL:** `________________________________________`

## 6. Final Submission Confirmation
- [ ] Submitted GitHub URL, YouTube URL, and `DukaanSaathi_Pitch_Deck.pdf` on the hackathon portal before the deadline.

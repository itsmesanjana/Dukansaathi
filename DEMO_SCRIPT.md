# DukaanSaathi — 2-Minute Demo Video Script

**Target Duration:** ~2 minutes (under 3 minutes)  
**App URL:** `http://localhost:5173` (open in Chrome or Edge)  
**Pre-check:** Ensure both backend (`8000`) and frontend (`5173`) are running, and microphone permission is allowed in Chrome/Edge (or use the one-tap quick-test chips / manual input).

---

### 1. Introduction (0:00 – 0:15)
**On Screen:** DukaanSaathi homepage (`http://localhost:5173`) showing the warm ivory & forest-green dashboard and the Voice Udhaar Assistant card.  
**Speak:**  
> "Hi, I'm presenting **DukaanSaathi** — a voice-first digital *udhaar* and bookkeeping assistant built for Indian kirana shopkeepers and small businesses. It lets a shopkeeper manage customer credit naturally by speaking, without typing forms or needing any paid AI APIs."

---

### 2. The Problem (0:15 – 0:35)
**On Screen:** Scroll briefly over the KPI cards (`Total Outstanding Udhaar: ₹1,950`) and the Customer Khata Directory (`Ramesh`, `Priya`, `Suresh`, `Lakshmi`).  
**Speak:**  
> "Most small shopkeepers still track daily *udhaar* in paper notebooks or from memory. During busy hours, writing entries by hand or navigating complex accounting apps slows them down, and finding out how much a customer owes takes time."

---

### 3. Homepage & Pre-loaded Demo Khata (0:35 – 0:50)
**On Screen:** Point to the **Voice Udhaar Assistant** card, language pills (`हिन्दी`, `English`, `తెలుగు`, `मराठी`), and the **Customer Khata Directory** with clearly labeled `Demo` badges.  
**Speak:**  
> "Here is the DukaanSaathi workspace. At the top is our primary Voice Assistant supporting Hindi, Hinglish, English, Telugu, and Marathi, and below is the live dashboard and customer directory pre-loaded with demo accounts like Ramesh, Priya, Suresh, and Lakshmi."

---

### 4. Voice Transaction Demonstration (0:50 – 1:15)
**On Screen:** Click the **Microphone button** (or click the quick-test chip `"Ramesh ne 200 rupaye ka udhaar liya."`). Show the listening waveform / transcription.  
**Speak:**  
> "Let's record a real transaction. Suppose Ramesh buys groceries on credit. I'll tap the mic and say: *'Ramesh ne 200 rupaye ka udhaar liya.'*  
> Notice DukaanSaathi transcribes it, extracts the customer **Ramesh**, amount **₹200**, and intent **Udhaar Given** — and asks me to confirm before saving."

---

### 5. Editable Confirmation Step (1:15 – 1:30)
**On Screen:** Show the **Confirm Before Saving** card with `"Ramesh ke naam ₹200 udhaar add karun?"`, editable fields, and click **Confirm & Save**.  
**Speak:**  
> "Nothing is ever saved without confirmation. I can edit the amount, date, or add a note like *'Sugar & Dal'*, and then click **Confirm & Save**. DukaanSaathi saves it to SQLite, speaks the confirmation back, and prevents duplicate submissions."

---

### 6. Saved Transaction, Balance Update & Customer Ledger (1:30 – 1:55)
**On Screen:** Show the updated **Total Outstanding Udhaar** (`₹2,150`) and **Ramesh's** balance (`₹700`). Click **Ramesh** to open his **Customer Ledger Modal**, showing the new `Voice` entry.  
**Speak:**  
> "Immediately, the dashboard total updates from ₹1,950 to ₹2,150, and clicking Ramesh opens his full ledger showing every credit and repayment entry calculated live from the database. Even if speech recognition isn't available, the manual text fallback works seamlessly."

---

### 7. Impact & Future Vision (1:55 – 2:15)
**On Screen:** Return to the main dashboard view.  
**Speak:**  
> "DukaanSaathi runs 100% locally with FastAPI, SQLite, React, and the Browser Web Speech API — zero API keys required. Next, we plan to pilot this with 5–10 local kirana shopkeepers, expand regional language accuracy, and add WhatsApp payment reminders. Thank you!"

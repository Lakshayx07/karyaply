# Karyaply — Hybrid Job Application Platform

**Karyaply** combines a **full-stack Apple-style Web App Workspace** (for managing your resume, ATS analysis, AI answers, and Kanban job tracker) with a **lightweight Chrome Extension (Manifest V3)** solely for 1-click cross-site autofill across Workday, Greenhouse, Lever, Internshala, LinkedIn, and Google Forms.

> **Why Hybrid?** Browsers block regular websites from reading/filling forms on other domains (**Same-Origin Policy**). Keeping the main platform on the web and delegating autofill to a companion extension mirrors how **Simplify**, **Teal**, and **Jobright** work — and makes a standout placement interview talking point.

---

## Project Structure

```text
Extension/
├── web/         # Main Web App + Apple-style Landing/Download Site (React + TS + Vite + Tailwind)
│   ├── /        # Animated product showcase & Mac / Windows / Linux extension downloads
│   └── /#app    # Full Workspace: Overview, Resume Studio, ATS Analyzer, AI Answers, Kanban Tracker, Extension & Sync
├── extension/   # Companion Chrome Extension (Manifest V3) — 1-click cross-site autofill & Undo
├── server/      # REST API — Node.js + Express + TypeScript + SQLite (sql.js) + JWT Auth
└── demo/        # Local mock job portal (mock-job-form.html) to test extension autofill
```

---

## Quick Start

### 1. Web App & Landing Site (`web/`)
```bash
cd web
npm install
npm run dev
# Opens at http://localhost:5173 (Landing) and http://localhost:5173/#app (Workspace)
```

### 2. Optional Cloud Sync Backend (`server/`)
```bash
cd server
cp .env.example .env
npm install
npm run dev
# API runs at http://localhost:4000
```

### 3. Companion Chrome Extension (`extension/`)
```bash
cd extension
npm install
npm run build
```
1. Open `chrome://extensions` → enable **Developer mode** → click **Load unpacked** → select `extension/dist`
   *(or download `Karyaply-Extension-v1.0.zip` directly from the website)*
2. Sign in with the same account in both **Web App → Extension & Sync** and **Extension → Sync** to share your profile and applications automatically.
3. Open `demo/mock-job-form.html` in Chrome to test scanning, previewing, autofilling, and Undo!

---

## Key Features & Interview Talking Points
- **Hybrid Web + Extension Architecture:** Solves browser Same-Origin Policy cleanly with shared REST/SQLite sync.
- **Client-Side PDF Resume Parsing:** Extracts contact info, links, education, CGPA, and skills locally with `pdfjs-dist`.
- **ATS Matching Engine:** Combines curated skill taxonomy (~100+ skills with alias normalization) and TF-IDF cosine similarity.
- **Live Matched Jobs:** The web app reads public Greenhouse and Lever boards for selected employers and ranks internship and early-career postings locally, with India-based and India-remote openings shown by default. International openings are available separately in the dashboard. Within each group, resume skills determine the order and posting recency breaks ties. The feed rechecks boards every five minutes while visible. Apply links open the posting URL returned by the employer board. No API key or sync backend is required for the feed.
- **Kanban + Table Job Tracker:** Full CRUD, search, status pipeline (`Saved → Applied → OA → Interview → Offer → Rejected`), and CSV export.
- **BYOK AI Answer Studio:** Supports Gemini, OpenAI, or deterministic offline template fallback.
- **React/Vue-Safe DOM Autofill + Undo:** Uses native value setters + `input`/`change`/`blur` events, fuzzy `<select>` matching, and review-before-submit safety.

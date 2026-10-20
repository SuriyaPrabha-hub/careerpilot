# CareerPilot AI 🚀
### Enterprise AI Career Intelligence & API Cost Governance Platform

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Render-46E3B7?style=for-the-badge&logo=render&logoColor=white)](https://careerpilot-fs7d.onrender.com)
[![GitHub](https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/SuriyaPrabha-hub/careerpilot)
[![Supabase](https://img.shields.io/badge/Database-Supabase%20Cloud-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com)
[![Node.js](https://img.shields.io/badge/Backend-Express.js-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org)
[![React](https://img.shields.io/badge/Frontend-React%2019%20%2B%20Vite-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)

**CareerPilot AI** is an intelligent, full-stack career acceleration platform combining deep ATS resume diagnostics, multi-job fit ranking, customized 8-week learning roadmaps, AI mock interview preparation, an interactive career assistant chatbot, and an enterprise-grade **API Token & Cost Control Engine with a strict $5.00 Budget Guardrail** paired with **Supabase Cloud Database** persistence and **multi-sheet Excel reporting**.

---

## 🌐 Live Deployment

| Service | Details |
|---|---|
| **Live Web App** | **[https://careerpilot-fs7d.onrender.com](https://careerpilot-fs7d.onrender.com)** |
| **Hosting Platform** | Render (Web Service) |
| **Database** | Supabase Cloud (PostgreSQL) |
| **Active LLM** | Claude Sonnet 4.5 / Claude Haiku / Claude Opus + Sandbox Mode |

---

## 🌟 Key Features & Modules

### 1. Resume Intelligence & ATS Scoring (`/api/resume/analyze`)
- **PDF & Text Extraction**: Client-side PDF text extraction via PDF.js with drag-and-drop or file upload.
- **ATS Compatibility Score (0 - 100)**: Calculates ATS match score, detects candidate seniority and technical domain.
- **Categorized Competencies**: Extracts and groups skills into Frontend, Backend, Cloud/DevOps, Databases, and Core Architecture.
- **Actionable Diagnostic Report**: Delivers prioritized strengths and high-impact areas for improvement (e.g. Google X-Y-Z formula).
- **1-Click Sample Resumes**: Instant testing with pre-loaded Senior Full Stack Engineer, AI/ML Specialist, and Cloud DevOps resumes.

### 2. Multi-Job Matcher & Fit Ranking (`/api/jobs/match`)
- Compares the candidate's resume against multiple target engineering roles in real-time.
- **Match Percentage & Fit Badges**: Instant calculation of match readiness (Strong Fit, Moderate Fit, Low Fit).
- **Keyword Differential**: Highlights matched skills in green and missing ATS filter keywords in red.
- **AI Tailoring Strategy**: Concrete advice on how to tweak resume bullets to land interviews for each specific job.

### 3. Skill Gap Analyzer & 8-Week Roadmap (`/api/skills/gap`, `/api/roadmap/generate`)
- **Gap Diagnosis**: Categorizes missing skills into "Critical Blockers" (immediate must-haves for L5/Senior) and "Growth Opportunities".
- **Structured 8-Week Sprint Plan**:
  - *Sprint 1 (Weeks 1-2)*: Core Engineering Mastery & Database Optimization.
  - *Sprint 2 (Weeks 3-4)*: Cloud Infrastructure, Docker & Automated CI/CD.
  - *Sprint 3 (Weeks 5-6)*: AI Integration, LLM Token Governance & RAG.
  - *Sprint 4 (Weeks 7-8)*: System Design Rehearsal & Portfolio Capstones.
- Each sprint provides milestone objectives, curated study resources, and hands-on portfolio projects.

### 4. AI Interview Preparation & Practice Evaluator (`/api/interview/prep`, `/api/interview/evaluate`)
- Tailored questions across **Technical Coding Architecture**, **System Design & Scalability**, and **Behavioral & Leadership (STAR method)**.
- Expandable **Model Answers & Key Pointers**.
- **Interactive Practice Mode**: Candidate types their answer, clicks *"Evaluate & Grade My Answer"*, and the AI grades it out of 10, highlights strengths, pinpoints missing considerations, and drafts an enhanced model answer.

### 5. AI Career Assistant (Chatbot) (`/api/chat`)
- Conversational career coach aware of the uploaded resume content.
- Pre-loaded suggestion chips for quick prompts (*"Pass ATS Filters"*, *"30-sec Elevator Pitch"*, *"Explain $5 Budget Formula"*, *"Docker & AWS Project Ideas"*).
- Displays live per-message token consumption and estimated cost.

### 6. Excel & CSV Telemetry Export (`/api/usage/export/excel`, `/api/usage/export/csv`)
- **Multi-Sheet Excel Workbook (.xlsx)**:
  - **Sheet 1: Executive Summary**: Budget status, total token telemetry, average cost, model metadata.
  - **Sheet 2: Token Audit Log**: Granular chronological audit log of every request (Transaction ID, feature, tokens in/out, latency, cost in USD, status).
  - **Sheet 3: Feature Aggregates**: Summarized breakdown grouped by feature/workload with percentage contribution.
- **CSV Export**: Clean tabular CSV for easy import into Google Sheets, Pandas, or BI dashboards.

### 7. Supabase Cloud Database Sync
- Automatic persistence of token logs, resume scans, job matching, and interview histories into Supabase Cloud PostgreSQL.
- Hybrid architecture with local caching fallback so the app continues operating without interruption during network disconnects.

### 8. Telemetry Deduplication & Cost Recalculation Engine (`/api/usage/deduplicate`)
- Dynamic fingerprinting by `(timestamp + feature + input_tokens + output_tokens + cost)` prevents phantom double-billing from network retries.
- 1-click **"Recalculate & Clean Duplicates"** button directly on the dashboard to purge duplicate records from Supabase Cloud.

---

## 🛡️ Technical Core: $5 Budget Protection & Calculation Engine

### How the $5 Limit is Calculated
Every API call through CareerPilot AI tracks tokens and computes costs down to the single token:

$$\text{Request Cost} = (\text{Input Tokens} \times \text{Rate}_{\text{in}}) + (\text{Output Tokens} \times \text{Rate}_{\text{out}})$$

$$\text{Total Spent} = \sum \text{Request Costs}$$

$$\text{Remaining Budget} = \max(0, \$5.0000 - \text{Total Spent})$$

#### Supported Pricing Tiers
| AI Provider / Model | Input Rate (per 1M tokens) | Output Rate (per 1M tokens) | Tier |
| :--- | :--- | :--- | :--- |
| **Claude Sonnet 4.5** (Default) | **$3.00** ($0.00000300/token) | **$15.00** ($0.00001500/token) | Flagship & Recommended |
| **Claude 3 Haiku** | **$0.25** ($0.00000025/token) | **$1.25** ($0.00000125/token) | Ultra Economy (12x Cheaper) |
| **Claude Haiku 4.5** | **$0.80** ($0.00000080/token) | **$4.00** ($0.00000400/token) | Ultra Low-Cost & Fast |
| **Claude Opus 4.5** | **$15.00** ($0.00001500/token) | **$75.00** ($0.00007500/token) | Deep Reasoning |

### Guardrail Thresholds & Hard Blocking
1. **Normal State (< $3.50 / 70%)**: All requests proceed smoothly; telemetry is logged.
2. **Warning State ($3.50 - $4.49 / 70% - 90%)**: Amber warning banner displayed in UI.
3. **Critical State ($4.50 - $4.99 / 90% - 99%)**: High-priority alert banner.
4. **Hard Stop Block (>= $5.0000 / 100%)**:
   - The backend `checkBudgetGuardrail()` intercepts all outgoing Claude API requests and immediately throws an HTTP `403 Forbidden` error with `isBudgetBlocked: true`.
   - Prevents unexpected charges on your Anthropic account.
   - The UI displays an alert banner allowing 1-click reset or sandbox simulation.

---

## 🛠️ Tech Stack

- **Frontend**: React 19, Vite, Lucide React, Glassmorphism UI
- **Backend**: Node.js, Express 5, Multer, XLSX (SheetJS)
- **Database**: Supabase Cloud PostgreSQL
- **AI Integration**: Anthropic Claude API (Sonnet 4.5 / Haiku / Opus) + Sandbox Simulation Engine
- **Deployment**: Render (Unified Web Service serving React build and Express API)

---

## 🚀 Running Locally

### 1. Clone the Repository
```bash
git clone https://github.com/SuriyaPrabha-hub/careerpilot.git
cd careerpilot
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Configuration
Create a `.env` file in the root directory:
```env
PORT=3000
ANTHROPIC_API_KEY=your_anthropic_api_key_here
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_supabase_anon_key_here
BUDGET_LIMIT=5.00
DEFAULT_CLAUDE_MODEL=claude-sonnet-4-5
```

### 4. Build and Run

#### Production Mode (Backend + Built React Frontend):
```bash
npm run build
npm start
```
Open **`http://localhost:3000`** in your browser.

#### Development Mode (Hot-Reload):
- Terminal 1 (Backend API):
  ```bash
  npm run server
  ```
- Terminal 2 (Vite Frontend):
  ```bash
  npm run dev
  ```
Open **`http://localhost:5173`** in your browser.

---

## 🚢 Deployment on Render

1. Create an account on [Render.com](https://render.com) and link your GitHub account.
2. Click **New +** → **Web Service** → select repository **`SuriyaPrabha-hub/careerpilot`**.
3. Configure the service:
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Plan**: Free ($0/month)
4. Under **Environment Variables**, add:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `ANTHROPIC_API_KEY`
   - `BUDGET_LIMIT=5.00`
5. Click **Deploy Web Service**.

---

## 📄 License
This project is licensed under the ISC License.

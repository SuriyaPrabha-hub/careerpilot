# CareerPilot AI 🚀
### AI Career Assistant + Resume Intelligence + API Cost Control

**CareerPilot AI** is an intelligent full-stack career acceleration platform featuring deep ATS resume diagnostics, multi-job fit ranking, customized 8-week learning roadmaps, AI mock interview preparation with real-time answer evaluation, an interactive career assistant chatbot, and an enterprise-grade **API Token & Cost Control Engine with a strict $5.00 Budget Guardrail**.

---

## 🌟 Key Modules Built

### 1. Resume Intelligence & ATS Scoring (`/api/resume/analyze`)
- **PDF & Text Extraction**: High-speed, client-side PDF text extraction via PDF.js with drag-and-drop or file browsing.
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

---

## 🛡️ Technical Core: $5 Budget Protection & Calculation Engine

### How the $5 Limit is Calculated
Every API call through CareerPilot AI tracks tokens and computes costs down to the single token:

$$\text{Request Cost} = (\text{Input Tokens} \times \text{Rate}_{\text{in}}) + (\text{Output Tokens} \times \text{Rate}_{\text{out}})$$

$$\text{Total Spent} = \sum \text{Request Costs}$$

$$\text{Remaining Budget} = \max(0, \$5.0000 - \text{Total Spent})$$

#### Pricing Tiers
| AI Provider / Model | Input Rate (per 1M tokens) | Output Rate (per 1M tokens) | Status |
| :--- | :--- | :--- | :--- |
| **Claude 3.5 Sonnet** (Default) | **$3.00** ($0.00000300/token) | **$15.00** ($0.00001500/token) | Paid Cloud API |
| **Claude 3 Haiku** | **$0.25** ($0.00000025/token) | **$1.25** ($0.00000125/token) | Budget Cloud API |
| **Claude 3 Opus** | **$15.00** ($0.00001500/token) | **$75.00** ($0.00007500/token) | Premium Cloud API |
| **Local AI (Ollama)** | **$0.00** (Free) | **$0.00** (Free) | Local / Zero Cost |

### Backend Guardrail & Hard Blocking Mechanics
1. **Normal State (< $3.50 / 70%)**: All requests proceed smoothly; telemetry is logged.
2. **Warning State ($3.50 - $4.49 / 70% - 90%)**: Amber warning banner displayed in UI.
3. **Critical State ($4.50 - $4.99 / 90% - 99%)**: High-priority alert advising candidate to switch to Local AI.
4. **Hard Stop Block (>= $5.0000 / 100%)**:
   - The backend `checkBudgetGuardrail()` intercepts all outgoing Claude API requests and immediately throws an HTTP `403 Forbidden` error with `isBudgetBlocked: true`.
   - Prevents unexpected charges on the user's Anthropic card.
   - The UI displays an alert banner with a 1-click **"⚡ Switch to Free Local AI (Ollama)"** button.
   - When switched to Local AI (Ollama), requests bypass the paid budget guard and execute with **$0.00 cost**!

### Live Simulation & Testing Controls
Inside the **Token & Cost Dashboard** tab, users can test and demonstrate the budget protection without real charges:
- `+$1.25 API Usage`: Simulates a burst of API calls.
- `Near-Limit Warning ($4.85 Spent)`: Triggers the 97% critical warning threshold.
- `Trigger $5.00 Hard Stop`: Immediately trips the $5.00 cap, demonstrating hard blocking.
- `Reset Budget to $0.00`: Resets all spending and token counters to zero.

---

## 🚀 How to Run Locally

### 1. Start the Server
```bash
cd careerpilot
npm start
```
The server will boot at: **`http://localhost:3000`**

### 2. Optional: Configure Anthropic API Key or Ollama
- Open the web app at `http://localhost:3000`.
- Click the **Settings** button in the top right.
- You can enter your personal Anthropic API key (`sk-ant-...`) or leave it blank to run CareerPilot's built-in intelligent synthesis engine.
- To use Ollama, run `ollama run llama3` in another terminal and select **Local AI (Ollama)** in Settings.

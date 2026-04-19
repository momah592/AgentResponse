# ConvoGuard — Frontend

React + TypeScript frontend for the ConvoGuard platform. Provides the upload interface, real-time evaluation pipeline progress, evaluation reports, agent analytics, and guardrail configuration.

---

## Stack

| Technology | Role |
|---|---|
| React 18 | UI framework |
| TypeScript 5 | Type-safe frontend language |
| Tailwind CSS 3 | Utility-first styling |
| Axios | HTTP client for API calls |
| Recharts | Score and analytics charting |
| Framer Motion | Animated UI transitions |
| lucide-react | Icon library |
| WebSockets | Real-time pipeline progress (single upload) |

---

## Directory Structure

```
frontend/src/
├── components/
│   ├── Dashboard/             # KPI cards + recent evaluations table
│   ├── BatchUpload/           # Batch upload form + per-file status items
│   ├── ConversationForm.tsx   # Single upload form + WebSocket progress stepper
│   ├── PipelineStepper.tsx    # Live stage-by-stage progress display
│   ├── EvaluationReport.tsx   # Full report view — assembles all panels below
│   ├── ScoreGauge.tsx         # Overall score dial
│   ├── GuardrailCard.tsx      # Per-guardrail score, verdict, violation details
│   ├── ModelComparisonPanel.tsx # GPT-4o-mini vs Claude Sonnet side-by-side
│   ├── TranscriptViewer.tsx   # Annotated transcript with inline highlights
│   ├── AudioPlayer.tsx        # In-browser audio player (scrub, speed, ±10s)
│   ├── ResolutionCard.tsx     # Resolution outcome + customer end sentiment
│   ├── MetricsPanel.tsx       # Relevance / Clarity / Conciseness scores
│   ├── CustomerContextBanner.tsx # Informational call context panel
│   ├── SuggestedImprovements.tsx # Per-guardrail coaching suggestions
│   ├── ProcessingTime.tsx     # Transcription + evaluation timing breakdown
│   ├── CarbonWidget.tsx       # Carbon emissions estimate hover widget
│   ├── ExportReportButton.tsx # DOCX / CSV export trigger
│   ├── AggregatedImprovements.tsx # Cross-evaluation recurring issues panel
│   ├── Analytics/             # Agent analytics search + trend chart
│   ├── AgentHistory/          # Agent history table + aggregated improvements
│   ├── History/               # Global evaluation history table
│   ├── Configuration/         # Guardrail weight editor
│   └── Layout/                # AppShell + Sidebar
├── services/
│   └── api.ts                 # Axios API client — all backend calls in one place
├── context/
│   └── AuthContext.tsx        # JWT authentication context + token management
├── types/                     # Shared TypeScript interfaces
└── App.tsx                    # Route definitions
```

---

## Prerequisites

| Tool | Minimum Version |
|---|---|
| Node.js | 18.x |
| npm | 9.x (bundled with Node.js) |

The backend must be running before the frontend will function. See [`../backend/README.md`](../backend/README.md) for backend setup.

---

## Setup

### 1. Environment Variables

Create a `.env` file inside the `frontend/` directory:

```
REACT_APP_API_URL=http://localhost:8000/api/v1
```

### 2. Install Dependencies

```bash
cd frontend
npm install
```

> Only needed once on a fresh clone, or when `package.json` changes.

### 3. Start the Dev Server

```bash
npm start
```

**Windows** — run this in a separate terminal from the Docker services:

```bash
cd frontend
npm start
```

The app opens automatically at http://localhost:3000.

---

## Daily Usage

```bash
cd frontend
npm start
```

No rebuild needed unless `package.json` changed, in which case run `npm install` first.

---

## Pages & Components

### Upload
Single or batch audio file submission (MP3, WAV, M4A — up to 200 MB each). Single uploads connect to a WebSocket channel showing each pipeline stage live: Upload → Transcribing with Whisper → Identifying speakers → Evaluating guardrails → Calculating final score.

### Evaluation Report
Displayed after processing completes and accessible from history. Contains:

- **Score gauge** — overall score (1–10) with PASSED / FAILED compliance status
- **Guardrail cards** — one per guardrail showing score, severity badge, pass/fail, dual-model comparison (GPT-4o-mini vs Claude Sonnet), meta-judge verdict with reasoning, and per-line violation highlights
- **Audio player** — plays the original uploaded recording directly in the browser; supports scrubbing to any point, playback speed control, and 10-second forward/back skip. Audio is not stored — only available immediately after upload, not when viewing from history
- **Annotated transcript** — full conversation with speaker labels, PII redacted, and violations highlighted inline
- **Resolution outcome** — resolution probability and outcome (Issue Resolved / Unresolved), customer end sentiment (Satisfied / Neutral / Frustrated / Escalated)
- **Communication quality** — Relevance, Clarity, and Conciseness each scored out of 10 with written explanations and specific offending lines where applicable
- **Call Context banner** — informational panel (does not affect score) showing customer behaviour during the call (Cooperative / Neutral / Hostile), problem clarity (Clear / Vague / Incoherent), and a one-sentence LLM-written context summary for the manager's reference
- **Suggested improvements** — per violated guardrail with priority label (High / Medium / Low) and specific coaching recommendation
- **Processing time** — transcription, evaluation, and total time breakdown
- **Carbon widget** — estimated carbon emissions for the evaluation run
- **Export button** — download the report as DOCX or CSV

### Agent Analytics
Search by agent ID to view total evaluations, average score, compliance rate, and a performance trend chart plotting scores over time against the pass threshold.

### History
Global searchable table of all past evaluations with agent ID, date, score, and compliance status. Click any row to expand the full report. The **Agent History** tab filters to a single agent and additionally shows the **Aggregated Improvements** panel — recurring guardrail failures across all of that agent's evaluations, ranked by frequency, giving supervisors a pattern view rather than call-by-call noise.

### Guardrails
Adjust the weight of each guardrail via an editor panel. Weights auto-normalise to sum to 1.0. Zero-weight guardrails are excluded from scoring. Changes apply to the next evaluation immediately.

---

## Running Tests

```bash
npm test
```

Tests are in `src/components/__tests__/` and cover all major components.

---

## Useful Commands

```bash
npm start          # Start development server
npm test           # Run test suite
npm run build      # Production build
npm install <pkg>  # Add a new dependency
```

---

## Notes

- All backend API calls are defined in `src/services/api.ts` — if the backend URL changes, update `REACT_APP_API_URL` in `.env` only
- Authentication uses JWT tokens stored in React context via `AuthContext.tsx`. Tokens are valid for 7 days — if you get unexpected 401 errors, log out and log back in
- The WebSocket progress stepper is only active for **single** file uploads. Batch uploads show a simpler per-file status indicator
- The audio player is only available on evaluations viewed immediately after upload — audio is not persisted to the database, only the redacted transcript is stored
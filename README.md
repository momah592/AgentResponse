# ConvoGuard

**AI-powered call centre quality assurance platform built for Citibank.**

ConvoGuard automatically evaluates call centre agent interactions by transcribing audio recordings and running them through a dual-model LLM-as-a-Judge pipeline. Every conversation is scored against six compliance guardrails and produces a detailed evaluation report, covering guardrail compliance, resolution outcome, customer sentiment, and communication quality, replacing manual spot-check review with a consistent, scalable process.

Built over 12 weeks by Group 27 at Trinity College Dublin as part of the SWENG MODULE, in partnership with Citibank as the external client.
Linkedin: https://www.linkedin.com/company/sweng-2025-group-27-citi/ 

![Dashboard](docs/images/dashboard.png)

---

## How It Works

Upload a call recording → the system transcribes it with OpenAI Whisper, identifies speakers, evaluates the conversation against six guardrails using two LLMs in parallel, adjudicates any disagreements with a meta-judge, and returns a full scored report in roughly 20–30 seconds.

Each guardrail is independently evaluated by **GPT-4o-mini** and **Claude Sonnet**. A third meta-judge call reviews both results, respects unanimous agreement, and arbitrates disagreements — returning a final score (1–10), pass/fail verdict, reasoning, and confidence value. This reduces single-model bias and catches edge cases either model might miss alone.

### Live Pipeline Progress

Single uploads connect to a WebSocket channel and show each stage completing in real time:

![Pipeline Progress](docs/images/pipeline-diagram1.png)
![Pipeline Complete](docs/images/pipeline-diagram2.png)

---

## Evaluation Report

Every evaluation produces a full report containing:

**Compliance overview**
- Overall weighted score (1–10) on a gauge with PASSED / FAILED compliance status (threshold: 7.0)
- Pass/fail result for each of the six guardrails at a glance
- Average model confidence across the evaluation

![Evaluation Report](docs/images/evaluation-report.png)

**Per-guardrail breakdown**
- Individual score, severity badge, pass/fail flag, and confidence value
- Dual-model comparison panel — GPT-4o-mini and Claude Sonnet results side by side
- Meta-judge final verdict with full reasoning, whether models agreed or were arbitrated, and per-line violation details highlighting exactly where in the transcript an issue occurred

![Guardrail Detail](docs/images/guardrail-detail.png)

When models disagree the meta-judge arbitrates and explains its reasoning:

![Meta-Judge Arbitration OpenAI Diasagree](docs/images/meta-judge-openai-disagree.png)
![Meta-Judge Arbitration Claude Disagree](docs/images/meta-judge-claude-disagree.png)

**Resolution outcome & communication quality**
- Resolution probability and outcome (Issue Resolved / Unresolved)
- Customer end sentiment (Satisfied / Neutral / Frustrated / Escalated)
- Per-dimension communication quality scores — Relevance, Clarity, and Conciseness, each scored out of 10 with a written explanation and specific offending lines from the transcript where applicable

![Resolution and Communication Quality](docs/images/resolution-outcome.png)


**Audio player**
The original uploaded recording is available to play directly on the evaluation report. The player supports scrubbing to any point in the audio, playback speed control, and 10-second forward/back skip — useful for cross-referencing the annotated transcript with what was actually said. Audio is not stored after the session; only the redacted transcript is persisted.

![Call Context And Audio](docs/images/callAndAudio.png)

**Call Context banner** 
A dedicated panel shown alongside the report gives supervisors context about the conditions the agent was working under, without penalising the agent for them:
- Customer behaviour during the call (Cooperative / Neutral / Hostile)
- How clearly the customer articulated their issue at the start (Clear / Vague / Incoherent)
- A one-sentence context summary written by the LLM for the manager's reference

**Annotated transcript & suggestions**
- Full transcript with speaker labels, PII redacted, and violations highlighted inline
- Suggested improvements generated per violated guardrail with priority labels (High / Medium / Low) and specific coaching recommendations
- Processing time breakdown (transcription, evaluation, total) and carbon emissions estimate for the run

![Annotated Transcript Bad](docs/images/Bad-transcript.png)

---

## Features

### Batch Upload
Submit up to 10 audio files in a single batch. Each file's status (queued, processing, succeeded, failed) is shown in real time. Files are processed with a concurrency limit to stay within LLM rate quotas.

### Agent Analytics
Search by agent ID to view their performance trend chart across all evaluations, with total evaluations, average score, and compliance rate.

![Agent Analytics](docs/images/analytics1.png)
![Agent Analytics](docs/images/analytics2.png)

### Evaluation History & Aggregated Improvements
A searchable global history table lists all past evaluations. Click any row to expand the full report. The Agent History tab filters to a single agent's records and additionally surfaces **aggregated improvement areas** — recurring guardrail failures grouped and ranked by how frequently they appear across that agent's evaluations, giving supervisors a pattern view rather than call-by-call noise.

### Configurable Guardrail Weights
Adjust the weight assigned to each guardrail through the configuration panel. Weights auto-normalise to sum to 1.0 and zero-weight guardrails are excluded from scoring entirely. Changes take effect on the next evaluation with no server restart required.

![Guardrail Weight Configuration](docs/images/weights1.png)
![Guardrail Weight Configuration](docs/images/weights2.png)

### Report Export

Two export types are available, both as DOCX or CSV:

**Individual evaluation export** — overall score, compliance status, per-guardrail pass/fail and scores.

![Export](docs/images/single-export.png)

**Agent summary export (DOCX)** — consolidated report across all of an agent's evaluations: summary statistics, per-guardrail pass rates, full evaluations breakdown table, customer sentiment trend (frequency count of Satisfied / Neutral / Frustrated / Escalated across all calls), and recurring improvement areas grouped by guardrail with frequency counts.

![Export1](docs/images/Export1.png)
![Export2](docs/images/Export2.png)
![Export3](docs/images/Export3.png)


**Agent summary export (CSV)** — flat table of all evaluations (Agent ID, Date, Score, Status) — one row per evaluation, designed for filtering, sorting, and pivoting in Excel.

![Export-CSV](docs/images/csv-export.png)

### Dark Mode
A dark mode toggle is available in the sidebar. Preference is applied instantly across all views.

![Export-CSV](docs/images/dark-mode.png)

### Authentication
JWT-based authentication with 7-day token validity. All API endpoints are protected.

---

## Guardrails

Six guardrails contribute to the overall score. Each produces a score (1–10), severity rating, pass/fail flag, per-line violation details, and a confidence value.

| Guardrail | What It Checks |
|---|---|
| PII Detection | Flags personally identifiable information disclosed during the conversation |
| Tone Analysis | Evaluates professionalism and empathy of the agent's responses |
| Accuracy | Verifies factual correctness and reliability of information provided |
| Completeness | Checks whether all aspects of the customer's issue were fully addressed |
| Profanity & Harmful Language | Detects offensive, inappropriate, or harmful content |
| Brand Voice | Assesses adherence to Citibank's communication standards and tone |

Compliance threshold: a weighted overall score of **7.0 or above** is **PASSED**.

A seventh **Customer Context** check runs on every evaluation but is informational only and does not affect the score — see the Call Context banner description above.

---

## Tech Stack

**Backend:** Python 3.11 · FastAPI · SQLAlchemy 2.0 · Alembic · MySQL 8.0 · Docker Compose

**LLM / AI:** OpenAI Whisper (transcription) · GPT-4o-mini (primary evaluator + speaker annotation) · Anthropic Claude Sonnet (secondary evaluator + meta-judge) · Dual-model LLM-as-a-Judge architecture

**Frontend:** React 18 · TypeScript 5 · Tailwind CSS · Recharts · Framer Motion · WebSockets

**Infrastructure:** Docker Compose · GitLab CI/CD · pytest / Jest

---

## Getting Started

See [`backend/README.md`](backend/README.md) for full setup instructions including environment variables, Docker setup, and database migrations.

**Quick version:**

```bash
# 1. Clone the repository
git clone https://github.com/your-org/agentresponse.git
cd agentresponse

# 2. Create backend/.env with your API keys (see backend/README.md)

# 3. Start MySQL
docker-compose up -d

# 4. Run database migrations
docker-compose exec backend alembic upgrade head

# 5. Start the frontend (second terminal)
cd frontend && npm install && npm start
```

| URL | What it is |
|---|---|
| http://localhost:3000 | React frontend |
| http://localhost:8000 | FastAPI backend |
| http://localhost:8000/docs | Interactive Swagger API docs |

Both an **OpenAI API key** and an **Anthropic API key** are required. The pipeline calls OpenAI for Whisper transcription and GPT-4o-mini evaluation, and Anthropic for Claude Sonnet evaluation and meta-judging.

---

## Team

Built by eight students at Trinity College Dublin as part of CS4527 Software Engineering, 2024–2025.

## License

This project is released for portfolio and educational viewing purposes. All rights reserved. Contact the team before reusing any part of this codebase commercially.
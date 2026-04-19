# ConvoGuard — Backend

FastAPI backend for the ConvoGuard platform. Handles audio ingestion, transcription, dual-model LLM guardrail evaluation, and the REST + WebSocket API consumed by the frontend.

---

## Stack

| Technology | Role |
|---|---|
| Python 3.11 | Primary language |
| FastAPI | REST API framework — async endpoints, Pydantic validation, Swagger docs |
| SQLAlchemy 2.0 | ORM for all database interaction |
| Alembic | Database schema migrations |
| MySQL 8.0 | Primary relational database |
| PyMySQL | MySQL driver |
| OpenAI Whisper API | Speech-to-text transcription |
| OpenAI GPT-4o-mini | Speaker annotation · primary guardrail evaluator |
| Anthropic Claude Sonnet | Secondary guardrail evaluator · meta-judge |
| ffmpeg | Audio compression and chunking pre-transcription |
| WebSockets (Starlette) | Real-time evaluation progress events |
| codecarbon | Carbon emissions tracking on the evaluation pipeline |
| pytest / pytest-asyncio | Test suite |
| Docker Compose | Local orchestration of backend + MySQL containers |

---

## Directory Structure

```
backend/
├── app/
│   ├── api/v1/endpoints/
│   │   ├── calls.py           # Audio upload — single + batch
│   │   ├── evaluations.py     # Evaluation retrieval + history
│   │   ├── analytics.py       # Agent performance stats
│   │   ├── config.py          # Guardrail weight configuration
│   │   ├── reports.py         # DOCX + CSV export
│   │   ├── auth.py            # JWT register + login
│   │   └── ws.py              # WebSocket progress channel
│   ├── core/                  # Config, database connection
│   ├── models/                # SQLAlchemy ORM + Pydantic schemas
│   └── services/
│       ├── evaluation/
│       │   ├── guardrails/        # One file per guardrail + customer_context
│       │   ├── metrics/           # resolution_estimator + response_quality
│       │   ├── orchestrator.py    # Evaluation pipeline coordinator
│       │   ├── meta_judge.py      # Meta-judge prompt + parser
│       │   ├── suggestions.py     # Improvement suggestion generator
│       │   └── weights.py         # Guardrail weight management
│       ├── llm/
│       │   └── llm_client.py      # OpenAI + Anthropic SDK wrappers
│       ├── report_exporter.py     # DOCX report builder (python-docx)
│       └── carbon_tracker.py      # codecarbon decorator
├── alembic/                   # Database migration files
├── tests/
├── requirements.txt
└── .env                       # Not committed — create manually
```

---

## Evaluation Pipeline

Every uploaded audio file goes through the following stages in sequence:

1. Audio compressed to mono 64 kbps MP3 via ffmpeg, chunked if > 24 MB
2. OpenAI Whisper transcribes each chunk; segments concatenated into a raw transcript
3. GPT-4o-mini annotates the transcript with `Agent:` / `Customer:` speaker labels
4. Six scored guardrails run in parallel — each evaluated independently by GPT-4o-mini and Claude Sonnet
5. Three informational metrics run in parallel alongside the guardrails: resolution estimator, response quality (Relevance / Clarity / Conciseness), and customer context (Cooperative / Neutral / Hostile · Clear / Vague / Incoherent)
6. A meta-judge Claude call adjudicates each guardrail — respects unanimous agreement, arbitrates disagreements, returns final score + reasoning + confidence
7. Guardrail weights applied, overall score calculated, compliance status determined (≥ 7.0 = PASSED)
8. Improvement suggestions generated per violated guardrail
9. PII redacted from transcript before database storage
10. Evaluation result, guardrail scores, metrics, suggestions, processing times, and carbon estimate returned to frontend
11. Temporary audio files deleted from disk

---

## Prerequisites

| Tool | Minimum Version |
|---|---|
| Docker Desktop | 4.x — must be running before any `docker` commands |
| Python | 3.11 |
| Git | 2.x |

---

## Setup

### 1. Environment Variables

Create a `.env` file inside the project root directory, not the backend directory:

```
# OpenAI Configuration
OPENAI_API_KEY=sk-<your-openai-key>
ANTHROPIC_API_KEY=sk-ant-<your-anthropic-key>

# MySQL Configuration
MYSQL_ROOT_PASSWORD=rootpass
MYSQL_DATABASE=citi_eval
MYSQL_USER=dev
MYSQL_PASSWORD=devpass

# Backend Configuration
DATABASE_URL=mysql+pymysql://dev:devpass@mysql:3306/citi_eval

# Environment
ENVIRONMENT=development
```

> ⚠️ **Never commit your `.env` file.** It is already in `.gitignore`. Both `OPENAI_API_KEY` and `ANTHROPIC_API_KEY` are required — the pipeline will fail at runtime if either is missing.

### 2. Start MySQL

From the project root:

```bash
docker-compose up -d
```

**Windows only** — run backend and database in Docker, frontend natively:

```bash
docker-compose up backend mysql -d
```

### 3. Run Database Migrations

```bash
docker-compose exec backend alembic upgrade head
```

If you get a "table already exists" error (database was previously set up):

```bash
docker-compose exec backend alembic stamp head
```

### 4. Verify

| URL | What it is |
|---|---|
| http://localhost:8000 | FastAPI backend |
| http://localhost:8000/docs | Interactive Swagger API documentation |
| Port 3306 | MySQL |

### 5. Test the OpenAI Connection

```bash
docker-compose exec backend python tests/test_llm/test_openai.py
```

Expected output:
```
API key loaded? Yes
API connection successful!
Chat Completion Success!
Tokens used: 32
```

---

## Daily Usage

**Mac:**
```bash
docker-compose up -d
```

**Windows:**
```bash
docker-compose up backend mysql -d
```

### After Every `git pull`

Always apply migrations after pulling — teammates may have added database changes:

```bash
git pull origin develop
docker-compose exec backend alembic upgrade head
docker-compose restart backend
```

If `requirements.txt` or the Dockerfile changed, rebuild:

```bash
docker-compose up --build backend
```

---

## API Endpoints

Full interactive documentation at http://localhost:8000/docs when the backend is running.

| Method + Path | Description |
|---|---|
| `POST /api/v1/calls/upload` | Upload a single audio file for evaluation |
| `POST /api/v1/calls/batch-upload` | Upload up to 10 audio files for batch evaluation |
| `GET /api/v1/evaluations/evaluations/{id}` | Retrieve a single evaluation result by ID |
| `GET /api/v1/analytics/agents/{agent_id}` | Agent performance summary and averages |
| `GET /api/v1/evaluations/history` | Paginated list of all past evaluations |
| `GET/PUT /api/v1/config/weights` | Read or update guardrail weights |
| `GET /api/v1/reports/evaluation/{id}?format=docx\|csv` | Export single evaluation report |
| `GET /api/v1/reports/agent/{agent_id}?format=docx\|csv` | Export agent summary report |
| `WS /api/v1/ws/evaluation/{job_id}` | WebSocket for real-time pipeline progress |
| `POST /api/v1/auth/register` | Register a new user account |
| `POST /api/v1/auth/login` | Authenticate and receive a JWT token |

---

## Running Tests

```bash
# Full test suite
docker-compose exec backend pytest

# Verbose output
docker-compose exec backend pytest -v

# Integration test (full pipeline: audio → transcription → evaluation → database)
docker-compose exec backend python tests/test_integration.py

# Specific guardrail test
docker-compose exec backend pytest tests/test_guardrails/<test_file>.py -v -s
```

---

## Database Commands

```bash
# Access MySQL shell
docker-compose exec mysql mysql -u dev -pdevpass citi_eval

# Verify tables exist
docker-compose exec mysql mysql -u dev -pdevpass citi_eval -e "SHOW TABLES;"

# Check current migration state
docker-compose exec backend alembic current

# View migration history
docker-compose exec backend alembic history

# Roll back one migration
docker-compose exec backend alembic downgrade -1
```

---

## Logs & Troubleshooting

```bash
# View backend logs
docker-compose logs -f backend

# Restart backend after code changes
docker-compose restart backend

# Stop all services
docker-compose down

# Stop and wipe the database volume (resets all data)
docker-compose down -v
```

### `Unknown column 'evaluations.model_comparison'` 500 error

Your local database volume has stale data from before a migration was added. Wipe and rebuild:

```bash
docker-compose down
docker volume rm project6_agentresponse_mysql_data
docker-compose up --build
```

> This deletes all local evaluation data, which is fine for development.

### OpenAI 429 `insufficient_quota` despite having credits

A stale API key may be set as a Windows system environment variable, overriding `.env`. Check:

```powershell
[System.Environment]::GetEnvironmentVariable("OPENAI_API_KEY", "User")
[System.Environment]::GetEnvironmentVariable("OPENAI_API_KEY", "Machine")
```

If either returns a key, remove it:

```powershell
[System.Environment]::SetEnvironmentVariable("OPENAI_API_KEY", $null, "User")
[System.Environment]::SetEnvironmentVariable("OPENAI_API_KEY", $null, "Machine")
Remove-Item Env:OPENAI_API_KEY -ErrorAction SilentlyContinue
docker-compose down
docker-compose up -d backend mysql
```
# Citi Bank Agent Response QA System

AI-powered system for evaluating call center agent responses using LLM-as-a-Judge.

## Quick Setup

### Prerequisites

- Docker Desktop ([Download here](https://www.docker.com/products/docker-desktop/))
- Git
- OpenAI API Key (Contact Team Architect)

---

## Initial Setup (One-Time)

### 1. Create environment file

Create a `.env` file in the root of the project (literally type `.env` as the filename) and copy the following content into the file (don't copy backticks or `bash`):

**Warning!** If you already have a `.env` file, this will overwrite its content.

```bash
# OpenAI Configuration
OPENAI_API_KEY=<will need to get actual key off technical architect>

# MySQL Configuration
MYSQL_ROOT_PASSWORD=rootpass
MYSQL_DATABASE=citi_eval
MYSQL_USER=dev
MYSQL_PASSWORD=devpass

# Backend Configuration
DATABASE_URL=mysql+pymysql://dev:devpass@mysql:3306/citi_eval
```

**NEVER COMMIT YOUR .env FILE!** It has been added to `.gitignore` (it won't be added to commit when you do `git add .`). Do not alter the `.gitignore` file unless you get approval to do so.

### 2. Start everything in terminal

```bash
docker-compose up -d
```

This will download a lot of dependencies the first time so it might take a while.

### 3. Initialize database

```bash
docker-compose exec backend alembic upgrade head
```

This applies the database schema to MySQL.

### 4. Verify Setup

**Access Points:**
- Frontend: http://localhost:3000
- Backend: http://localhost:8000
- API Docs: http://localhost:8000/docs
- MySQL: Port 3306

**Test OpenAI connection:**
```bash
docker-compose exec backend python tests/test_llm/test_openai.py
```

**Expected output:**
```
API key loaded? Yes
Responses API Success!
API connection successful!
Chat Completion Success!
Response: API connection successful!
Tokens used: 32
Cost: $0.000005
```

---

## Daily Usage

The following commands will need to be executed to setup the environment every time you want to start up the repo.

### Start services
```bash
docker-compose up -d
```

### After Git Pull (Important!)

**Always run migrations after starting a new branch:**

```bash
# 1. Pull latest changes
git pull origin develop

# 2. Rebuild containers (if Dockerfile/requirements changed)
docker-compose up -d --build

# 3. Apply new database migrations
docker-compose exec backend alembic upgrade head

# 4. Restart backend
docker-compose restart backend
```

**Why?** Other team members may have added database changes (new tables, columns). Running `alembic upgrade head` keeps your local database in sync.

### View logs
```bash
docker-compose logs -f backend
```

### Stop services
```bash
docker-compose down
```

### Restart after code changes
```bash
docker-compose restart backend
```

### Rebuild docker if requirements.txt or Dockerfile modified
```bash
docker-compose up -d --build
```
---

## Audio Evaluation Feature

### Run Audio Evaluation

To evaluate audio files using the Whisper transcription and LLM evaluation:

```bash
# Run evaluation script
docker-compose exec backend python app/services/evaluation/guardrails/evaluate.py
```

You'll be prompted to enter an audio file path:
```
Audio Path: /path/to/your/audio/file.wav
```
### example paths
```
app/services/evaluation/guardrails/script-Audio/hello.mp3
app/services/evaluation/guardrails/script-Audio/script.mp3
app/services/evaluation/guardrails/script-Audio/summation.mp3
```

**The evaluation results will be saved to `review.txt` in outputText the guardrails (backend/app/services/evaluation/guardrails/outputText) directory.**

**Supported audio formats:** WAV, MP3, M4A

## Key Commands

### Access backend shell
```bash
docker-compose exec backend bash
```

### Database Migrations
```bash
# Check current migration
docker-compose exec backend alembic current

# View migration history
docker-compose exec backend alembic history

# Apply migrations (after git pull)
docker-compose exec backend alembic upgrade head

# Rollback one migration (if needed)
docker-compose exec backend alembic downgrade -1
```

### Access MySQL
```bash
docker-compose exec mysql mysql -u dev -pdevpass citi_eval

# Verify tables exist
docker-compose exec mysql mysql -u dev -pdevpass citi_eval -e "SHOW TABLES;"
```

### Run tests
```bash
docker-compose exec backend pytest
```

---

## Tech Stack

- **Backend:** FastAPI + Python 3.11 + SQLAlchemy
- **Frontend:** React 18 + TypeScript + Tailwind CSS
- **Database:** MySQL 8.0
- **LLM:** OpenAI GPT-4o-mini + Whisper (for audio transcription)
- **Container:** Docker + Docker Compose

---

## Common Issues

Issues someone might face (feel free to expand if you come across new problems)

### Audio Processing Issues
- Ensure audio file path is correct and accessible within the Docker container
- Audio files should be in WAV, MP3, or M4A format
- FFmpeg is pre-installed in the Docker container for audio processing
AI-powered system for evaluating call center agent responses using LLM-as-a-Judge.

Quick Setup
Prerequisites

Docker Desktop (Download here: https://www.docker.com/products/docker-desktop/)
Gitlab
OpenAI API Key (Contact Team Architect)

**Prerequisites**
the following commands only need to be executed once on a new repo clone

# 1. Create environment file..
Create a .env file in the root of the project( literally create a new file and give the name of the file '.env'.

Next copy the following content into the file (don't copy backtics or 'bash' i.e. ```bash)
```
# OpenAI Configuration
OPENAI_API_KEY= <will need to get actual key off technical architect>
ANTHROPIC_API_KEY=<will need to get actual key off technical architect>

# MySQL Configuration
MYSQL_ROOT_PASSWORD=rootpass
MYSQL_DATABASE=citi_eval
MYSQL_USER=dev
MYSQL_PASSWORD=devpass

# Backend Configuration
DATABASE_URL=mysql+pymysql://dev:devpass@mysql:3306/citi_eval

#Environment
ENVIRONMENT=development
```
**NEVER COMMIT YOUR .env FILE!** It has been added to the .gitignore file for this reason (it won't be added to commit when you do `git add .`). Do not alter the .gitignore file unless you get approval to do so.

**NEVER HAVE THE ACTUAL OPENAI KEY STRING IN A FILE OUTSIDE THE .env**

# 2. Start docker and download dependencies

Make sure your docker desktop app is actually running on your laptop.

**Mac:**
```bash
docker-compose up -d
```

**Windows:** Due to memory limitations, run only the backend and database in Docker and run the frontend natively:
```bash
docker-compose up backend mysql -d
```
Then in a separate terminal:
```bash
cd frontend
npm install
npm start
```
> `npm install` only needs to be run once on a new clone. After that just use `npm start`.

This will download a lot of dependencies the first time so it might take a while.

# 3. Initialize database 
```bash
docker-compose exec backend alembic upgrade head
```
This creates all the database tables. If you get a "table already exists" error,
run this instead (this can happen if the DB was set up previously):
```bash
docker-compose exec backend alembic stamp head
```

# Verify Setup

Frontend: http://localhost:3000
Backend:  http://localhost:8000   
API Docs: http://localhost:8000/docs

# 4. Test OpenAI connection
````bash
docker-compose exec backend python tests/test_llm/test_openai.py
````
# Expected: 

API key loaded? Yes
Responses API Success!
API connection successful!
Chat Completion Success!
Response: API connection successful!
Tokens used: 32
Cost: $0.000005


# What's Included

http://localhost:3000     → React Frontend (**Clink this link or put this url in your browser to see the interface**)
http://localhost:8000     → FastAPI Backend 
http://localhost:8000/docs → Interactive API Documentation
Port 3306                 → MySQL Database 

**Daily Usage**
The following commands will need to be given to setup the environment everytime you want to start up the repo

**Mac:**
```bash
docker-compose up -d
```

**Windows:**
```bash
docker-compose up backend mysql -d
```
Then in a separate terminal:
```bash
cd frontend
npm start
```

# After Git Pull (Important!)

**Always run migrations after pulling new code:**
```bash
# 1. Pull latest changes
git pull origin develop

# 2. Apply new database migrations
docker-compose exec backend alembic upgrade head

# 3. Restart backend
docker-compose restart backend
```

**Why?** Other team members may have added database changes (new tables, columns). Running `alembic upgrade head` keeps your local database in sync.

```bash
# If any new dependencies added to backend (Dockerfile/requirements files modified), rebuild containers as well:
docker compose up --build backend

# Or if frontend and backend ependecies altered:
docker-compose up -d --build

# Windows:
docker-compose up backend mysql -d --build
```

# View logs
```bash
docker-compose logs -f backend

# Stop services
docker-compose down

# Restart after code changes
docker-compose restart backend
```

**Issues**
Issues someone might face (feel free to expand if you come across new problems)

*`Unknown column 'evaluations.model_comparison'` 500 error*

Your local database volume has stale data from before this column was added. This happens if you had the project running before the migration was merged. Fix by wiping the volume and rebuilding:
```bash
docker-compose down
docker volume rm project6_agentresponse_mysql_data
docker-compose up --build
```
> This deletes all local DB data (conversations, evaluations etc.) but that's fine for development.


*OpenAI API returning 429 `insufficient_quota` despite account having credits*

The old API key may be set as a Windows system environment variable, overriding the key in your `.env` file. Check if this is the case:
```powershell
[System.Environment]::GetEnvironmentVariable("OPENAI_API_KEY", "User")
[System.Environment]::GetEnvironmentVariable("OPENAI_API_KEY", "Machine")
```
If either returns a key, remove it (run PowerShell as Administrator for the Machine-level one):
```powershell
[System.Environment]::SetEnvironmentVariable("OPENAI_API_KEY", $null, "User")
[System.Environment]::SetEnvironmentVariable("OPENAI_API_KEY", $null, "Machine")
```
Then clear the current session and restart the containers:
```powershell
Remove-Item Env:OPENAI_API_KEY -ErrorAction SilentlyContinue
docker-compose down
docker-compose up -d backend mysql
```

**Key Commands**

# Access backend shell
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

# Access MySQL
```bash
docker-compose exec mysql mysql -u dev -pdevpass citi_eval

# Verify tables exist
docker-compose exec mysql mysql -u dev -pdevpass citi_eval -e "SHOW TABLES;"

# Run tests
docker-compose exec backend pytest
```

# Verify Database Contents
Check that data is being saved correctly:
```bash
# Connect to MySQL
docker exec -it citi_mysql mysql -udev -pdevpass citi_eval

# View recent conversations
SELECT id, agent_id, timestamp FROM conversations ORDER BY created_at DESC LIMIT 5;

# View evaluations
SELECT id, overall_score, compliance_status FROM evaluations ORDER BY created_at DESC LIMIT 5;

# View guardrail results
SELECT guardrail_name, passed, score FROM guardrail_results ORDER BY created_at DESC LIMIT 10;

# See last transcript:
SELECT full_transcript 
FROM conversations 
ORDER BY created_at DESC 
LIMIT 1;

# Exit MySQL
exit
```

**Tests**

## Integration Test (Full Pipeline)
Tests the complete flow: Audio → Transcription → Evaluation → Database
```bash
docker-compose exec backend python tests/test_integration.py
```

Expected output: Full pipeline test showing LLM evaluation and database save.

## Guardrail Tests
Tests individual guardrail implementations:
```bash
# Test guardrail
docker-compose exec backend pytest <insert path to guardrail test file here> -v -s

# View detailed AI responses
docker-compose exec backend pytest <insert path to guardrail test file here> -v -s
```

Expected: all passed tests covering complete, incomplete, and partial responses.

# Tech Stack

Backend: FastAPI + Python 3.11 + SQLAlchemy + Alembic
Frontend: React 18 + TypeScript + Tailwind CSS
Database: MySQL 8.0
LLM: OpenAI GPT-4o-mini
Container: Docker + Docker Compose
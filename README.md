# Project6_AgentResponse

**Backend Setup**

Virtual Environment Setup

All dependencies must be installed inside a virtual environment.

1.  Ensure Python is installed

Check your Python version:

python --version


Required:
Python 3.11 or newer

2.  Create the virtual environment

*Navaigate to the backend directory*

`cd backend`

*From the backend/ directory:*

`python -m venv venv`

This will create a folder:

backend/venv/

This folder is specific to your machine. It will be ignored when committing [see .gitignore file to verify that venv is added]

3.  *Activate the virtual environment*


*For Windows (PowerShell):*

`.\venv\Scripts\Activate.ps1`

# OR
*For macOS/Linux* 

`source venv/bin/activate`          


You should see a (venv) at the start of your terminal prompt.

*Verify activation:*

`python -c "import sys; print(sys.executable)"`


*Expected output should end with:*

Backend\venv\Scripts\python.exe


**If it points to Program Files\Python..., the venv is not active.**

4️⃣ Install dependencies

*With the venv active, run:*

`pip install -r requirements_mvp.txt`


This will install all required packages for backend for the mvp including:

fastapi, uvicorn, python-multipart

sqlalchemy, pymysql, alembic

pydantic, pydantic-settings

openai, python-dotenv, httpx, requests, certifi

Utilities like python-dateutil

Using requirements_mvp.txt ensures reproducible setup for MVP.

Environment Variables Setup

*Create a file called .env inside backend/:*

OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxx

Important rules:

No trailing spaces
No extra lines

Encoding must be UTF-8

.env is ignored by git and must never be committed. It should already be added to .gitignore

NEVER LEAK YOUR KEY.

We're using a group key at the moment so contact Fiachra if your having trouble setting up your key

Testing OpenAI Connectivity

`*Run the test:*

`python test_openai.py`


Expected successful output:

API key loaded? Yes
Responses API Success!
API connection successful!
Chat Completion Success!
Response: API connection successful!
Tokens used: 32
Cost: $0.000005

*Common Issues & Fixes*

# python-dotenv could not parse statement
Cause: Invalid .env syntax or trailing spaces
Fix: Recreate .env manually with only:

OPENAI_API_KEY=sk-...

# Illegal header value b'Bearer ...'
Cause: Trailing space or newline in API key
Fix: Delete .env and recreate cleanly

# No output when running a script
Cause: Empty .py file or wrong working directory
Fix:

Verify file size is non-zero

Ensure VS Code / PowerShell are opened in the correct folder

Security Notes

Never commit .env

Never log API keys

Rotate keys immediately if exposed

Use environment variables only




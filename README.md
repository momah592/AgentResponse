# # Project6_AgentResponse

**Guardrail Setup**

1.  Ensure Python is installed

Check your Python version:

python --version


Required:
Python 3.11 or newer

2. Install Dependencies

*In the terminal:*

`pip install -r requirements_mvp.txt`

`pip install openai-whisper`

`choco install ffmpeg`

This will install all required packages for backend for the mvp including:

fastapi, uvicorn, python-multipart

sqlalchemy, pymysql, alembic

pydantic, pydantic-settings

openai, whisper, python-dotenv, httpx, requests, certifi

Utilities like python-dateutil

Using requirements_mvp.txt ensures reproducible setup for MVP.

*Create a file called .env inside backend/:*

OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxx

Important rules:

No trailing spaces
No extra lines

Encoding must be UTF-8

.env is ignored by git and must never be committed. It should already be added to .gitignore

NEVER LEAK YOUR KEY.

We're using a group key at the moment so contact Fiachra if your having trouble setting up your key


*Run the audio evaluation:*

`python evaluate.py`

You will be prompted to enter in an audio path:

`Audio Path: `

Expected Output:

UserWarning: FP16 is not supported on CPU; using FP32 instead
  warnings.warn("FP16 is not supported on CPU; using FP32 instead")

====== this should be checked before MVP ======

Once program as exectuted navigate to the review.txt file to view the output.

*Common Issues & Fixes*
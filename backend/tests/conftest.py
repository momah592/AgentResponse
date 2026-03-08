import pytest

from app.services.llm.llm_client import LLMClient
from app.services.evaluation.orchestrator import EvaluationOrchestrator


@pytest.fixture(scope="session")
def llm_client():
    return LLMClient(model="gpt-4o-mini")


@pytest.fixture(scope="session")
def orchestrator(llm_client):
    return EvaluationOrchestrator(llm_client)

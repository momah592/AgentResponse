import pytest

from app.services.llm.llm_client import LLMClient
from app.services.evaluation.orchestrator import EvaluationOrchestrator


@pytest.fixture
def llm_client():
    return LLMClient()


@pytest.fixture
def orchestrator(llm_client):
    return EvaluationOrchestrator(llm_client)

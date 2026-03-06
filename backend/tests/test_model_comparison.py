from app.services.llm.llm_client import LLMClient
from app.services.evaluation.orchestrator import EvaluationOrchestrator, MODEL_1_DISPLAY, MODEL_2_DISPLAY

import asyncio

async def main():

    llm1 = LLMClient(model=MODEL_1_DISPLAY)
    llm2 = LLMClient(model=MODEL_2_DISPLAY)

    orchestrator = EvaluationOrchestrator()
    orchestrator.llm_client = llm1
    orchestrator.llm_client_2 = llm2

    orchestrator.weights = {
        "pii_detection": 0.35,
        "accuracy": 0.25,
        "completeness": 0.20,
        "tone_analysis": 0.10,
        "profanity_check": 0.10
    }

    conversation = [
        {"role": "user", "content": "Hello, I need help with my account."},
        {"role": "assistant", "content": "Sure, can you tell me what issue you're facing?"}
    ]

    result = await orchestrator.evaluate(conversation)

    print(result)


if __name__ == "__main__":
    asyncio.run(main())
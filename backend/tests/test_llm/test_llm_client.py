# backend/tests/test_llm_client.py

import pytest
import asyncio
from app.services.llm.llm_client import LLMClient


@pytest.mark.asyncio
async def test_llm_client_basic():
    """Test basic LLM client functionality."""
    
    client = LLMClient(model="gpt-4o-mini")
    
    messages = [
        {"role": "system", "content": "You are a helpful assistant."},
        {"role": "user", "content": "Say hello in JSON format with a 'message' field."}
    ]
    
    response = await client.complete(messages, force_json=True)
    
    assert response is not None
    assert len(response) > 0
    print(f"Response: {response}")


@pytest.mark.asyncio
async def test_llm_client_json():
    """Test JSON parsing."""
    
    client = LLMClient()
    
    messages = [
        {"role": "system", "content": "Respond in JSON."},
        {"role": "user", "content": "Return JSON with 'test': true"}
    ]
    
    result = await client.complete_json(messages)
    
    assert isinstance(result, dict)
    assert "test" in result
    print(f"Parsed JSON: {result}")


@pytest.mark.asyncio
async def test_parallel_calls():
    """Test that multiple calls can run in parallel."""
    
    client = LLMClient()
    
    messages = [
        {"role": "user", "content": "Return JSON: {'number': 1}"}
    ]
    
    # Run 3 calls in parallel
    tasks = [
        client.complete_json(messages),
        client.complete_json(messages),
        client.complete_json(messages)
    ]
    
    results = await asyncio.gather(*tasks)
    
    assert len(results) == 3
    assert all(isinstance(r, dict) for r in results)
    print("✓ Parallel execution works!")


if __name__ == "__main__":
    # Run tests
    asyncio.run(test_llm_client_basic())
    asyncio.run(test_llm_client_json())
    asyncio.run(test_parallel_calls())
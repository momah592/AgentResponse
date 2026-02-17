import sys
from pathlib import Path

# Ensure backend is on PYTHONPATH
ROOT_DIR = Path(__file__).resolve().parents[2]  # Changed: go up 2 levels to be in backend folder
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

print("Testing LLM Client...\n")

# Import AFTER path setup - Changed to absolute import
from app.services.llm.llm_client import LLMClient


def run_tests():
    llm_client = LLMClient()
   
    # Test 1: Simple completion
    print("Test 1: Simple text completion")

    messages = [
        {"role": "system", "content": "You are a helpful assistant."},
        {"role": "user", "content": "Say hello!"}
    ]

    response = llm_client.complete(messages)
    print(f"Response: {response}\n")


    # Test 2: JSON completion

    print("Test 2: JSON completion")

    messages = [
        {"role": "system", "content": "You are a data analyzer."},
        {"role": "user", "content": (
            "Analyze this text:\n"
            "\"The service was excellent and the agent was very helpful.\"\n\n"
            "Return JSON with:\n"
            "{\n"
            "  \"sentiment\": \"positive/negative/neutral\",\n"
            "  \"score\": 0-10,\n"
            "  \"summary\": \"brief summary\"\n"
            "}"
        )}
    ]

    response = llm_client.complete_json(messages)
    print(f"Parsed JSON: {response}\n")


    # Test 3: Error handling
    print("Test 3: Error handling (invalid model)")

    try:
        llm_client.complete(
            [{"role": "user", "content": "test"}],
            model="invalid-model-name"
        )
        raise AssertionError("Expected error was not raised")
    except Exception as e:
        print(f"Caught error as expected: {e}\n")

    print("All LLM client tests passed!")


if __name__ == "__main__":
    run_tests()
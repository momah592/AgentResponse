"""Quick test of orchestrator."""
import sys
from pathlib import Path

# Add backend directory to Python path
# Go up 2 directories: test_llm -> tests -> backend
backend_dir = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(backend_dir))

import asyncio
from app.services.llm.llm_client import LLMClient
from app.services.evaluation.orchestrator import EvaluationOrchestrator


async def main():
    # Sample conversation
    conversation = """
Customer: I can't access my online banking account.
Agent: I'd be happy to help you with that. For security purposes, can you verify the last 4 digits of your account number?
Customer: 5678
Agent: Thank you. I can see your account is temporarily locked due to multiple failed login attempts. I'm unlocking it now and sending a password reset link to your email ending in ...@gmail.com.
Customer: Perfect, thank you!
Agent: You're welcome! The email should arrive within 2 minutes. Is there anything else I can help with today?
Customer: No, that's all.
Agent: Great! Have a wonderful day.
    """
    
    print("=" * 60)
    print("TESTING ORCHESTRATOR")
    print("=" * 60)
    
    # Initialize
    print("\n1. Creating LLM Client...")
    llm_client = LLMClient(model="gpt-4o-mini")
    print("   ✓ LLM Client created")
    
    print("\n2. Creating Orchestrator...")
    orchestrator = EvaluationOrchestrator(llm_client)
    print("   ✓ Orchestrator created")
    
    print("\n3. Running evaluation...")
    print("   (This will take ~5-10 seconds...)")
    
    try:
        result = await orchestrator.evaluate(conversation)
        
        print("\n" + "=" * 60)
        print("RESULTS")
        print("=" * 60)
        
        print(f"\n✓ Overall Score: {result['overall_score']}/10")
        print(f"✓ Compliance Status: {result['compliance_status']}")
        
        print(f"\nGuardrail Scores:")
        for name, data in result['guardrails'].items():
            status = "✓ PASS" if data.get('passed', False) else "✗ FAIL"
            score = data.get('score', 0)
            print(f"  {status} {name}: {score}/10")
        
        print(f"\nWeights Used:")
        for name, weight in result['conversation_metadata']['weights_used'].items():
            print(f"  {name}: {weight*100}%")
        
        print("\n✓ TEST PASSED - Orchestrator works!")
        return True
        
    except Exception as e:
        print(f"\n✗ TEST FAILED: {e}")
        import traceback
        traceback.print_exc()
        return False


if __name__ == "__main__":
    success = asyncio.run(main())
    exit(0 if success else 1)
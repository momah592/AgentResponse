"""
Test the full integration: LLM → Database.
"""

import asyncio
import sys
from pathlib import Path

# Add backend directory to path so imports work from tests/
backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

from app.services.llm.llm_client import LLMClient
from app.services.evaluation.orchestrator import EvaluationOrchestrator
from app.core.database import SessionLocal
from app.models.database_models import Conversation, Evaluation, GuardrailResult
from datetime import datetime


async def test_integration():
    """Test LLM evaluation and database save."""
    
    print("="*60)
    print("INTEGRATION TEST")
    print("="*60)
    
    # Sample conversation
    conversation = """
Customer: I can't access my online banking.
Agent: I'd be happy to help. Can you verify the last 4 digits?
Customer: 5678
Agent: Thank you. I'm unlocking your account now.
    """
    
    # Step 1: Evaluate with orchestrator
    print("\n1. Running orchestrator...")
    llm_client = LLMClient(model="gpt-4o-mini")
    orchestrator = EvaluationOrchestrator(llm_client)
    
    result = await orchestrator.evaluate(conversation)
    
    print(f"   Overall score: {result['overall_score']}")
    print(f"   Compliance: {result['compliance_status']}")
    
    # Step 2: Save to database
    print("\n2. Saving to database...")
    db = SessionLocal()
    
    try:
        # Create conversation record
        conv = Conversation(
            agent_id="TEST001",
            customer_query="Customer: I can't access my online banking.",
            agent_response="Agent: I'd be happy to help...",
            timestamp=datetime.utcnow(),
            conversation_metadata={"test": True}  # ← CHANGED: metadata → conversation_metadata
        )
        db.add(conv)
        db.flush()
        
        # Create evaluation record
        evaluation = Evaluation(
            conversation_id=conv.id,
            overall_score=result["overall_score"],
            compliance_status=result["compliance_status"],
            evaluation_metadata=result["guardrails"]
        )
        db.add(evaluation)
        db.flush()
        
        # Create guardrail records
        for name, data in result["guardrails"].items():
            guardrail = GuardrailResult(
                evaluation_id=evaluation.id,
                guardrail_name=name,
                passed=data.get("passed", False),
                score=data.get("score", 0),
                severity=data.get("severity", "none"),
                violation_details=data
            )
            db.add(guardrail)
        
        db.commit()
        
        print(f"   ✓ Saved! Conversation ID: {conv.id}")
        
        # Step 3: Verify by reading back
        print("\n3. Verifying data...")
        saved_conv = db.query(Conversation).filter(Conversation.id == conv.id).first()
        saved_eval = db.query(Evaluation).filter(Evaluation.conversation_id == conv.id).first()
        
        print(f"   ✓ Conversation: {saved_conv.agent_id}")
        print(f"   ✓ Evaluation score: {saved_eval.overall_score}")
        print(f"   ✓ Guardrails saved: {db.query(GuardrailResult).filter(GuardrailResult.evaluation_id == saved_eval.id).count()}")
        
        print("\n✓ INTEGRATION TEST PASSED!")
        
    except Exception as e:
        print(f"\n✗ Test failed: {e}")
        db.rollback()
        raise
    
    finally:
        db.close()


if __name__ == "__main__":
    asyncio.run(test_integration())
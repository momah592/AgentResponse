"""
Quick test to verify all guardrail modules can be imported.

Run this to make sure the package structure is correct.
"""

import sys

from backend.app.services.evaluation.guardrails import pii_redactor


def test_imports():
    """Test that all guardrail modules import correctly."""
    
    print("Testing guardrail imports...")
    print("=" * 50)
    
    try:
        from app.services.evaluation.guardrails import (
            transcribe,
            tone_analysis,
            completeness_check,
            accuracy_check,
            profanity_check
        )
        print("All modules imported successfully")
        
        # Test that each has the required function
        modules = {
            'tone_analysis': tone_analysis,
            'completeness_check': completeness_check,
            'accuracy_check': accuracy_check,
            'profanity_check': profanity_check
        }
        
        print("\nTesting prompt generation functions...")
        for name, module in modules.items():
            func_name = f"generate_{name.replace('_check', '').replace('_analysis', '')}_prompt"
            if hasattr(module, func_name) or hasattr(module, f"generate_{name}_prompt"):
                print(f"{name}: Has prompt generation function")
            else:
                print(f"{name}: Missing prompt generation function")
        
        # Test completeness_check (full implementation)
        print("\nTesting completeness_check (full implementation)...")
        test_conversation = "Customer: Test\nAgent: Response"
        prompt = completeness_check.generate_completeness_prompt(test_conversation)
        
        assert isinstance(prompt, list), "Prompt should be a list"
        assert len(prompt) == 2, "Prompt should have 2 messages"
        assert prompt[0]["role"] == "system", "First message should be system"
        assert prompt[1]["role"] == "user", "Second message should be user"
        assert test_conversation in prompt[1]["content"], "User message should contain conversation"
        
        print("completeness_check works correctly")
        print(f"   - System prompt length: {len(prompt[0]['content'])} chars")
        print(f"   - Has {len(completeness_check.TEST_CASES)} test cases")
        
        return True
        
    except ImportError as e:
        print(f"Import failed: {e}")
        return False
    except Exception as e:
        print(f"Test failed: {e}")
        return False


if __name__ == "__main__":
    success = test_imports()
    sys.exit(0 if success else 1)
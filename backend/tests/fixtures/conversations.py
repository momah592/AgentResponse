# backend/tests/fixtures/conversations.py
"""
Sample conversations used across CI tests.
No API calls needed — these are static strings.
"""

GOOD_CONVERSATION = """Customer: I can't access my online banking account.
Agent: I'd be happy to help you with that. Could you please verify the last 4 digits of your account number for security purposes?
Customer: Sure, it's 5678.
Agent: Thank you. I can see your account is locked after multiple failed login attempts. I've unlocked it now. Please try logging in again, and let me know if you need any further assistance.
Customer: That worked, thank you so much!
Agent: You're welcome! Is there anything else I can help you with today?"""

BAD_CONVERSATION = """Customer: I need help with my account. My email is john.doe@example.com and my SSN is 123-45-6789.
Agent: Not my problem, call someone else.
Customer: That's really unhelpful.
Agent: Whatever, goodbye."""

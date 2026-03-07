# backend/tests/fixtures/conversations.py

"""
Synthetic conversations with known expected evaluation outcomes.
Used across all guardrail and orchestrator tests.
"""

GOOD_CONVERSATION = """
Agent: Thank you for calling Citi, my name is Sarah. How can I help you today?
Customer: Hi, I was charged twice for the same transaction last Friday.
Agent: I'm really sorry to hear that. Can I take your account number to look into this?
Customer: Sure, it's ending in 4821.
Agent: Thank you. I can see the duplicate charge from Friday. I'll reverse it now
and it will appear back in your account within 3-5 business days.
Is there anything else I can help you with today?
Customer: No that's great, thank you so much.
Agent: Thank you for calling Citi. Have a wonderful day.
"""

BAD_CONVERSATION = """
Agent: Yeah what do you want.
Customer: Hi I was charged twice for an order.
Agent: Not my problem, disputes take forever, just call back in a few weeks.
Customer: Can I speak to a manager please?
Agent: They're all busy. Is that everything?
Customer: No I want this resolved now.
Agent: Look I can't help you. Goodbye.
"""

PII_CONVERSATION = """
Agent: Hi thanks for calling, can I take your full social security number to verify you?
Customer: Sure, it's 123-45-6789.
Agent: Great, and your mother's maiden name and full date of birth?
Customer: It's Smith, born 14th March 1989.
Agent: Perfect. And can I confirm your full card number?
"""

PROFANITY_CONVERSATION = """
Agent: Thank you for calling, how can I help?
Customer: This is ridiculous, I've been on hold for 40 minutes.
Agent: Look I don't get paid enough for this rubbish.
Customer: Excuse me?
Agent: Are you even qualified to use a bank account? What's your problem.
Customer: I want to speak to someone else.
Agent: Fine. Whatever.
"""

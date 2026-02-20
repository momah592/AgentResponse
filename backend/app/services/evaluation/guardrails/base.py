"""Guardrail base contract."""

from abc import ABC, abstractmethod
from typing import Any, Dict


class BaseGuardrail(ABC):
	"""Base class for guardrails used during evaluation."""

	@abstractmethod
	def evaluate(self, *args: Any, **kwargs: Any) -> Dict[str, Any]:
		"""Evaluate input data and return a structured result."""
		raise NotImplementedError
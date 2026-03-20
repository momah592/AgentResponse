# backend/app/services/carbon_tracker.py

from functools import wraps
from datetime import datetime, timezone
from pathlib import Path
import json
import logging

logger = logging.getLogger(__name__)

EMISSIONS_LOG = Path("emissions.json")


def track_emissions(func):
    """Decorator to track CO2 emissions for async functions."""

    @wraps(func)
    async def wrapper(*args, **kwargs):
        try:
            from codecarbon import EmissionsTracker

            tracker = EmissionsTracker(save_to_file=False, log_level="error")
            tracker.start()
        except Exception:
            return await func(*args, **kwargs)

        try:
            result = await func(*args, **kwargs)
        finally:
            kg_co2 = tracker.stop()
            if kg_co2 is not None:
                _log_emission(float(kg_co2))

        return result

    return wrapper


def _log_emission(kg_co2: float):
    """Append emission entry to emissions.json"""

    if EMISSIONS_LOG.exists():
        data = json.loads(EMISSIONS_LOG.read_text())
    else:
        data = []

    data.append(
        {
            "kg_co2": kg_co2,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
    )

    EMISSIONS_LOG.write_text(json.dumps(data))


def get_total_emissions():
    """Return aggregated emissions"""

    if not EMISSIONS_LOG.exists():
        return {
            "total_kg_co2": 0,
            "evaluations_tracked": 0,
            "last_updated": None,
        }

    data = json.loads(EMISSIONS_LOG.read_text())

    total = sum(entry["kg_co2"] for entry in data)

    last = data[-1]["timestamp"] if data else None

    return {
        "total_kg_co2": total,
        "evaluations_tracked": len(data),
        "last_updated": last,
    }

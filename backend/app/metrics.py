"""In-memory API latency tracking.

A bounded ring of the most recent request durations, recorded by the timing
middleware in main.py. This is live operational telemetry, not persisted — it
covers requests since the process started (up to MAX_SAMPLES) and resets on
restart, which is the right behaviour for "how is the API responding right now".

Real measured server-side handling time, in milliseconds — nothing modelled.
"""

import threading
from collections import deque

MAX_SAMPLES = 2000

# (duration_ms) for recent requests. A deque with maxlen drops the oldest for
# free. Guarded by a lock because the ASGI server may handle requests on
# multiple threads.
_samples: deque[float] = deque(maxlen=MAX_SAMPLES)
_lock = threading.Lock()
_total_requests = 0


def record(duration_ms: float) -> None:
    global _total_requests
    with _lock:
        _samples.append(duration_ms)
        _total_requests += 1


def _percentile(sorted_values: list[float], pct: float) -> float:
    if not sorted_values:
        return 0.0
    # Nearest-rank percentile — exact, no interpolation games.
    k = max(0, min(len(sorted_values) - 1, round(pct / 100 * (len(sorted_values) - 1))))
    return sorted_values[k]


def summary() -> dict:
    """p50/p95/avg over the retained window, plus lifetime request count."""
    with _lock:
        values = sorted(_samples)
        total = _total_requests
    if not values:
        return {"samples": 0, "total_requests": total, "avg_ms": 0.0, "p50_ms": 0.0, "p95_ms": 0.0}
    return {
        "samples": len(values),
        "total_requests": total,
        "avg_ms": round(sum(values) / len(values), 1),
        "p50_ms": round(_percentile(values, 50), 1),
        "p95_ms": round(_percentile(values, 95), 1),
    }

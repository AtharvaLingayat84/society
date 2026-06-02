"""Utility helpers for simulation."""

from __future__ import annotations

from typing import Iterable


def clamp(value: float, min_value: float, max_value: float) -> float:
    """Clamp a value within bounds."""
    return max(min_value, min(max_value, value))


def gini(values: Iterable[float]) -> float:
    """Compute the Gini coefficient for a list of non-negative values."""
    sorted_values = sorted(v for v in values if v >= 0)
    n = len(sorted_values)
    if n == 0:
        return 0.0
    cumulative = 0.0
    weighted_sum = 0.0
    for i, value in enumerate(sorted_values, start=1):
        cumulative += value
        weighted_sum += i * value
    if cumulative == 0:
        return 0.0
    return (2 * weighted_sum) / (n * cumulative) - (n + 1) / n

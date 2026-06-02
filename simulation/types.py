"""Shared simulation domain types."""

from enum import Enum


class Philosophy(str, Enum):
    STOIC = "Stoic"
    ALTRUIST = "Altruist"
    OPPORTUNIST = "Opportunist"
    NIHILIST = "Nihilist"
    RISK_TAKER = "Risk Taker"
    CONFORMIST = "Conformist"

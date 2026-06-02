"""Pydantic schemas for API and WebSocket payloads."""

from __future__ import annotations

from enum import Enum
from typing import Literal

from pydantic import BaseModel, Field

from simulation.types import Philosophy

class PhilosophyDistribution(BaseModel):
    stoic: int = Field(20, ge=0, le=100)
    altruist: int = Field(20, ge=0, le=100)
    opportunist: int = Field(15, ge=0, le=100)
    nihilist: int = Field(10, ge=0, le=100)
    riskTaker: int = Field(20, ge=0, le=100)
    conformist: int = Field(15, ge=0, le=100)


class SimulationConfig(BaseModel):
    populationSize: int = Field(300, ge=50, le=1000)
    foodAbundance: int = Field(50, ge=0, le=100)
    disasterFrequency: int = Field(30, ge=0, le=100)
    trustLevel: int = Field(50, ge=0, le=100)
    punishmentSeverity: int = Field(50, ge=0, le=100)
    resourceRegeneration: int = Field(50, ge=0, le=100)
    wealthInequality: int = Field(30, ge=0, le=100)
    socialInfluenceStrength: int = Field(50, ge=0, le=100)
    cooperationReward: int = Field(50, ge=0, le=100)
    riskReward: int = Field(50, ge=0, le=100)
    agentMemory: int = Field(70, ge=0, le=100)
    philosophyDistribution: PhilosophyDistribution = PhilosophyDistribution()
    maxDays: int = Field(365, ge=10, le=10000)
    gridWidth: int = Field(60, ge=20, le=200)
    gridHeight: int = Field(40, ge=20, le=200)
    tickDelayMs: int = Field(200, ge=0, le=2000)
    emitEvery: int = Field(1, ge=1, le=10)
    networkSampleSize: int = Field(200, ge=25, le=500)
    seed: int | None = None


class SimulationStatus(str, Enum):
    IDLE = "idle"
    RUNNING = "running"
    PAUSED = "paused"
    FINISHED = "finished"


class SummaryStats(BaseModel):
    day: int
    population: int
    resourceLevel: float
    globalHappiness: float
    conflictRate: float
    cooperationRate: float


class Histogram(BaseModel):
    bins: list[float]
    counts: list[int]


class MetricsSnapshot(BaseModel):
    day: int
    population: int
    philosophyCounts: dict[Philosophy, int]
    resourceLevel: float
    globalHappiness: float
    conflictRate: float
    cooperationRate: float
    giniCoefficient: float
    networkConnectivity: float
    dominantPhilosophy: Philosophy
    wealthHistogram: Histogram
    happinessHistogram: Histogram
    trustHistogram: Histogram


class AgentSnapshot(BaseModel):
    id: int
    x: int
    y: int
    philosophy: Philosophy
    health: float
    energy: float
    wealth: float
    happiness: float


class NetworkNode(BaseModel):
    id: int
    philosophy: Philosophy


class NetworkLink(BaseModel):
    source: int
    target: int
    kind: Literal["friendship", "alliance", "enemy", "trade", "family"]


class NetworkSnapshot(BaseModel):
    nodes: list[NetworkNode]
    links: list[NetworkLink]


class WorldEvent(BaseModel):
    day: int
    title: str
    description: str
    impact: str | None = None


class TickPayload(BaseModel):
    status: SimulationStatus
    summary: SummaryStats
    agents: list[AgentSnapshot]
    metrics: MetricsSnapshot
    network: NetworkSnapshot


class TickMessage(BaseModel):
    type: Literal["tick"]
    payload: TickPayload


class EventMessage(BaseModel):
    type: Literal["event"]
    payload: WorldEvent


class StatusMessage(BaseModel):
    type: Literal["status"]
    payload: SimulationStatus


class ResultsSummary(BaseModel):
    winnerPhilosophy: Philosophy
    survivalPercentages: dict[Philosophy, float]
    averageWealth: float
    averageHappiness: float
    averageTrust: float
    conflictRate: float
    cooperationRate: float
    populationHistory: list[int]
    wealthHistory: list[float]
    networkHistory: list[float]


class ExperimentPreset(BaseModel):
    id: str
    name: str
    config: SimulationConfig


class ExperimentCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=60)
    config: SimulationConfig

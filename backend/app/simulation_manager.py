"""Simulation lifecycle manager."""

from __future__ import annotations

import asyncio
import json
import uuid
from typing import Any

import numpy as np

from backend.app.schemas import (
    AgentSnapshot,
    ExperimentPreset,
    Histogram,
    MetricsSnapshot,
    NetworkLink,
    NetworkNode,
    NetworkSnapshot,
    ResultsSummary,
    SimulationConfig,
    SimulationStatus,
    SummaryStats,
    TickMessage,
    TickPayload,
    WorldEvent,
)
from backend.app.websocket_manager import WebSocketManager
from simulation.model import SocietyModel
from simulation.types import Philosophy
from simulation.utils import gini


class SimulationManager:
    """Orchestrates simulation state and streaming updates."""

    def __init__(self, websocket_manager: WebSocketManager) -> None:
        self.websocket_manager = websocket_manager
        self.config = SimulationConfig()
        self.model: SocietyModel | None = None
        self.status = SimulationStatus.IDLE
        self.history: dict[str, Any] = {}
        self.results: ResultsSummary | None = None
        self.events: list[WorldEvent] = []
        self.presets: dict[str, ExperimentPreset] = {}
        self._task: asyncio.Task | None = None
        self._lock = asyncio.Lock()
        self._pause_event = asyncio.Event()
        self._pause_event.set()

    def _reset_history(self) -> None:
        self.history = {
            "days": [],
            "population": [],
            "wealth": [],
            "network": [],
            "gini": [],
            "resource": [],
            "conflict": [],
            "cooperation": [],
            "philosophy": {philosophy: [] for philosophy in Philosophy},
        }
        self.events = []

    def _create_model(self) -> None:
        self.model = SocietyModel(self.config, seed=self.config.seed)
        self._reset_history()
        self.results = None

    async def set_config(self, config: SimulationConfig) -> None:
        async with self._lock:
            self.config = config
            if self.model is None or self.status == SimulationStatus.IDLE:
                self._create_model()
            else:
                self.model.config = config

    async def start(self) -> None:
        async with self._lock:
            if self.model is None or self.status in {SimulationStatus.IDLE, SimulationStatus.FINISHED}:
                self._create_model()
            if self.status == SimulationStatus.RUNNING:
                return
            self.status = SimulationStatus.RUNNING
            self._pause_event.set()
            if self._task is None or self._task.done():
                self._task = asyncio.create_task(self._run_loop())

    async def pause(self) -> None:
        async with self._lock:
            if self.status != SimulationStatus.RUNNING:
                return
            self.status = SimulationStatus.PAUSED
            self._pause_event.clear()

    async def resume(self) -> None:
        async with self._lock:
            if self.status != SimulationStatus.PAUSED:
                return
            self.status = SimulationStatus.RUNNING
            self._pause_event.set()

    async def reset(self) -> None:
        async with self._lock:
            self.status = SimulationStatus.IDLE
            self._pause_event.set()
            self._create_model()
            await self._broadcast_status()

    async def randomize(self) -> None:
        async with self._lock:
            self.config.seed = np.random.randint(0, 1_000_000)
            self.status = SimulationStatus.IDLE
            self._pause_event.set()
            self._create_model()
            await self._broadcast_status()

    async def _run_loop(self) -> None:
        loop = asyncio.get_running_loop()
        while True:
            await self._pause_event.wait()
            async with self._lock:
                if self.status != SimulationStatus.RUNNING or self.model is None:
                    break
                await loop.run_in_executor(None, self.model.step)
                self._capture_history()
                await self._emit_tick()
                if self.model.latest_event:
                    await self._emit_event(self.model.latest_event)
                if self.model.should_stop():
                    self.status = SimulationStatus.FINISHED
                    self.results = self._build_results()
                    await self._broadcast_status()
                    break
                delay = self.config.tickDelayMs / 1000
            await asyncio.sleep(delay)

    async def _emit_tick(self) -> None:
        if self.model is None:
            return
        message = TickMessage(
            type="tick",
            payload=TickPayload(
                status=self.status,
                summary=self._summary_stats(),
                agents=[AgentSnapshot(**agent) for agent in self.model.snapshot_agents()],
                metrics=self._metrics_snapshot(),
                network=self._network_snapshot(),
            ),
        )
        await self.websocket_manager.broadcast(message.model_dump())

    async def _emit_event(self, event: WorldEvent) -> None:
        wrapped = {
            "type": "event",
            "payload": {
                "day": self.model.day if self.model else 0,
                "title": event.title,
                "description": event.description,
                "impact": event.impact,
            },
        }
        self.events.insert(0, WorldEvent(day=wrapped["payload"]["day"], **wrapped["payload"]))
        self.events = self.events[:200]
        await self.websocket_manager.broadcast(wrapped)

    async def _broadcast_status(self) -> None:
        await self.websocket_manager.broadcast({"type": "status", "payload": self.status.value})

    def _summary_stats(self) -> SummaryStats:
        if self.model is None:
            return SummaryStats(
                day=0,
                population=0,
                resourceLevel=0,
                globalHappiness=0,
                conflictRate=0,
                cooperationRate=0,
            )
        return SummaryStats(
            day=self.model.day,
            population=len(self.model.schedule.agents),
            resourceLevel=self.model.total_resources(),
            globalHappiness=self.model.average_happiness(),
            conflictRate=self.model.conflict_rate(),
            cooperationRate=self.model.cooperation_rate(),
        )

    def _metrics_snapshot(self) -> MetricsSnapshot:
        if self.model is None:
            empty_hist = Histogram(bins=[], counts=[])
            return MetricsSnapshot(
                day=0,
                population=0,
                philosophyCounts={philosophy: 0 for philosophy in Philosophy},
                resourceLevel=0,
                globalHappiness=0,
                conflictRate=0,
                cooperationRate=0,
                giniCoefficient=0,
                networkConnectivity=0,
                dominantPhilosophy=Philosophy.STOIC,
                wealthHistogram=empty_hist,
                happinessHistogram=empty_hist,
                trustHistogram=empty_hist,
            )
        
        agents = self.model.schedule.agents
        wealths = [agent.wealth for agent in agents]
        happiness = [agent.happiness for agent in agents]
        trust = [agent.trust for agent in agents]
        
        # Calculate gini once
        gini_coeff = gini(wealths)
        
        return MetricsSnapshot(
            day=self.model.day,
            population=len(agents),
            philosophyCounts=self.model.philosophy_counts(),
            resourceLevel=self.model.total_resources(),
            globalHappiness=self.model.average_happiness(),
            conflictRate=self.model.conflict_rate(),
            cooperationRate=self.model.cooperation_rate(),
            giniCoefficient=gini_coeff,
            networkConnectivity=self.model.network_connectivity(),
            dominantPhilosophy=self.model.dominant_philosophy(),
            wealthHistogram=self._histogram(wealths, bins=10),
            happinessHistogram=self._histogram(happiness, bins=10, value_range=(0, 100)),
            trustHistogram=self._histogram(trust, bins=10, value_range=(0, 100)),
        )

    def _histogram(self, values: list[float], bins: int, value_range: tuple[float, float] | None = None) -> Histogram:
        if not values:
            return Histogram(bins=[], counts=[])
        if value_range is None:
            min_val = min(values)
            max_val = max(values)
            if min_val == max_val:
                max_val = min_val + 1
            value_range = (min_val, max_val)
        counts, edges = np.histogram(values, bins=bins, range=value_range)
        return Histogram(bins=[float(edge) for edge in edges], counts=[int(count) for count in counts])

    def _network_snapshot(self) -> NetworkSnapshot:
        if self.model is None:
            return NetworkSnapshot(nodes=[], links=[])
        nodes = list(self.model.social_graph.nodes(data=True))
        self.model.random.shuffle(nodes)
        nodes = nodes[: self.config.networkSampleSize]
        node_ids = {node_id for node_id, _ in nodes}
        links = [
            (source, target, data)
            for source, target, data in self.model.social_graph.edges(data=True)
            if source in node_ids and target in node_ids
        ]
        return NetworkSnapshot(
            nodes=[NetworkNode(id=node_id, philosophy=Philosophy(data["philosophy"])) for node_id, data in nodes],
            links=[
                NetworkLink(source=source, target=target, kind=data.get("kind", "friendship"))
                for source, target, data in links
            ],
        )

    def _capture_history(self) -> None:
        if self.model is None:
            return
        
        counts = self.model.philosophy_counts()
        self.history["days"].append(self.model.day)
        self.history["population"].append(len(self.model.schedule.agents))
        self.history["wealth"].append(self.model.average_wealth())
        self.history["network"].append(self.model.network_connectivity())
        
        # Calculate wealth list once for multiple uses if needed
        wealths = [agent.wealth for agent in self.model.schedule.agents]
        self.history["gini"].append(gini(wealths))
        
        self.history["resource"].append(self.model.total_resources())
        self.history["conflict"].append(self.model.conflict_rate())
        self.history["cooperation"].append(self.model.cooperation_rate())
        for philosophy, value in counts.items():
            self.history["philosophy"][philosophy].append(value)
            
        # Limit history to prevent memory bloat (keep last 2000 ticks)
        max_history = 2000
        if len(self.history["days"]) > max_history:
            self.history["days"] = self.history["days"][-max_history:]
            self.history["population"] = self.history["population"][-max_history:]
            self.history["wealth"] = self.history["wealth"][-max_history:]
            self.history["network"] = self.history["network"][-max_history:]
            self.history["gini"] = self.history["gini"][-max_history:]
            self.history["resource"] = self.history["resource"][-max_history:]
            self.history["conflict"] = self.history["conflict"][-max_history:]
            self.history["cooperation"] = self.history["cooperation"][-max_history:]
            for philosophy in self.history["philosophy"]:
                self.history["philosophy"][philosophy] = self.history["philosophy"][philosophy][-max_history:]

    def _build_results(self) -> ResultsSummary:
        if self.model is None:
            return ResultsSummary(
                winnerPhilosophy=Philosophy.STOIC,
                survivalPercentages={philosophy: 0.0 for philosophy in Philosophy},
                averageWealth=0,
                averageHappiness=0,
                averageTrust=0,
                conflictRate=0,
                cooperationRate=0,
                populationHistory=[],
                wealthHistory=[],
                networkHistory=[],
            )
        counts = self.model.philosophy_counts()
        population = max(1, len(self.model.schedule.agents))
        survival = {philosophy: (count / population) * 100 for philosophy, count in counts.items()}
        return ResultsSummary(
            winnerPhilosophy=self.model.dominant_philosophy(),
            survivalPercentages=survival,
            averageWealth=self.model.average_wealth(),
            averageHappiness=self.model.average_happiness(),
            averageTrust=self.model.average_trust(),
            conflictRate=self.model.conflict_rate(),
            cooperationRate=self.model.cooperation_rate(),
            populationHistory=self.history.get("population", []),
            wealthHistory=self.history.get("wealth", []),
            networkHistory=self.history.get("network", []),
        )

    def export_json(self) -> str:
        payload = {
            "config": self.config.model_dump(),
            "history": {
                "days": self.history.get("days", []),
                "population": self.history.get("population", []),
                "wealth": self.history.get("wealth", []),
                "network": self.history.get("network", []),
                "gini": self.history.get("gini", []),
                "resource": self.history.get("resource", []),
                "conflict": self.history.get("conflict", []),
                "cooperation": self.history.get("cooperation", []),
                "philosophy": {
                    philosophy.value: values for philosophy, values in self.history.get("philosophy", {}).items()
                },
            },
            "results": self.results.model_dump() if self.results else None,
        }
        return json.dumps(payload, indent=2)

    def export_csv(self) -> str:
        rows = [
            "day,population,avg_wealth,network,gini,resource,conflict,cooperation",
        ]
        for idx, day in enumerate(self.history.get("days", [])):
            rows.append(
                ",".join(
                    [
                        str(day),
                        str(self.history["population"][idx]),
                        str(self.history["wealth"][idx]),
                        str(self.history["network"][idx]),
                        str(self.history["gini"][idx]),
                        str(self.history["resource"][idx]),
                        str(self.history["conflict"][idx]),
                        str(self.history["cooperation"][idx]),
                    ]
                )
            )
        return "\n".join(rows)

    def list_presets(self) -> list[ExperimentPreset]:
        return list(self.presets.values())

    def save_preset(self, name: str, config: SimulationConfig) -> ExperimentPreset:
        preset_id = str(uuid.uuid4())
        preset = ExperimentPreset(id=preset_id, name=name, config=config)
        self.presets[preset_id] = preset
        return preset

    def delete_preset(self, preset_id: str) -> None:
        self.presets.pop(preset_id, None)

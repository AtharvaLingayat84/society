"""Mesa model for the Philosophy Sandbox simulation."""

from __future__ import annotations

import math
import random
from typing import Iterable

import numpy as np
import networkx as nx
from mesa import Model
from mesa.space import MultiGrid
from mesa.time import RandomActivation

from simulation.agent import PhilosophyAgent
from simulation.events import EventEngine, WorldEvent
from simulation.types import Philosophy
from simulation.utils import clamp


class SocietyModel(Model):
    """Core Mesa model for the artificial society."""

    def __init__(self, config, seed: int | None = None) -> None:
        super().__init__()
        self.config = config
        self.random = random.Random(seed)
        self.grid = MultiGrid(config.gridWidth, config.gridHeight, torus=True)
        self.schedule = RandomActivation(self)
        self.resource_grid = np.random.uniform(
            0.0,
            max(1.0, config.foodAbundance / 2),
            size=(config.gridWidth, config.gridHeight),
        )
        self.event_engine = EventEngine()
        self.social_graph = nx.Graph()
        self.day = 0
        self.cooperation_events = 0
        self.conflict_events = 0
        self.latest_event: WorldEvent | None = None
        self.action_weights = self._build_action_weights()
        self._to_remove: list[PhilosophyAgent] = []
        self._to_add: list[PhilosophyAgent] = []

        # Caching for performance
        self._philosophy_counts_cache: dict[Philosophy, int] = {p: 0 for p in Philosophy}
        self._summary_cache: dict[str, float] = {}

        self._spawn_initial_agents()

    def _spawn_initial_agents(self) -> None:
        distribution = self._philosophy_counts(self.config.populationSize)
        wealth_values = self._initial_wealth(self.config.populationSize)
        wealth_iter = iter(wealth_values)
        agent_id = 0
        for philosophy, count in distribution.items():
            for _ in range(count):
                agent = PhilosophyAgent(
                    unique_id=agent_id,
                    model=self,
                    philosophy=philosophy,
                    initial_wealth=next(wealth_iter),
                    initial_trust=self._initial_trust(),
                )
                x = self.random.randrange(self.grid.width)
                y = self.random.randrange(self.grid.height)
                self.grid.place_agent(agent, (x, y))
                self.schedule.add(agent)
                self.social_graph.add_node(agent.unique_id, philosophy=philosophy.value)
                self._philosophy_counts_cache[philosophy] += 1
                agent_id += 1

    def _philosophy_counts(self, population: int) -> dict[Philosophy, int]:
        dist = self.config.philosophyDistribution
        raw = {
            Philosophy.STOIC: dist.stoic,
            Philosophy.ALTRUIST: dist.altruist,
            Philosophy.OPPORTUNIST: dist.opportunist,
            Philosophy.NIHILIST: dist.nihilist,
            Philosophy.RISK_TAKER: dist.riskTaker,
            Philosophy.CONFORMIST: dist.conformist,
        }
        total = sum(raw.values())
        if total == 0:
            return {philosophy: 0 for philosophy in raw}
        counts = {philosophy: int(population * value / total) for philosophy, value in raw.items()}
        remainder = population - sum(counts.values())
        for philosophy in list(raw.keys())[:remainder]:
            counts[philosophy] += 1
        return counts

    def _initial_wealth(self, population: int) -> Iterable[float]:
        inequality = self.config.wealthInequality / 100
        sigma = 0.4 + inequality * 1.2
        values = np.random.lognormal(mean=3.2, sigma=sigma, size=population)
        return [float(v) for v in values]

    def _initial_trust(self) -> float:
        baseline = self.config.trustLevel
        jitter = self.random.uniform(-10.0, 10.0)
        return clamp(baseline + jitter, 0.0, 100.0)

    def _build_action_weights(self) -> dict[Philosophy, dict[str, float]]:
        coop = self.config.cooperationReward / 100
        risk = self.config.riskReward / 100
        influence = self.config.socialInfluenceStrength / 100
        return {
            Philosophy.STOIC: {
                "gather": 3.5,
                "save": 3.0,
                "trade": 1.5 + coop,
                "move": 1.0,
                "reproduce": 0.6,
            },
            Philosophy.ALTRUIST: {
                "share": 3.5 + coop,
                "trade": 2.0 + coop,
                "gather": 1.5,
                "move": 1.0,
                "reproduce": 0.6,
                "convert": 0.8 + influence,
            },
            Philosophy.OPPORTUNIST: {
                "steal": 2.5 + risk,
                "trade": 1.8,
                "gather": 1.2,
                "attack": 1.2 + risk,
                "invest": 1.6 + risk,
                "move": 1.0,
            },
            Philosophy.NIHILIST: {
                "move": 2.0,
                "attack": 1.5 + risk,
                "explore": 1.5,
                "gather": 1.0,
                "steal": 1.0 + risk,
                "invest": 1.0,
            },
            Philosophy.RISK_TAKER: {
                "explore": 2.5 + risk,
                "invest": 2.0 + risk,
                "attack": 1.5 + risk,
                "gather": 1.2,
                "reproduce": 0.8,
            },
            Philosophy.CONFORMIST: {
                "move": 1.5,
                "gather": 1.5,
                "trade": 1.2 + coop,
                "share": 1.2 + coop,
                "convert": 1.0 + influence,
                "save": 1.0,
            },
        }

    def step(self) -> None:
        self.cooperation_events = 0
        self.conflict_events = 0
        self.latest_event = self.event_engine.maybe_trigger(self)
        self.schedule.step()
        self._process_removals()
        self._process_additions()
        self._regenerate_resources()
        self._update_summary_cache()
        self.day += 1

    def _update_summary_cache(self) -> None:
        """Calculate and cache summary statistics once per step."""
        agents = self.schedule.agents
        if not agents:
            self._summary_cache = {
                "avg_happiness": 0.0,
                "avg_trust": 0.0,
                "avg_wealth": 0.0,
                "total_resources": float(np.sum(self.resource_grid)),
            }
            return

        # Single pass over agents for multiple statistics
        happiness_sum = 0.0
        trust_sum = 0.0
        wealth_sum = 0.0
        for agent in agents:
            happiness_sum += agent.happiness
            trust_sum += agent.trust
            wealth_sum += agent.wealth

        count = len(agents)
        self._summary_cache = {
            "avg_happiness": happiness_sum / count,
            "avg_trust": trust_sum / count,
            "avg_wealth": wealth_sum / count,
            "total_resources": float(np.sum(self.resource_grid)),
        }

    def _regenerate_resources(self) -> None:
        regen = self.config.resourceRegeneration / 100
        self.resource_grid = np.clip(self.resource_grid + regen, 0.0, 100.0)

    def flag_for_removal(self, agent: PhilosophyAgent) -> None:
        if agent not in self._to_remove:
            self._to_remove.append(agent)

    def spawn_offspring(self, parent: PhilosophyAgent, child_wealth: float = 10.0) -> None:
        if len(self.schedule.agents) >= 2000:
            return
        agent_id = max((agent.unique_id for agent in self.schedule.agents), default=0) + 1
        child = PhilosophyAgent(
            unique_id=agent_id,
            model=self,
            philosophy=parent.philosophy,
            initial_wealth=child_wealth,
            initial_trust=parent.trust,
        )
        x = self.random.randrange(self.grid.width)
        y = self.random.randrange(self.grid.height)
        self.grid.place_agent(child, (x, y))
        self._to_add.append(child)
        self.record_relationship(parent, child, "family")

    def _process_removals(self) -> None:
        for agent in self._to_remove:
            if agent in self.schedule.agents:
                self._philosophy_counts_cache[agent.philosophy] -= 1
                self.grid.remove_agent(agent)
                self.schedule.remove(agent)
                if self.social_graph.has_node(agent.unique_id):
                    self.social_graph.remove_node(agent.unique_id)
        self._to_remove.clear()

    def _process_additions(self) -> None:
        for agent in self._to_add:
            self._philosophy_counts_cache[agent.philosophy] += 1
            self.schedule.add(agent)
            self.social_graph.add_node(agent.unique_id, philosophy=agent.philosophy.value)
        self._to_add.clear()

    def record_cooperation(self) -> None:
        self.cooperation_events += 1

    def record_conflict(self) -> None:
        self.conflict_events += 1

    def record_relationship(self, agent_a: PhilosophyAgent, agent_b: PhilosophyAgent, kind: str) -> None:
        self.social_graph.add_edge(agent_a.unique_id, agent_b.unique_id, kind=kind)

    def philosophy_counts(self) -> dict[Philosophy, int]:
        return self._philosophy_counts_cache.copy()

    def total_resources(self) -> float:
        return self._summary_cache.get("total_resources", 0.0)

    def average_happiness(self) -> float:
        return self._summary_cache.get("avg_happiness", 0.0)

    def average_trust(self) -> float:
        return self._summary_cache.get("avg_trust", 0.0)

    def average_wealth(self) -> float:
        return self._summary_cache.get("avg_wealth", 0.0)

    def conflict_rate(self) -> float:
        population = max(1, len(self.schedule.agents))
        return self.conflict_events / population

    def cooperation_rate(self) -> float:
        population = max(1, len(self.schedule.agents))
        return self.cooperation_events / population

    def network_connectivity(self) -> float:
        nodes = self.social_graph.number_of_nodes()
        edges = self.social_graph.number_of_edges()
        if nodes == 0:
            return 0.0
        return float((2 * edges) / nodes)

    def dominant_philosophy(self) -> Philosophy:
        counts = self.philosophy_counts()
        return max(counts.items(), key=lambda item: item[1])[0]

    def should_stop(self) -> bool:
        if self.day >= self.config.maxDays:
            return True
        return len(self.schedule.agents) == 0

    def snapshot_agents(self):
        return [
            {
                "id": agent.unique_id,
                "x": agent.pos[0],
                "y": agent.pos[1],
                "philosophy": agent.philosophy,
                "health": agent.health,
                "energy": agent.energy,
                "wealth": agent.wealth,
                "happiness": agent.happiness,
            }
            for agent in self.schedule.agents
        ]

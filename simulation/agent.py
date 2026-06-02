"""Agent behaviors for the society simulation."""

from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING

from mesa import Agent

from simulation.types import Philosophy
from simulation.utils import clamp

if TYPE_CHECKING:
    from simulation.model import SocietyModel


@dataclass
class InteractionMemory:
    trust_delta: float = 0.0
    last_action: str = "neutral"


class PhilosophyAgent(Agent):
    """Autonomous agent with a guiding philosophy."""

    def __init__(
        self,
        unique_id: int,
        model: "SocietyModel",
        philosophy: Philosophy,
        initial_wealth: float,
        initial_trust: float,
    ) -> None:
        super().__init__(unique_id, model)
        self.philosophy = philosophy
        self.age = 0
        self.health = 100.0
        self.energy = 100.0
        self.wealth = initial_wealth
        self.food = 50.0
        self.happiness = 50.0
        self.trust = initial_trust
        self.reputation = 50.0
        self.memory: dict[int, InteractionMemory] = {}
        
        # Pre-bind actions for performance
        self._action_map = {
            "move": self.move,
            "explore": self.explore,
            "gather": self.gather,
            "trade": self.trade,
            "share": self.share,
            "steal": self.steal,
            "attack": self.attack,
            "save": self.save,
            "invest": self.invest,
            "reproduce": self.reproduce,
            "convert": self.convert,
        }

    @property
    def rng(self):
        return self.model.random

    def step(self) -> None:
        self.age += 1
        
        # Philosophy-based decay adjustment
        decay_multiplier = 1.0
        if self.philosophy == Philosophy.STOIC:
            decay_multiplier = 0.8  # Stoics are more resilient
        elif self.philosophy == Philosophy.RISK_TAKER:
            decay_multiplier = 1.2  # Risk takers burn out faster
            
        self.energy -= 1.0 * decay_multiplier
        self.food = clamp(self.food - 0.5 * decay_multiplier, 0.0, 200.0)
        
        if self.energy <= 0 or self.health <= 0:
            self.model.flag_for_removal(self)
            return

        action_name = self.choose_action_name()
        action = self._action_map.get(action_name)
        if action:
            action()
            
        self.update_happiness()

    def choose_action_name(self) -> str:
        weights = self.model.action_weights[self.philosophy]
        actions = list(weights.keys())
        probabilities = list(weights.values())
        return self.rng.choices(actions, probabilities, k=1)[0]

    def neighbors(self):
        return self.model.grid.get_neighbors(self.pos, moore=True, include_center=False)

    def random_neighbor(self):
        neighbors = self.neighbors()
        return self.rng.choice(neighbors) if neighbors else None

    def move(self) -> None:
        possible_steps = self.model.grid.get_neighborhood(self.pos, moore=True, include_center=False)
        if not possible_steps:
            return
        new_pos = self.rng.choice(possible_steps)
        self.model.grid.move_agent(self, new_pos)
        self.energy = clamp(self.energy - 0.5, 0.0, 100.0)

    def explore(self) -> None:
        possible_steps = self.model.grid.get_neighborhood(self.pos, moore=True, include_center=False, radius=2)
        if not possible_steps:
            return
        new_pos = self.rng.choice(possible_steps)
        self.model.grid.move_agent(self, new_pos)
        self.energy = clamp(self.energy - 1.5, 0.0, 100.0)

    def gather(self) -> None:
        x, y = self.pos
        harvested = min(5.0, self.model.resource_grid[x, y])
        self.model.resource_grid[x, y] -= harvested
        self.food = clamp(self.food + harvested, 0.0, 200.0)
        self.energy = clamp(self.energy + harvested * 0.4, 0.0, 100.0)

    def trade(self) -> None:
        neighbor = self.random_neighbor()
        if neighbor is None:
            return
        exchange = min(self.wealth, 3.0)
        self.wealth -= exchange
        neighbor.wealth += exchange
        self.model.record_cooperation()
        self.model.record_relationship(self, neighbor, "trade")
        self.update_memory(neighbor.unique_id, trust_delta=2.0, action="trade")

    def share(self) -> None:
        neighbor = self.random_neighbor()
        if neighbor is None:
            return
        share_amount = min(self.food, 4.0)
        self.food -= share_amount
        neighbor.food += share_amount
        self.model.record_cooperation()
        self.model.record_relationship(self, neighbor, "friendship")
        self.update_memory(neighbor.unique_id, trust_delta=4.0, action="share")

    def steal(self) -> None:
        neighbor = self.random_neighbor()
        if neighbor is None:
            return
        stolen = min(neighbor.wealth, 4.0)
        neighbor.wealth -= stolen
        self.wealth += stolen
        neighbor.trust = clamp(neighbor.trust - 5.0, 0.0, 100.0)
        self.model.record_conflict()
        self.model.record_relationship(self, neighbor, "enemy")
        self.update_memory(neighbor.unique_id, trust_delta=-4.0, action="steal")

    def attack(self) -> None:
        neighbor = self.random_neighbor()
        if neighbor is None:
            return
        damage = 8.0
        neighbor.health = clamp(neighbor.health - damage, 0.0, 100.0)
        self.model.record_conflict()
        self.model.record_relationship(self, neighbor, "enemy")
        self.update_memory(neighbor.unique_id, trust_delta=-8.0, action="attack")
        if neighbor.health <= 0:
            self.wealth += neighbor.wealth * 0.5
            self.model.flag_for_removal(neighbor)

    def save(self) -> None:
        self.wealth += 1.0
        self.energy = clamp(self.energy + 0.5, 0.0, 100.0)

    def invest(self) -> None:
        risk = self.model.config.riskReward / 100
        outcome = self.rng.random()
        if outcome < risk:
            self.wealth += 5.0
        else:
            self.wealth = max(0.0, self.wealth - 3.0)

    def reproduce(self) -> None:
        if self.energy < 70 or self.wealth < 40:
            return
        if self.rng.random() > 0.2:
            return
        self.energy = clamp(self.energy - 20.0, 0.0, 100.0)
        child_wealth = self.wealth * 0.2
        self.wealth = clamp(self.wealth - child_wealth, 0.0, 1000.0)
        self.model.spawn_offspring(self, child_wealth)

    def convert(self) -> None:
        neighbor = self.random_neighbor()
        if neighbor is None:
            return
        influence = self.model.config.socialInfluenceStrength / 100
        if self.rng.random() < influence:
            neighbor.philosophy = self.philosophy

    def update_memory(self, other_id: int, trust_delta: float, action: str) -> None:
        entry = self.memory.get(other_id, InteractionMemory())
        entry.trust_delta = clamp(entry.trust_delta + trust_delta, -100.0, 100.0)
        entry.last_action = action
        self.memory[other_id] = entry

    def update_happiness(self) -> None:
        social_bias = (self.trust - 50.0) * 0.2
        material_bias = (self.wealth - 50.0) * 0.1
        self.happiness = clamp(50.0 + social_bias + material_bias, 0.0, 100.0)

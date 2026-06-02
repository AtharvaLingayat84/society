"""World event system."""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np


@dataclass
class WorldEvent:
    title: str
    description: str
    impact: str | None = None


class EventEngine:
    """Trigger and apply world events based on configuration."""

    def maybe_trigger(self, model) -> WorldEvent | None:
        chance = model.config.disasterFrequency / 100
        if model.random.random() >= chance:
            return None

        event_name = model.random.choice(
            [
                "Drought",
                "Disease",
                "Food Boom",
                "Economic Collapse",
                "War",
                "Technological Advancement",
                "Migration Wave",
                "Resource Discovery",
            ]
        )
        return self.apply_event(model, event_name)

    def apply_event(self, model, event_name: str) -> WorldEvent:
        if event_name == "Drought":
            model.resource_grid *= 0.6
            return WorldEvent(
                title="Drought started",
                description="Food production reduced by 40%.",
                impact="-40% resources",
            )
        if event_name == "Disease":
            for agent in list(model.schedule.agents):
                agent.health = max(0.0, agent.health - 8.0)
            return WorldEvent(
                title="Disease outbreak",
                description="Agent health reduced across the world.",
                impact="-8 health",
            )
        if event_name == "Food Boom":
            model.resource_grid *= 1.4
            return WorldEvent(
                title="Food boom",
                description="Food production increased by 40%.",
                impact="+40% resources",
            )
        if event_name == "Economic Collapse":
            for agent in list(model.schedule.agents):
                agent.wealth = max(0.0, agent.wealth * 0.7)
            return WorldEvent(
                title="Economic collapse",
                description="Agent wealth decreased by 30%.",
                impact="-30% wealth",
            )
        if event_name == "War":
            for agent in list(model.schedule.agents):
                agent.health = max(0.0, agent.health - 5.0)
            model.conflict_events += int(len(model.schedule.agents) * 0.05)
            return WorldEvent(
                title="War erupted",
                description="Widespread conflict decreased health.",
                impact="+conflict",
            )
        if event_name == "Technological Advancement":
            model.resource_grid += 2.0
            return WorldEvent(
                title="Technological advancement",
                description="Resource regeneration improved.",
                impact="+resources",
            )
        if event_name == "Migration Wave":
            for agent in list(model.schedule.agents)[: max(1, len(model.schedule.agents) // 10)]:
                x = model.random.randrange(model.grid.width)
                y = model.random.randrange(model.grid.height)
                model.grid.move_agent(agent, (x, y))
            return WorldEvent(
                title="Migration wave",
                description="Agents migrated across the world.",
                impact="relocation",
            )
        if event_name == "Resource Discovery":
            model.resource_grid += np.random.uniform(1.0, 3.0, size=model.resource_grid.shape)
            return WorldEvent(
                title="Resource discovery",
                description="New resource nodes were found.",
                impact="+resources",
            )
        return WorldEvent(title="Unknown event", description="No effect applied.")

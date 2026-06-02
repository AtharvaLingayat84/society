import React from "react";

import { AgentSnapshot, SummaryStats, WorldEvent } from "../models/types";
import { EventFeed } from "./EventFeed";
import { WorldCanvas } from "./WorldCanvas";

interface WorldPanelProps {
  agents: AgentSnapshot[];
  summary: SummaryStats;
  events: WorldEvent[];
  gridWidth: number;
  gridHeight: number;
}

export const WorldPanel: React.FC<WorldPanelProps> = ({
  agents,
  summary,
  events,
  gridWidth,
  gridHeight,
}) => (
  <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Current Day</p>
        <p className="text-xl font-semibold text-white">{summary.day}</p>
      </div>
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Population</p>
        <p className="text-xl font-semibold text-white">{summary.population}</p>
      </div>
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Resource Level</p>
        <p className="text-xl font-semibold text-white">{summary.resourceLevel.toFixed(0)}</p>
      </div>
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Global Happiness</p>
        <p className="text-xl font-semibold text-white">{summary.globalHappiness.toFixed(1)}</p>
      </div>
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Conflict Rate</p>
        <p className="text-xl font-semibold text-white">{summary.conflictRate.toFixed(2)}</p>
      </div>
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Cooperation Rate</p>
        <p className="text-xl font-semibold text-white">{summary.cooperationRate.toFixed(2)}</p>
      </div>
    </div>

    <div className="h-[480px] rounded-xl border border-slate-800 bg-slate-950/60 p-4">
      <WorldCanvas agents={agents} gridWidth={gridWidth} gridHeight={gridHeight} />
    </div>

    <EventFeed events={events} />
  </div>
);

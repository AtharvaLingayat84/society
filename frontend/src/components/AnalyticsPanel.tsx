import React, { useMemo } from "react";

import { LineChartCard } from "../charts/LineChartCard";
import { HistogramCard } from "../charts/HistogramCard";
import { HistoryPoint, MetricsSnapshot, NetworkSnapshot } from "../models/types";
import { ErrorBoundary } from "./shared/ErrorBoundary";
import { NetworkGraph } from "./NetworkGraph";

interface AnalyticsPanelProps {
  history: HistoryPoint[];
  metrics: MetricsSnapshot;
  network: NetworkSnapshot;
}

const buildHistogramData = (bins: number[], counts: number[]) => {
  if (bins.length < 2) {
    return [];
  }
  return counts.map((count, index) => ({
    bin: `${bins[index].toFixed(0)}-${bins[index + 1].toFixed(0)}`,
    count,
  }));
};

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({ history, metrics, network }) => {
  const populationData = useMemo(
    () => history.map((point) => ({ day: point.day, population: point.population })),
    [history]
  );
  const philosophyData = useMemo(
    () =>
      history.map((point) => ({
        day: point.day,
        Stoic: point.philosophyCounts.Stoic,
        Altruist: point.philosophyCounts.Altruist,
        Opportunist: point.philosophyCounts.Opportunist,
        Nihilist: point.philosophyCounts.Nihilist,
        "Risk Taker": point.philosophyCounts["Risk Taker"],
        Conformist: point.philosophyCounts.Conformist,
      })),
    [history]
  );
  const coopConflictData = useMemo(
    () =>
      history.map((point) => ({
        day: point.day,
        cooperation: point.cooperationRate,
        conflict: point.conflictRate,
      })),
    [history]
  );
  const resourceData = useMemo(
    () => history.map((point) => ({ day: point.day, resource: point.resourceLevel })),
    [history]
  );
  const networkData = useMemo(
    () => history.map((point) => ({ day: point.day, connectivity: point.networkConnectivity })),
    [history]
  );
  const giniData = useMemo(
    () => history.map((point) => ({ day: point.day, gini: point.giniCoefficient })),
    [history]
  );

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Dominant Philosophy</p>
        <p className="text-lg font-semibold text-white">{metrics.dominantPhilosophy}</p>
        <p className="text-xs text-slate-400">Gini: {metrics.giniCoefficient.toFixed(2)}</p>
      </div>

      <ErrorBoundary>
        <LineChartCard
          title="Population Over Time"
          data={populationData}
          lines={[{ key: "population", color: "#38bdf8", name: "Population" }]}
        />
      </ErrorBoundary>
      <ErrorBoundary>
        <LineChartCard
          title="Philosophy Survival"
          data={philosophyData}
          lines={[
            { key: "Stoic", color: "#3b82f6" },
            { key: "Altruist", color: "#22c55e" },
            { key: "Opportunist", color: "#ef4444" },
            { key: "Nihilist", color: "#eab308" },
            { key: "Risk Taker", color: "#a855f7" },
            { key: "Conformist", color: "#f97316" },
          ]}
        />
      </ErrorBoundary>
      <ErrorBoundary>
        <LineChartCard
          title="Cooperation vs Conflict"
          data={coopConflictData}
          lines={[
            { key: "cooperation", color: "#22c55e", name: "Cooperation" },
            { key: "conflict", color: "#ef4444", name: "Conflict" },
          ]}
        />
      </ErrorBoundary>
      <ErrorBoundary>
        <HistogramCard
          title="Wealth Distribution"
          data={buildHistogramData(metrics.wealthHistogram.bins, metrics.wealthHistogram.counts)}
          color="#38bdf8"
        />
      </ErrorBoundary>
      <ErrorBoundary>
        <HistogramCard
          title="Happiness Distribution"
          data={buildHistogramData(metrics.happinessHistogram.bins, metrics.happinessHistogram.counts)}
          color="#22c55e"
        />
      </ErrorBoundary>
      <ErrorBoundary>
        <HistogramCard
          title="Trust Distribution"
          data={buildHistogramData(metrics.trustHistogram.bins, metrics.trustHistogram.counts)}
          color="#eab308"
        />
      </ErrorBoundary>
      <ErrorBoundary>
        <LineChartCard
          title="Resource Availability"
          data={resourceData}
          lines={[{ key: "resource", color: "#38bdf8", name: "Resources" }]}
        />
      </ErrorBoundary>
      <ErrorBoundary>
        <LineChartCard
          title="Network Connectivity"
          data={networkData}
          lines={[{ key: "connectivity", color: "#f97316", name: "Connectivity" }]}
        />
      </ErrorBoundary>
      <ErrorBoundary>
        <LineChartCard
          title="Gini Coefficient"
          data={giniData}
          lines={[{ key: "gini", color: "#a855f7", name: "Gini" }]}
        />
      </ErrorBoundary>

      <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
        <p className="mb-3 text-sm font-semibold text-slate-200">Network Graph</p>
        <NetworkGraph snapshot={network} />
      </div>
    </div>
  );
};

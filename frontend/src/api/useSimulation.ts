import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { defaultConfig } from "../models/defaults";
import {
  AgentSnapshot,
  ExperimentPreset,
  HistoryPoint,
  MetricsSnapshot,
  NetworkSnapshot,
  SimulationConfig,
  SimulationStatus,
  SummaryStats,
  WorldEvent,
} from "../models/types";
import {
  connectWebSocket,
  deleteExperiment,
  fetchConfig,
  listExperiments,
  pauseSimulation,
  randomizeSimulation,
  resetSimulation,
  resumeSimulation,
  runSimulation,
  saveExperiment,
  updateConfig,
} from "./simulationClient";

const emptySummary: SummaryStats = {
  day: 0,
  population: 0,
  resourceLevel: 0,
  globalHappiness: 0,
  conflictRate: 0,
  cooperationRate: 0,
};

const emptyMetrics: MetricsSnapshot = {
  day: 0,
  population: 0,
  philosophyCounts: {
    Stoic: 0,
    Altruist: 0,
    Opportunist: 0,
    Nihilist: 0,
    "Risk Taker": 0,
    Conformist: 0,
  },
  resourceLevel: 0,
  globalHappiness: 0,
  conflictRate: 0,
  cooperationRate: 0,
  giniCoefficient: 0,
  networkConnectivity: 0,
  dominantPhilosophy: "Stoic",
  wealthHistogram: { bins: [], counts: [] },
  happinessHistogram: { bins: [], counts: [] },
  trustHistogram: { bins: [], counts: [] },
};

const emptyNetwork: NetworkSnapshot = { nodes: [], links: [] };

export const useSimulation = () => {
  const [config, setConfig] = useState<SimulationConfig>(defaultConfig);
  const [status, setStatus] = useState<SimulationStatus>("idle");
  const [summary, setSummary] = useState<SummaryStats>(emptySummary);
  const [metrics, setMetrics] = useState<MetricsSnapshot>(emptyMetrics);
  const [agents, setAgents] = useState<AgentSnapshot[]>([]);
  const [network, setNetwork] = useState<NetworkSnapshot>(emptyNetwork);
  const [events, setEvents] = useState<WorldEvent[]>([]);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [presets, setPresets] = useState<ExperimentPreset[]>([]);

  const configTimer = useRef<number | null>(null);

  const loadConfig = useCallback(async () => {
    const fetched = await fetchConfig();
    setConfig(fetched);
  }, []);

  const loadPresets = useCallback(async () => {
    const items = await listExperiments();
    setPresets(items);
  }, []);

  useEffect(() => {
    loadConfig().catch((error) => {
      console.error("Failed to load config.", error);
    });
    loadPresets().catch((error) => {
      console.error("Failed to load presets.", error);
    });
  }, [loadConfig, loadPresets]);

  useEffect(() => {
    const socket = connectWebSocket((message) => {
      if (message.type === "tick") {
        const payload = message.payload;
        setStatus(payload.status);
        setSummary(payload.summary);
        setMetrics(payload.metrics);
        setAgents(payload.agents);
        setNetwork(payload.network);
        setHistory((prev) => {
          const next = [
            ...prev,
            {
              day: payload.metrics.day,
              population: payload.metrics.population,
              resourceLevel: payload.metrics.resourceLevel,
              giniCoefficient: payload.metrics.giniCoefficient,
              cooperationRate: payload.metrics.cooperationRate,
              conflictRate: payload.metrics.conflictRate,
              networkConnectivity: payload.metrics.networkConnectivity,
              philosophyCounts: payload.metrics.philosophyCounts,
            },
          ];
          return next.length > 2000 ? next.slice(-2000) : next;
        });
      }
      if (message.type === "event") {
        setEvents((prev) => [message.payload, ...prev].slice(0, 200));
      }
      if (message.type === "status") {
        setStatus(message.payload);
      }
    });

    return () => {
      socket.close();
    };
  }, []);

  const queueConfigUpdate = useCallback(
    (nextConfig: SimulationConfig) => {
      setConfig(nextConfig);
      if (configTimer.current) {
        window.clearTimeout(configTimer.current);
      }
      configTimer.current = window.setTimeout(() => {
        updateConfig(nextConfig).catch((error) => {
          console.error("Failed to update config.", error);
        });
      }, 300);
    },
    []
  );

  const controls = useMemo(
    () => ({
      run: () => runSimulation(),
      pause: () => pauseSimulation(),
      resume: () => resumeSimulation(),
      reset: () => {
        setHistory([]);
        setEvents([]);
        return resetSimulation();
      },
      randomize: () => {
        setHistory([]);
        setEvents([]);
        return randomizeSimulation();
      },
    }),
    []
  );

  const savePreset = useCallback(
    async (name: string) => {
      const preset = await saveExperiment(name, config);
      setPresets((prev) => [preset, ...prev]);
    },
    [config]
  );

  const removePreset = useCallback(async (id: string) => {
    await deleteExperiment(id);
    setPresets((prev) => prev.filter((preset) => preset.id !== id));
  }, []);

  return {
    config,
    status,
    summary,
    metrics,
    agents,
    network,
    events,
    history,
    presets,
    setConfig: queueConfigUpdate,
    refreshPresets: loadPresets,
    savePreset,
    removePreset,
    controls,
  };
};

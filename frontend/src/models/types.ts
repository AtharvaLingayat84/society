export type Philosophy =
  | "Stoic"
  | "Altruist"
  | "Opportunist"
  | "Nihilist"
  | "Risk Taker"
  | "Conformist";

export interface PhilosophyDistribution {
  stoic: number;
  altruist: number;
  opportunist: number;
  nihilist: number;
  riskTaker: number;
  conformist: number;
}

export interface SimulationConfig {
  populationSize: number;
  foodAbundance: number;
  disasterFrequency: number;
  trustLevel: number;
  punishmentSeverity: number;
  resourceRegeneration: number;
  wealthInequality: number;
  socialInfluenceStrength: number;
  cooperationReward: number;
  riskReward: number;
  agentMemory: number;
  philosophyDistribution: PhilosophyDistribution;
  maxDays: number;
  gridWidth: number;
  gridHeight: number;
  tickDelayMs: number;
  emitEvery: number;
  networkSampleSize: number;
  seed: number | null;
}

export type SimulationStatus = "idle" | "running" | "paused" | "finished";

export interface AgentSnapshot {
  id: number;
  x: number;
  y: number;
  philosophy: Philosophy;
  health: number;
  energy: number;
  wealth: number;
  happiness: number;
}

export interface Histogram {
  bins: number[];
  counts: number[];
}

export interface MetricsSnapshot {
  day: number;
  population: number;
  philosophyCounts: Record<Philosophy, number>;
  resourceLevel: number;
  globalHappiness: number;
  conflictRate: number;
  cooperationRate: number;
  giniCoefficient: number;
  networkConnectivity: number;
  dominantPhilosophy: Philosophy;
  wealthHistogram: Histogram;
  happinessHistogram: Histogram;
  trustHistogram: Histogram;
}

export interface SummaryStats {
  day: number;
  population: number;
  resourceLevel: number;
  globalHappiness: number;
  conflictRate: number;
  cooperationRate: number;
}

export interface NetworkNode {
  id: number;
  philosophy: Philosophy;
}

export interface NetworkLink {
  source: number;
  target: number;
  kind: "friendship" | "alliance" | "enemy" | "trade" | "family";
}

export interface NetworkSnapshot {
  nodes: NetworkNode[];
  links: NetworkLink[];
}

export interface WorldEvent {
  day: number;
  title: string;
  description: string;
  impact?: string | null;
}

export interface TickPayload {
  status: SimulationStatus;
  summary: SummaryStats;
  agents: AgentSnapshot[];
  metrics: MetricsSnapshot;
  network: NetworkSnapshot;
}

export interface ResultsSummary {
  winnerPhilosophy: Philosophy;
  survivalPercentages: Record<Philosophy, number>;
  averageWealth: number;
  averageHappiness: number;
  averageTrust: number;
  conflictRate: number;
  cooperationRate: number;
  populationHistory: number[];
  wealthHistory: number[];
  networkHistory: number[];
}

export interface HistoryPoint {
  day: number;
  population: number;
  resourceLevel: number;
  giniCoefficient: number;
  cooperationRate: number;
  conflictRate: number;
  networkConnectivity: number;
  philosophyCounts: Record<Philosophy, number>;
}

export interface ExperimentPreset {
  id: string;
  name: string;
  config: SimulationConfig;
}

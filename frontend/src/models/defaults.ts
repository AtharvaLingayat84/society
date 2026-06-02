import { PhilosophyDistribution, SimulationConfig } from "./types";

export const defaultDistribution: PhilosophyDistribution = {
  stoic: 20,
  altruist: 20,
  opportunist: 15,
  nihilist: 10,
  riskTaker: 20,
  conformist: 15,
};

export const defaultConfig: SimulationConfig = {
  populationSize: 300,
  foodAbundance: 50,
  disasterFrequency: 30,
  trustLevel: 50,
  punishmentSeverity: 50,
  resourceRegeneration: 50,
  wealthInequality: 30,
  socialInfluenceStrength: 50,
  cooperationReward: 50,
  riskReward: 50,
  agentMemory: 70,
  philosophyDistribution: defaultDistribution,
  maxDays: 365,
  gridWidth: 60,
  gridHeight: 40,
  tickDelayMs: 200,
  emitEvery: 1,
  networkSampleSize: 200,
  seed: null,
};

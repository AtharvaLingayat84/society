import { PhilosophyDistribution } from "../models/types";

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

export const normalizeDistribution = (
  current: PhilosophyDistribution,
  key: keyof PhilosophyDistribution,
  nextValue: number,
): PhilosophyDistribution => {
  const clamped = clamp(Math.round(nextValue), 0, 100);
  const updated: PhilosophyDistribution = { ...current, [key]: clamped };
  const keys = Object.keys(current).filter((item) => item !== key) as Array<
    keyof PhilosophyDistribution
  >;
  const remainder = clamp(100 - clamped, 0, 100);
  const othersTotal = keys.reduce((sum, k) => sum + current[k], 0);

  if (othersTotal === 0) {
    keys.forEach((k) => {
      updated[k] = 0;
    });
    return updated;
  }

  let running = 0;
  keys.slice(0, -1).forEach((k) => {
    const proportional = (current[k] / othersTotal) * remainder;
    const value = clamp(Math.round(proportional), 0, remainder);
    updated[k] = value;
    running += value;
  });

  const lastKey = keys[keys.length - 1];
  updated[lastKey] = clamp(remainder - running, 0, remainder);
  return updated;
};

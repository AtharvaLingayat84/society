import React from "react";

import { PhilosophyDistribution } from "../models/types";
import { normalizeDistribution } from "../utils/distribution";
import { ControlSlider } from "./ControlSlider";

const labels: Record<keyof PhilosophyDistribution, string> = {
  stoic: "Stoic",
  altruist: "Altruist",
  opportunist: "Opportunist",
  nihilist: "Nihilist",
  riskTaker: "Risk Taker",
  conformist: "Conformist",
};

interface PhilosophySlidersProps {
  value: PhilosophyDistribution;
  onChange: (value: PhilosophyDistribution) => void;
}

export const PhilosophySliders: React.FC<PhilosophySlidersProps> = ({ value, onChange }) => {
  return (
    <div className="space-y-3">
      {Object.keys(value).map((key) => (
        <ControlSlider
          key={key}
          label={labels[key as keyof PhilosophyDistribution]}
          min={0}
          max={100}
          value={value[key as keyof PhilosophyDistribution]}
          onChange={(next) =>
            onChange(normalizeDistribution(value, key as keyof PhilosophyDistribution, next))
          }
        />
      ))}
      <p className="text-xs text-slate-400">
        Total: {Object.values(value).reduce((sum, v) => sum + v, 0)}%
      </p>
    </div>
  );
};

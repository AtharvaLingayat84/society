import React, { useState } from "react";

import { ExperimentPreset, SimulationConfig, SimulationStatus } from "../models/types";
import { downloadBlob } from "../utils/download";
import { ControlSlider } from "./ControlSlider";
import { PhilosophySliders } from "./PhilosophySliders";

interface ControlsPanelProps {
  config: SimulationConfig;
  status: SimulationStatus;
  presets: ExperimentPreset[];
  onConfigChange: (config: SimulationConfig) => void;
  onRun: () => Promise<void> | void;
  onPause: () => Promise<void> | void;
  onResume: () => Promise<void> | void;
  onReset: () => Promise<void> | void;
  onRandomize: () => Promise<void> | void;
  onExport: (format: "json" | "csv") => Promise<Blob>;
  onExportPdf: () => Promise<Blob>;
  onSavePreset: (name: string) => Promise<void>;
  onDeletePreset: (id: string) => Promise<void>;
  onLoadPreset: (preset: ExperimentPreset) => void;
}

export const ControlsPanel: React.FC<ControlsPanelProps> = ({
  config,
  status,
  presets,
  onConfigChange,
  onRun,
  onPause,
  onResume,
  onReset,
  onRandomize,
  onExport,
  onExportPdf,
  onSavePreset,
  onDeletePreset,
  onLoadPreset,
}) => {
  const [presetName, setPresetName] = useState("");

  const updateField = (field: keyof SimulationConfig, value: number) => {
    onConfigChange({ ...config, [field]: value });
  };

  const handleExport = async (format: "json" | "csv") => {
    const blob = await onExport(format);
    downloadBlob(blob, `philosophy-sandbox-results.${format}`);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-100">Simulation Controls</h2>
        <ControlSlider
          label="Population Size"
          min={50}
          max={1000}
          value={config.populationSize}
          onChange={(value) => updateField("populationSize", value)}
        />
        <ControlSlider
          label="Food Abundance"
          min={0}
          max={100}
          value={config.foodAbundance}
          helper="Higher values spawn more food."
          onChange={(value) => updateField("foodAbundance", value)}
        />
        <ControlSlider
          label="Disaster Frequency"
          min={0}
          max={100}
          value={config.disasterFrequency}
          helper="Higher values trigger more crises."
          onChange={(value) => updateField("disasterFrequency", value)}
        />
        <ControlSlider
          label="Trust Level"
          min={0}
          max={100}
          value={config.trustLevel}
          helper="Initial trust between strangers."
          onChange={(value) => updateField("trustLevel", value)}
        />
        <ControlSlider
          label="Punishment Severity"
          min={0}
          max={100}
          value={config.punishmentSeverity}
          helper="Harshness of stealing/attacking penalties."
          onChange={(value) => updateField("punishmentSeverity", value)}
        />
        <ControlSlider
          label="Resource Regeneration"
          min={0}
          max={100}
          value={config.resourceRegeneration}
          helper="Speed at which resources replenish."
          onChange={(value) => updateField("resourceRegeneration", value)}
        />
        <ControlSlider
          label="Wealth Inequality"
          min={0}
          max={100}
          value={config.wealthInequality}
          helper="Unevenness of starting wealth."
          onChange={(value) => updateField("wealthInequality", value)}
        />
        <ControlSlider
          label="Social Influence Strength"
          min={0}
          max={100}
          value={config.socialInfluenceStrength}
          helper="Ease of philosophy influence."
          onChange={(value) => updateField("socialInfluenceStrength", value)}
        />
        <ControlSlider
          label="Cooperation Reward"
          min={0}
          max={100}
          value={config.cooperationReward}
          helper="Benefit of cooperation."
          onChange={(value) => updateField("cooperationReward", value)}
        />
        <ControlSlider
          label="Risk Reward"
          min={0}
          max={100}
          value={config.riskReward}
          helper="Expected benefit from risky actions."
          onChange={(value) => updateField("riskReward", value)}
        />
        <ControlSlider
          label="Agent Memory"
          min={0}
          max={100}
          value={config.agentMemory}
          helper="How long agents remember interactions."
          onChange={(value) => updateField("agentMemory", value)}
        />
        <ControlSlider
          label="Simulation Days"
          min={50}
          max={1000}
          value={config.maxDays}
          helper="Total number of simulation days."
          onChange={(value) => updateField("maxDays", value)}
        />
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">
          Philosophy Distribution
        </h3>
        <PhilosophySliders
          value={config.philosophyDistribution}
          onChange={(value) => onConfigChange({ ...config, philosophyDistribution: value })}
        />
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">
          Simulation Actions
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <button
            className="rounded-lg bg-violet-600 px-3 py-2 text-sm font-semibold text-white hover:bg-violet-500"
            onClick={() => onRun()}
            disabled={status === "running"}
            aria-label="Run simulation"
          >
            Run Simulation
          </button>
          <button
            className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-semibold text-slate-100 hover:bg-slate-700"
            onClick={() => onPause()}
            disabled={status !== "running"}
            aria-label="Pause simulation"
          >
            Pause
          </button>
          <button
            className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-semibold text-slate-100 hover:bg-slate-700"
            onClick={() => onResume()}
            disabled={status !== "paused"}
            aria-label="Resume simulation"
          >
            Resume
          </button>
          <button
            className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-semibold text-slate-100 hover:bg-slate-700"
            onClick={() => onReset()}
            aria-label="Reset simulation"
          >
            Reset
          </button>
          <button
            className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-semibold text-slate-100 hover:bg-slate-700"
            onClick={() => onRandomize()}
            aria-label="Randomize world parameters"
          >
            Randomize World
          </button>
          <button
            className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-semibold text-slate-100 hover:bg-slate-700"
            onClick={() => handleExport("json")}
            aria-label="Export results as JSON"
          >
            Export Results
          </button>
        </div>
        <div className="flex gap-2">
          <button
            className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-200"
            onClick={() => handleExport("csv")}
            aria-label="Export results as CSV"
          >
            Export CSV
          </button>
          <button
            className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-200"
            onClick={async () => {
              const blob = await onExportPdf();
              downloadBlob(blob, "philosophy-sandbox-report.pdf");
            }}
            aria-label="Export results as PDF report"
          >
            Export PDF
          </button>
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
        <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">
          Experiment Mode
        </h3>
        <div className="flex gap-2">
          <input
            value={presetName}
            onChange={(event) => setPresetName(event.target.value)}
            placeholder="Preset name"
            className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
          />
          <button
            className="rounded-lg bg-slate-800 px-3 py-2 text-sm text-slate-100 hover:bg-slate-700"
            onClick={async () => {
              if (!presetName.trim()) {
                return;
              }
              await onSavePreset(presetName.trim());
              setPresetName("");
            }}
          >
            Save
          </button>
        </div>
        <div className="space-y-2">
          {presets.length === 0 ? (
            <p className="text-xs text-slate-500">No saved parameter sets.</p>
          ) : (
            presets.map((preset) => (
              <div key={preset.id} className="flex items-center justify-between gap-2">
                <button
                  className="text-left text-sm text-slate-200 hover:text-white"
                  onClick={() => onLoadPreset(preset)}
                >
                  {preset.name}
                </button>
                <button
                  className="text-xs text-rose-300 hover:text-rose-200"
                  onClick={() => onDeletePreset(preset.id)}
                >
                  Remove
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

import { useSimulation } from "./api/useSimulation";
import { ControlsPanel } from "./components/ControlsPanel";
import { WorldPanel } from "./components/WorldPanel";
import { AnalyticsPanel } from "./components/AnalyticsPanel";
import { ExperimentPreset } from "./models/types";
import { exportResults, downloadPdf } from "./api/simulationClient";

export default function App() {
  const {
    config, status, summary, metrics, agents, network, events, history, presets,
    setConfig, savePreset, removePreset, controls,
  } = useSimulation();

  const handleExport = async (format: "json" | "csv"): Promise<Blob> => {
    return exportResults(format);
  };

  const handleExportPdf = async (): Promise<Blob> => {
    return downloadPdf();
  };

  const handleLoadPreset = (preset: ExperimentPreset) => {
    setConfig(preset.config);
  };

  return (
    <div className="flex h-screen bg-[#050812] text-slate-100 overflow-hidden">
      <aside className="w-80 flex-shrink-0 overflow-y-auto border-r border-slate-800 p-4">
        <h1 className="mb-6 text-lg font-bold text-white">
          <span className="text-violet-400" aria-hidden="true">◆</span> Philosophy Sandbox
        </h1>
        <ControlsPanel
          config={config}
          status={status}
          presets={presets}
          onConfigChange={setConfig}
          onRun={controls.run}
          onPause={controls.pause}
          onResume={controls.resume}
          onReset={controls.reset}
          onRandomize={controls.randomize}
          onExport={handleExport}
          onExportPdf={handleExportPdf}
          onSavePreset={savePreset}
          onDeletePreset={removePreset}
          onLoadPreset={handleLoadPreset}
        />
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4">
          <WorldPanel
            agents={agents}
            summary={summary}
            events={events}
            gridWidth={config.gridWidth}
            gridHeight={config.gridHeight}
          />
        </div>
      </main>

      <aside className="w-96 flex-shrink-0 overflow-y-auto border-l border-slate-800 p-4">
        <AnalyticsPanel
          history={history}
          metrics={metrics}
          network={network}
        />
      </aside>
    </div>
  );
}

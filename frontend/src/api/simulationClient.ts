import { ExperimentPreset, ResultsSummary, SimulationConfig } from "../models/types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
const WS_URL = import.meta.env.VITE_WS_URL ?? "ws://localhost:8000/ws";

export const fetchConfig = async (): Promise<SimulationConfig> => {
  const response = await fetch(`${API_URL}/config`);
  if (!response.ok) {
    throw new Error("Failed to fetch config.");
  }
  return response.json();
};

export const updateConfig = async (config: SimulationConfig): Promise<SimulationConfig> => {
  const response = await fetch(`${API_URL}/config`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(config),
  });
  if (!response.ok) {
    throw new Error("Failed to update config.");
  }
  return response.json();
};

const postAction = async (path: string) => {
  const response = await fetch(`${API_URL}${path}`, { method: "POST" });
  if (!response.ok) {
    throw new Error(`Failed to ${path}.`);
  }
};

export const runSimulation = () => postAction("/run");
export const pauseSimulation = () => postAction("/pause");
export const resumeSimulation = () => postAction("/resume");
export const resetSimulation = () => postAction("/reset");
export const randomizeSimulation = () => postAction("/randomize");

export const exportResults = async (format: "json" | "csv") => {
  const response = await fetch(`${API_URL}/export/${format}`);
  if (!response.ok) {
    throw new Error("Failed to export results.");
  }
  return response.blob();
};

export const fetchResults = async (): Promise<ResultsSummary | null> => {
  const response = await fetch(`${API_URL}/results`);
  if (!response.ok) {
    throw new Error("Failed to fetch results.");
  }
  return response.json();
};

export const downloadPdf = async (): Promise<Blob> => {
  const response = await fetch(`${API_URL}/report/pdf`);
  if (!response.ok) {
    throw new Error("No PDF report available.");
  }
  return response.blob();
};

export const listExperiments = async (): Promise<ExperimentPreset[]> => {
  const response = await fetch(`${API_URL}/experiments`);
  if (!response.ok) {
    throw new Error("Failed to load experiments.");
  }
  return response.json();
};

export const saveExperiment = async (name: string, config: SimulationConfig): Promise<ExperimentPreset> => {
  const response = await fetch(`${API_URL}/experiments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, config }),
  });
  if (!response.ok) {
    throw new Error("Failed to save experiment.");
  }
  return response.json();
};

export const deleteExperiment = async (id: string) => {
  const response = await fetch(`${API_URL}/experiments/${id}`, { method: "DELETE" });
  if (!response.ok) {
    throw new Error("Failed to delete experiment.");
  }
};

export const connectWebSocket = (
  onMessage: (data: any) => void,
  onStatusChange?: (connected: boolean) => void,
) => {
  let retries = 0;
  const maxRetries = 5;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const connect = (): WebSocket => {
    const socket = new WebSocket(WS_URL);

    socket.onopen = () => {
      retries = 0;
      onStatusChange?.(true);
    };

    socket.onmessage = (event) => {
      onMessage(JSON.parse(event.data));
    };

    socket.onclose = () => {
      onStatusChange?.(false);
      if (retries < maxRetries) {
        retries++;
        const delay = Math.min(1000 * Math.pow(2, retries), 15000);
        timer = setTimeout(connect, delay);
      }
    };

    socket.onerror = () => {
      socket.close();
    };

    return socket;
  };

  const socket = connect();

  return {
    close: () => {
      if (timer) clearTimeout(timer);
      socket.close();
    },
  };
};

# Philosophy Sandbox — Artificial Society Simulator

Research-grade, full-stack simulator for studying how philosophies survive, cooperate, dominate, or collapse under changing conditions. Combines a Mesa-based simulation engine with a real-time three-panel UI for controls, world visualization, and analytics.

## Architecture

```
society/
├── backend/              # FastAPI (REST + WebSocket)
│   └── app/
│       ├── main.py               # Entrypoint, CORS, routes
│       ├── schemas.py            # Pydantic models
│       ├── simulation_manager.py # Async lifecycle & history
│       ├── websocket_manager.py  # Connection pool
│       └── reports.py            # PDF generation (fpdf2)
├── simulation/           # Mesa engine
│   ├── agent.py          # PhilosophyAgent, 12 actions, memory
│   ├── model.py          # SocietyModel, grid, NetworkX graph
│   ├── events.py         # 8 world events (drought, war, etc.)
│   ├── types.py          # Philosophy enum (6 philosophies)
│   └── utils.py          # clamp, gini coefficient
└── frontend/             # React + TypeScript + Vite
    └── src/
        ├── api/                # WebSocket client + useSimulation hook
        ├── charts/             # Recharts components (React.memo'd)
        ├── components/         # 3-panel layout
        │   ├── shared/         # ErrorBoundary
        │   ├── ControlsPanel   # Sliders, buttons, presets
        │   ├── WorldPanel      # Canvas, stats bar, event feed
        │   └── AnalyticsPanel  # 10 charts + D3 network graph
        ├── models/             # TypeScript interfaces
        └── utils/              # Distribution normalizer, download
```

## Quick Start

### Backend
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
uvicorn backend.app.main:app --reload --port 8000
```

### Frontend
```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Philosophies

| Philosophy    | Actions                                     |
|---------------|---------------------------------------------|
| Stoic         | gather, save, trade, move, reproduce        |
| Altruist      | share, trade, gather, move, reproduce, convert |
| Opportunist   | steal, trade, gather, attack, invest, move  |
| Nihilist      | move, attack, explore, gather, steal, invest |
| Risk Taker    | explore, invest, attack, gather, reproduce  |
| Conformist    | move, gather, trade, share, convert, save   |

## Controls

- **11 config sliders**: Population Size, Food Abundance, Disaster Frequency, Trust Level, Punishment Severity, Resource Regeneration, Wealth Inequality, Social Influence Strength, Cooperation Reward, Risk Reward, Agent Memory, Simulation Days
- **Philosophy Distribution**: 6 auto-normalizing sliders that always sum to 100%
- **Simulation Actions**: Run, Pause, Resume, Reset, Randomize World
- **Export**: JSON, CSV, PDF report
- **Presets**: Save/load parameter sets (in-memory)

## Data Flow

1. UI sends config updates and run/pause/reset commands via REST
2. Backend runs simulation ticks in an async loop, streaming snapshots over WebSocket
3. UI renders agents on a zoomable/pannable 2D canvas, updates 10 Recharts, and shows live event feed
4. On completion, results can be exported as CSV, JSON, or PDF

## Tech Stack

- **Backend**: Python 3.11+, FastAPI, Mesa (ABM), NetworkX, NumPy, fpdf2
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Recharts, D3.js
- **Transport**: WebSocket (real-time ticks) + REST (config, export, presets)

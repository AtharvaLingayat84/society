"""FastAPI entrypoint for Philosophy Sandbox."""

from __future__ import annotations

from fastapi import FastAPI, Response, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from starlette.websockets import WebSocketDisconnect

from backend.app.reports import generate_pdf_report
from backend.app.schemas import ExperimentCreate, ResultsSummary, SimulationConfig
from backend.app.simulation_manager import SimulationManager
from backend.app.websocket_manager import WebSocketManager


app = FastAPI(title="Philosophy Sandbox API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

ws_manager = WebSocketManager()
sim_manager = SimulationManager(ws_manager)


@app.get("/health")
async def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/config", response_model=SimulationConfig)
async def get_config() -> SimulationConfig:
    return sim_manager.config


@app.post("/config", response_model=SimulationConfig)
async def update_config(config: SimulationConfig) -> SimulationConfig:
    await sim_manager.set_config(config)
    return sim_manager.config


@app.post("/run")
async def run_simulation() -> dict[str, str]:
    await sim_manager.start()
    return {"status": "running"}


@app.post("/pause")
async def pause_simulation() -> dict[str, str]:
    await sim_manager.pause()
    return {"status": "paused"}


@app.post("/resume")
async def resume_simulation() -> dict[str, str]:
    await sim_manager.resume()
    return {"status": "running"}


@app.post("/reset")
async def reset_simulation() -> dict[str, str]:
    await sim_manager.reset()
    return {"status": "reset"}


@app.post("/randomize")
async def randomize_simulation() -> dict[str, str]:
    await sim_manager.randomize()
    return {"status": "randomized"}


@app.get("/results", response_model=ResultsSummary | None)
async def get_results() -> ResultsSummary | None:
    return sim_manager.results


@app.get("/export/json")
async def export_json() -> Response:
    data = sim_manager.export_json()
    return Response(content=data, media_type="application/json")


@app.get("/export/csv")
async def export_csv() -> Response:
    data = sim_manager.export_csv()
    return Response(content=data, media_type="text/csv")


@app.get("/report/pdf")
async def export_pdf() -> Response:
    if sim_manager.results is None:
        return Response(content="No results available.", media_type="text/plain", status_code=400)
    pdf_bytes = generate_pdf_report(sim_manager.results)
    return Response(content=pdf_bytes, media_type="application/pdf")


@app.get("/experiments")
async def list_experiments():
    return sim_manager.list_presets()


@app.post("/experiments")
async def save_experiment(payload: ExperimentCreate):
    preset = sim_manager.save_preset(payload.name, payload.config)
    return preset


@app.delete("/experiments/{preset_id}")
async def delete_experiment(preset_id: str) -> dict[str, str]:
    sim_manager.delete_preset(preset_id)
    return {"status": "deleted"}


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket) -> None:
    await ws_manager.connect(websocket)
    await websocket.send_json({"type": "status", "payload": sim_manager.status.value})
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)

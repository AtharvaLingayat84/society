import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";

import { AgentSnapshot, Philosophy } from "../models/types";

const colors: Record<Philosophy, string> = {
  Stoic: "#3b82f6",
  Altruist: "#22c55e",
  Opportunist: "#ef4444",
  Nihilist: "#eab308",
  "Risk Taker": "#a855f7",
  Conformist: "#f97316",
};

interface WorldCanvasProps {
  agents: AgentSnapshot[];
  gridWidth: number;
  gridHeight: number;
}

export const WorldCanvas: React.FC<WorldCanvasProps> = ({ agents, gridWidth, gridHeight }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 600, height: 400 });
  const [transform, setTransform] = useState(d3.zoomIdentity);

  useEffect(() => {
    if (!containerRef.current) {
      return;
    }
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) {
        return;
      }
      setSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      });
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const zoom = d3
      .zoom<HTMLCanvasElement, unknown>()
      .scaleExtent([0.6, 6])
      .on("zoom", (event) => setTransform(event.transform));
    d3.select(canvas).call(zoom as any);
  }, []);

  const gridCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = gridCanvasRef.current || document.createElement("canvas");
    gridCanvasRef.current = canvas;
    canvas.width = gridWidth * 20; // High enough resolution
    canvas.height = gridHeight * 20;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const cellSize = 20;
    ctx.strokeStyle = "rgba(148,163,184,0.15)";
    ctx.lineWidth = 1;

    for (let x = 0; x <= gridWidth; x += 4) {
      ctx.beginPath();
      ctx.moveTo(x * cellSize, 0);
      ctx.lineTo(x * cellSize, gridHeight * cellSize);
      ctx.stroke();
    }
    for (let y = 0; y <= gridHeight; y += 4) {
      ctx.beginPath();
      ctx.moveTo(0, y * cellSize);
      ctx.lineTo(gridWidth * cellSize, y * cellSize);
      ctx.stroke();
    }
  }, [gridWidth, gridHeight]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    canvas.width = size.width;
    canvas.height = size.height;

    const render = () => {
      context.clearRect(0, 0, size.width, size.height);
      context.save();
      context.translate(transform.x, transform.y);
      context.scale(transform.k, transform.k);

      const cellSize = Math.min(size.width / gridWidth, size.height / gridHeight);
      
      // Draw grid from offscreen canvas
      if (gridCanvasRef.current) {
        context.drawImage(
          gridCanvasRef.current, 
          0, 0, gridWidth * 20, gridHeight * 20,
          0, 0, gridWidth * cellSize, gridHeight * cellSize
        );
      }

      agents.forEach((agent) => {
        const x = agent.x * cellSize + cellSize / 2;
        const y = agent.y * cellSize + cellSize / 2;
        context.beginPath();
        context.fillStyle = colors[agent.philosophy];
        context.arc(x, y, Math.max(1.5, cellSize * 0.35), 0, Math.PI * 2);
        context.fill();
      });

      context.restore();
    };

    const frameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frameId);
  }, [agents, gridWidth, gridHeight, size, transform]);

  return (
    <div ref={containerRef} className="h-full w-full">
      <canvas ref={canvasRef} className="h-full w-full rounded-xl" />
    </div>
  );
};

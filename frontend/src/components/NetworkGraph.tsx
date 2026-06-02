import React, { useEffect, useRef } from "react";
import * as d3 from "d3";

import { NetworkSnapshot, Philosophy } from "../models/types";

const colors: Record<Philosophy, string> = {
  Stoic: "#3b82f6",
  Altruist: "#22c55e",
  Opportunist: "#ef4444",
  Nihilist: "#eab308",
  "Risk Taker": "#a855f7",
  Conformist: "#f97316",
};

interface NetworkGraphProps {
  snapshot: NetworkSnapshot;
}

export const NetworkGraph: React.FC<NetworkGraphProps> = ({ snapshot }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const lastRenderRef = useRef(0);
  const nodeCountRef = useRef(0);

  useEffect(() => {
    const now = Date.now();
    if (now - lastRenderRef.current < 2000 && snapshot.nodes.length === nodeCountRef.current) {
      return;
    }
    lastRenderRef.current = now;
    nodeCountRef.current = snapshot.nodes.length;

    const svg = d3.select(svgRef.current);
    if (!svgRef.current) {
      return;
    }
    svg.selectAll("*").remove();

    const width = svgRef.current.clientWidth || 320;
    const height = svgRef.current.clientHeight || 240;

    const nodes = snapshot.nodes.map((node) => ({ ...node }));
    const links = snapshot.links.map((link) => ({ ...link }));

    const simulation = d3
      .forceSimulation(nodes as d3.SimulationNodeDatum[])
      .force("link", d3.forceLink(links).id((d: any) => d.id).distance(40))
      .force("charge", d3.forceManyBody().strength(-60))
      .force("center", d3.forceCenter(width / 2, height / 2));

    const link = svg
      .append("g")
      .attr("stroke", "#334155")
      .attr("stroke-opacity", 0.6)
      .selectAll("line")
      .data(links)
      .join("line")
      .attr("stroke-width", 1.2);

    const node = svg
      .append("g")
      .attr("stroke", "#0f172a")
      .attr("stroke-width", 1)
      .selectAll("circle")
      .data(nodes)
      .join("circle")
      .attr("r", 4)
      .attr("fill", (d: any) => colors[d.philosophy as Philosophy]);

    simulation.on("tick", () => {
      link
        .attr("x1", (d: any) => (d.source as any).x)
        .attr("y1", (d: any) => (d.source as any).y)
        .attr("x2", (d: any) => (d.target as any).x)
        .attr("y2", (d: any) => (d.target as any).y);

      node.attr("cx", (d: any) => d.x).attr("cy", (d: any) => d.y);
    });

    return () => {
      simulation.stop();
    };
  }, [snapshot]);

  return <svg ref={svgRef} className="h-60 w-full rounded-xl bg-slate-950/60" />;
};

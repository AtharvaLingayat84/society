import React from "react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface HistogramCardProps {
  title: string;
  data: { bin: string; count: number }[];
  color?: string;
}

export const HistogramCard: React.FC<HistogramCardProps> = React.memo(({ title, data, color = "#7c3aed" }) => (
  <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
    <p className="mb-3 text-sm font-semibold text-slate-200">{title}</p>
    <div className="h-44">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <XAxis dataKey="bin" stroke="#64748b" fontSize={10} />
          <YAxis stroke="#64748b" fontSize={10} />
          <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #1f2937" }} />
          <Bar dataKey="count" fill={color} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  </div>
));

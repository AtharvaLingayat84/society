import React from "react";
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from "recharts";

interface LineDefinition {
  key: string;
  color: string;
  name?: string;
}

interface LineChartCardProps {
  title: string;
  data: any[];
  lines: LineDefinition[];
}

export const LineChartCard: React.FC<LineChartCardProps> = React.memo(({ title, data, lines }) => (
  <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
    <p className="mb-3 text-sm font-semibold text-slate-200">{title}</p>
    <div className="h-48">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <XAxis dataKey="day" stroke="#64748b" fontSize={10} />
          <YAxis stroke="#64748b" fontSize={10} />
          <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #1f2937" }} />
          <Legend />
          {lines.map((line) => (
            <Line
              key={line.key}
              type="monotone"
              dataKey={line.key}
              stroke={line.color}
              strokeWidth={2}
              dot={false}
              name={line.name}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  </div>
));

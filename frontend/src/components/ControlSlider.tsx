import React from "react";

interface ControlSliderProps {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
  helper?: string;
}

export const ControlSlider: React.FC<ControlSliderProps> = ({
  label,
  min,
  max,
  step = 1,
  value,
  onChange,
  helper,
}) => (
  <div className="space-y-2">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-semibold text-slate-100">{label}</p>
        {helper ? <p className="text-xs text-slate-400">{helper}</p> : null}
      </div>
      <span className="text-sm text-slate-300">{value}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
      className="w-full accent-violet-500"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
    />
  </div>
);

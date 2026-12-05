import React from 'react';

interface CompassDialProps {
  windDirDeg: number;
  windCardinal: string;
  coastFacingDeg?: number;
  windAspect?: string | null;
}

export const CompassDial: React.FC<CompassDialProps> = ({
  windDirDeg,
  windCardinal,
  coastFacingDeg,
  windAspect,
}) => {
  // Wind direction is FROM windDirDeg, so arrow points TOWARD (windDirDeg + 180) or originates at windDirDeg pointing inward
  const size = 96;
  const center = size / 2;
  const radius = 38;

  return (
    <div className="flex items-center gap-3">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="shrink-0"
        aria-label={`Wind from ${windCardinal} (${windDirDeg} degrees)`}
      >
        {/* Outer compass ring */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          className="stroke-slate-200 dark:stroke-slate-700"
          strokeWidth="1.5"
        />
        <circle
          cx={center}
          cy={center}
          r={radius - 10}
          fill="none"
          className="stroke-slate-100 dark:stroke-slate-800"
          strokeWidth="1"
          strokeDasharray="2 3"
        />

        {/* Beach coastline orientation arc if known */}
        {coastFacingDeg !== undefined && (
          <g transform={`rotate(${coastFacingDeg} ${center} ${center})`}>
            <path
              d={`M ${center - 24} ${center} A 24 24 0 0 1 ${center + 24} ${center}`}
              fill="none"
              className="stroke-sky-400/50 dark:stroke-sky-500/40"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Cardinal ticks */}
        <text
          x={center}
          y={11}
          textAnchor="middle"
          className="fill-slate-400 dark:fill-slate-500 text-[9px] font-mono font-semibold"
        >
          N
        </text>
        <text
          x={size - 7}
          y={center + 3}
          textAnchor="middle"
          className="fill-slate-400 dark:fill-slate-500 text-[9px] font-mono"
        >
          E
        </text>
        <text
          x={center}
          y={size - 4}
          textAnchor="middle"
          className="fill-slate-400 dark:fill-slate-500 text-[9px] font-mono"
        >
          S
        </text>
        <text
          x={8}
          y={center + 3}
          textAnchor="middle"
          className="fill-slate-400 dark:fill-slate-500 text-[9px] font-mono"
        >
          W
        </text>

        {/* Wind vector arrow pointing from wind origin toward center */}
        <g transform={`rotate(${windDirDeg} ${center} ${center})`}>
          <line
            x1={center}
            y1={center - radius + 4}
            x2={center}
            y2={center + 14}
            className="stroke-sky-600 dark:stroke-sky-400"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <polygon
            points={`${center},${center + 20} ${center - 5},${center + 10} ${center + 5},${center + 10}`}
            className="fill-sky-600 dark:fill-sky-400"
          />
          <circle
            cx={center}
            cy={center - radius + 4}
            r="3"
            className="fill-sky-600 dark:fill-sky-400"
          />
        </g>
      </svg>

      <div className="min-w-0">
        <div className="font-mono text-lg font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
          {windCardinal} <span className="text-sm font-normal text-slate-500 dark:text-slate-400">{windDirDeg}°</span>
        </div>
        {windAspect ? (
          <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{windAspect}</div>
        ) : (
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">True Bearing</div>
        )}
      </div>
    </div>
  );
};

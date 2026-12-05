import React, { useMemo, useState } from 'react';
import {
  AlertPreferences,
  HourlyForecast,
  WindUnit,
  convertWind,
  unitLabel,
} from '../shared/kiteLogic';

interface WindTideChartProps {
  hours: HourlyForecast[];
  unit: WindUnit;
  prefs: AlertPreferences;
}

export const WindTideChart: React.FC<WindTideChartProps> = ({ hours, unit, prefs }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const chartStats = useMemo(() => {
    if (hours.length === 0) return null;
    const maxWindKn = Math.max(
      32,
      prefs.maxWindKn + 4,
      ...hours.map((h) => Math.max(h.windKn, h.gustKn))
    );

    const tideValues = hours.map((h) => h.tideHeightM).filter((v): v is number => v !== null);
    const hasTide = tideValues.length > 0;
    const minTide = hasTide ? Math.min(...tideValues) : -1;
    const maxTide = hasTide ? Math.max(...tideValues) : 1;
    const tideSpan = Math.max(0.4, maxTide - minTide);

    return { maxWindKn, hasTide, minTide, maxTide, tideSpan };
  }, [hours, prefs.maxWindKn]);

  if (!chartStats || hours.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        No hourly wind telemetry available for this day.
      </div>
    );
  }

  const width = 880;
  const height = 270;
  const padLeft = 44;
  const padRight = 44;
  const padTop = 24;
  const padBottom = 42;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const xFor = (i: number) =>
    hours.length <= 1 ? padLeft : padLeft + (i / (hours.length - 1)) * plotW;

  const yWind = (kn: number) =>
    padTop + plotH - (Math.min(kn, chartStats.maxWindKn) / chartStats.maxWindKn) * plotH;

  const yTide = (m: number) => {
    const norm = (m - chartStats.minTide) / chartStats.tideSpan;
    return padTop + plotH - (0.12 + norm * 0.72) * plotH;
  };

  const windLine = hours
    .map((h, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yWind(h.windKn).toFixed(1)}`)
    .join(' ');

  const gustArea =
    hours.map((h, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yWind(h.gustKn).toFixed(1)}`).join(' ') +
    ' ' +
    [...hours]
      .reverse()
      .map((h, i) => {
        const origIdx = hours.length - 1 - i;
        return `L ${xFor(origIdx).toFixed(1)} ${yWind(h.windKn).toFixed(1)}`;
      })
      .join(' ') +
    ' Z';

  const tidePoints = hours
    .map((h, i) => (h.tideHeightM !== null ? { x: xFor(i), y: yTide(h.tideHeightM) } : null))
    .filter((p): p is { x: number; y: number } => p !== null);

  const tideLine = tidePoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const bandTop = yWind(prefs.maxWindKn);
  const bandBottom = yWind(prefs.minWindKn);
  const bandHeight = Math.max(0, bandBottom - bandTop);

  const activeHour = hoverIdx !== null ? hours[hoverIdx] : null;
  const u = unitLabel(unit);

  const windGridTicks = [0, 10, 20, 30, 40].filter((t) => t <= chartStats.maxWindKn + 2);

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
        <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-2">
            <span className="w-3.5 h-0.5 bg-sky-600 dark:bg-sky-400 inline-block" />
            Wind ({u})
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-3.5 h-2.5 bg-sky-500/20 border border-sky-400/40 inline-block rounded-xs" />
            Gusts
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-3.5 h-2.5 bg-emerald-500/15 border border-emerald-500/30 inline-block rounded-xs" />
            Target Window ({convertWind(prefs.minWindKn, unit)}–{convertWind(prefs.maxWindKn, unit)} {u})
          </span>
          {chartStats.hasTide && (
            <span className="inline-flex items-center gap-2">
              <span className="w-3.5 h-0.5 border-t-2 border-dashed border-teal-500 dark:border-teal-400 inline-block" />
              Tide Height (m)
            </span>
          )}
        </div>

        {activeHour ? (
          <div className="text-xs font-mono tabular-nums text-slate-800 dark:text-slate-200">
            {activeHour.hourLabel} · {convertWind(activeHour.windKn, unit)}/{convertWind(activeHour.gustKn, unit)} {u} {activeHour.windCardinal} · {activeHour.gear.kiteLabel}
            {activeHour.tideHeightM !== null && (
              <> · Tide {activeHour.tideHeightM >= 0 ? '+' : ''}{activeHour.tideHeightM.toFixed(2)}m</>
            )}
          </div>
        ) : (
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Hover or tap chart for hourly breakdown
          </div>
        )}
      </div>

      <div className="relative w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[560px] select-none"
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Preferred wind target band */}
          <rect
            x={padLeft}
            y={bandTop}
            width={plotW}
            height={bandHeight}
            className="fill-emerald-500/10 dark:fill-emerald-400/10"
          />

          {/* Horizontal wind grid lines */}
          {windGridTicks.map((kn) => {
            const y = yWind(kn);
            return (
              <g key={kn}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  className="stroke-slate-200 dark:stroke-slate-800"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono tabular-nums"
                >
                  {convertWind(kn, unit)}
                </text>
              </g>
            );
          })}

          {/* Right axis tide labels */}
          {chartStats.hasTide && (
            <>
              <text
                x={width - padRight + 8}
                y={yTide(chartStats.maxTide) + 3}
                textAnchor="start"
                className="fill-teal-600 dark:fill-teal-400 text-[10px] font-mono tabular-nums"
              >
                {chartStats.maxTide >= 0 ? '+' : ''}{chartStats.maxTide.toFixed(1)}m
              </text>
              <text
                x={width - padRight + 8}
                y={yTide(chartStats.minTide) + 3}
                textAnchor="start"
                className="fill-teal-600 dark:fill-teal-400 text-[10px] font-mono tabular-nums"
              >
                {chartStats.minTide >= 0 ? '+' : ''}{chartStats.minTide.toFixed(1)}m
              </text>
            </>
          )}

          {/* Perfect hours subtle vertical highlights */}
          {hours.map((h, i) => {
            if (!h.isPerfect) return null;
            const stepW = hours.length > 1 ? plotW / (hours.length - 1) : plotW;
            return (
              <rect
                key={`perf-${h.time}`}
                x={Math.max(padLeft, xFor(i) - stepW / 2)}
                y={padTop}
                width={stepW}
                height={plotH}
                className="fill-emerald-500/8 dark:fill-emerald-400/8"
              />
            );
          })}

          {/* Gust band */}
          <path d={gustArea} className="fill-sky-500/18 dark:fill-sky-400/18" />

          {/* Tide curve */}
          {tideLine && (
            <path
              d={tideLine}
              fill="none"
              className="stroke-teal-600 dark:stroke-teal-400"
              strokeWidth="1.75"
              strokeDasharray="4 3"
            />
          )}

          {/* Wind speed line */}
          <path
            d={windLine}
            fill="none"
            className="stroke-sky-600 dark:stroke-sky-400"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* X-axis timestamps & wind direction arrows every 3 hours */}
          {hours.map((h, i) => {
            const x = xFor(i);
            const showTick = i % 3 === 0 || i === hours.length - 1;
            return (
              <g key={h.time}>
                {showTick && (
                  <>
                    <text
                      x={x}
                      y={height - 20}
                      textAnchor="middle"
                      className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono tabular-nums"
                    >
                      {h.hourLabel}
                    </text>
                    <g transform={`translate(${x}, ${height - 9}) rotate(${h.windDirDeg})`}>
                      <line
                        x1="0"
                        y1="-4"
                        x2="0"
                        y2="4"
                        className="stroke-slate-400 dark:stroke-slate-500"
                        strokeWidth="1.3"
                      />
                      <polygon
                        points="0,5 -2.5,1 2.5,1"
                        className="fill-slate-400 dark:fill-slate-500"
                      />
                    </g>
                  </>
                )}

                {/* Hover target strip */}
                <rect
                  x={x - plotW / Math.max(1, hours.length) / 2}
                  y={padTop}
                  width={plotW / Math.max(1, hours.length)}
                  height={plotH}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setHoverIdx(i)}
                  onClick={() => setHoverIdx(i)}
                />
              </g>
            );
          })}

          {/* Active hover marker */}
          {hoverIdx !== null && activeHour && (
            <g pointerEvents="none">
              <line
                x1={xFor(hoverIdx)}
                y1={padTop}
                x2={xFor(hoverIdx)}
                y2={padTop + plotH}
                className="stroke-slate-400 dark:stroke-slate-500"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <circle
                cx={xFor(hoverIdx)}
                cy={yWind(activeHour.windKn)}
                r="4.5"
                className="fill-sky-600 stroke-white dark:fill-sky-400 dark:stroke-slate-900"
                strokeWidth="2"
              />
              <circle
                cx={xFor(hoverIdx)}
                cy={yWind(activeHour.gustKn)}
                r="3.5"
                className="fill-sky-400 stroke-white dark:fill-sky-300 dark:stroke-slate-900"
                strokeWidth="1.5"
              />
              {activeHour.tideHeightM !== null && (
                <circle
                  cx={xFor(hoverIdx)}
                  cy={yTide(activeHour.tideHeightM)}
                  r="3.5"
                  className="fill-teal-600 stroke-white dark:fill-teal-400 dark:stroke-slate-900"
                  strokeWidth="1.5"
                />
              )}
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};

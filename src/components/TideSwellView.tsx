import React, { useMemo } from 'react';
import { ArrowDown, ArrowUp, Waves } from 'lucide-react';
import { ForecastPayload } from '../shared/kiteLogic';

interface TideSwellViewProps {
  forecast: ForecastPayload;
}

export const TideSwellView: React.FC<TideSwellViewProps> = ({ forecast }) => {
  const tideSeries = useMemo(() => {
    const valid = forecast.hourly.filter((h) => h.tideHeightM !== null);
    if (valid.length === 0) return null;
    const vals = valid.map((h) => h.tideHeightM as number);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    return { valid, min, max, span: Math.max(0.4, max - min) };
  }, [forecast.hourly]);

  const waveSeries = useMemo(() => {
    const valid = forecast.hourly.filter((h) => h.waveHeightM !== null);
    if (valid.length === 0) return null;
    const vals = valid.map((h) => h.waveHeightM as number);
    const max = Math.max(2, ...vals);
    return { valid, max };
  }, [forecast.hourly]);

  const width = 920;
  const height = 220;
  const padX = 46;
  const padY = 26;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  return (
    <div className="space-y-6">
      {/* 5-Day Tide Curve */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              5-Day Tide Curve — {forecast.spot.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Hourly sea level relative to Mean Sea Level (MSL) with high and low tide inflection points
            </p>
          </div>
          {forecast.current.tideHeightM !== null && (
            <div className="text-sm font-mono tabular-nums text-slate-800 dark:text-slate-200">
              Current: {forecast.current.tideHeightM >= 0 ? '+' : ''}
              {forecast.current.tideHeightM.toFixed(2)}m
            </div>
          )}
        </div>

        {tideSeries ? (
          <div className="overflow-x-auto">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto min-w-[600px]">
              {/* Zero MSL reference line */}
              {tideSeries.min < 0 && tideSeries.max > 0 && (
                <line
                  x1={padX}
                  y1={padY + plotH - ((0 - tideSeries.min) / tideSeries.span) * plotH}
                  x2={width - padX}
                  y2={padY + plotH - ((0 - tideSeries.min) / tideSeries.span) * plotH}
                  className="stroke-slate-200 dark:stroke-slate-700"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
              )}

              {/* Tide curve path */}
              {(() => {
                const pts = forecast.hourly.map((h, i) => {
                  const x = padX + (i / Math.max(1, forecast.hourly.length - 1)) * plotW;
                  const val = h.tideHeightM ?? 0;
                  const y = padY + plotH - ((val - tideSeries.min) / tideSeries.span) * plotH;
                  return { x, y, h };
                });
                const lineD = pts
                  .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
                  .join(' ');
                const areaD = `${lineD} L ${(padX + plotW).toFixed(1)} ${(padY + plotH).toFixed(1)} L ${padX.toFixed(1)} ${(padY + plotH).toFixed(1)} Z`;

                return (
                  <>
                    <path d={areaD} className="fill-teal-500/12 dark:fill-teal-400/12" />
                    <path
                      d={lineD}
                      fill="none"
                      className="stroke-teal-600 dark:stroke-teal-400"
                      strokeWidth="2.25"
                    />
                  </>
                );
              })()}

              {/* Day dividers */}
              {forecast.days.map((d, idx) => {
                const startIdx = forecast.hourly.findIndex((h) => h.dateKey === d.dateKey);
                if (startIdx < 0) return null;
                const x = padX + (startIdx / Math.max(1, forecast.hourly.length - 1)) * plotW;
                return (
                  <g key={d.dateKey}>
                    {idx > 0 && (
                      <line
                        x1={x}
                        y1={padY}
                        x2={x}
                        y2={padY + plotH}
                        className="stroke-slate-200 dark:stroke-slate-800"
                        strokeWidth="1"
                      />
                    )}
                    <text
                      x={x + 6}
                      y={height - 6}
                      className="fill-slate-500 dark:fill-slate-400 text-[11px] font-medium"
                    >
                      {idx === 0 ? 'Today' : `${d.dayName} ${d.shortDate}`}
                    </text>
                  </g>
                );
              })}

              {/* Min/Max labels */}
              <text
                x={padX - 8}
                y={padY + 6}
                textAnchor="end"
                className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono tabular-nums"
              >
                {tideSeries.max >= 0 ? '+' : ''}
                {tideSeries.max.toFixed(1)}m
              </text>
              <text
                x={padX - 8}
                y={padY + plotH}
                textAnchor="end"
                className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono tabular-nums"
              >
                {tideSeries.min >= 0 ? '+' : ''}
                {tideSeries.min.toFixed(1)}m
              </text>
            </svg>
          </div>
        ) : (
          <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            Tide sea-level telemetry is not available for this inland coordinate. Select a coastal beach to view ocean tides.
          </div>
        )}
      </section>

      {/* Daily High / Low Tide Table & Swell Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              High &amp; Low Tide Schedule
            </h3>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {forecast.days.map((day, idx) => (
              <div key={day.dateKey} className="px-6 py-4">
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
                  {idx === 0 ? 'Today' : day.dayName}, {day.shortDate}
                </div>
                {day.tides.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {day.tides.map((t) => (
                      <div key={t.time} className="text-xs font-mono tabular-nums">
                        <div className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                          {t.type === 'high' ? (
                            <ArrowUp className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                          ) : (
                            <ArrowDown className="w-3 h-3 text-slate-400" />
                          )}
                          {t.type === 'high' ? 'High' : 'Low'} · {t.hourLabel}
                        </div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                          {t.heightM >= 0 ? '+' : ''}
                          {t.heightM.toFixed(2)}m
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-slate-500 dark:text-slate-400">No tide peaks recorded</div>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              5-Day Wave Size &amp; Thermal Outlook
            </h3>
            <Waves className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {forecast.days.map((day, idx) => (
              <div key={day.dateKey} className="px-6 py-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {idx === 0 ? 'Today' : day.dayName}, {day.shortDate}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {day.wetsuitSummary} · Air {day.minAirTempC}°–{day.maxAirTempC}°C
                    {day.avgWaterTempC !== null ? ` · Water ${day.avgWaterTempC}°C` : ''}
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums shrink-0">
                  <div className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {day.maxWaveM !== null ? `${day.maxWaveM.toFixed(1)}m` : '—'}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {day.avgWavePeriodS !== null ? `${day.avgWavePeriodS}s period` : 'No swell'}
                  </div>
                </div>
              </div>
            ))}
          </div>
          {waveSeries && (
            <div className="px-6 py-3 bg-slate-50 dark:bg-slate-950/50 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              Longer periods (&ge; 8s) indicate cleaner groundswell; shorter periods (&le; 5s) indicate local wind chop.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

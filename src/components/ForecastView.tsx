import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, BellRing, ChevronRight, Navigation } from 'lucide-react';
import {
  AlertPreferences,
  ForecastPayload,
  HourlyForecast,
  SessionRating,
  WindUnit,
  convertWind,
  unitLabel,
} from '../shared/kiteLogic';
import { CompassDial } from './CompassDial';
import { WindTideChart } from './WindTideChart';

interface ForecastViewProps {
  forecast: ForecastPayload;
  unit: WindUnit;
  prefs: AlertPreferences;
  onNavigateAlerts: () => void;
  onNavigateWidget: () => void;
}

function ratingTextClass(rating: SessionRating): string {
  switch (rating) {
    case 'epic':
      return 'text-emerald-700 dark:text-emerald-400';
    case 'good':
      return 'text-sky-700 dark:text-sky-400';
    case 'marginal':
      return 'text-amber-700 dark:text-amber-400';
    case 'strong':
      return 'text-rose-700 dark:text-rose-400';
    default:
      return 'text-slate-500 dark:text-slate-400';
  }
}

export const ForecastView: React.FC<ForecastViewProps> = ({
  forecast,
  unit,
  prefs,
  onNavigateAlerts,
  onNavigateWidget,
}) => {
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [showNightHours, setShowNightHours] = useState(false);

  const selectedDay = forecast.days[selectedDayIdx] ?? forecast.days[0];
  const u = unitLabel(unit);

  const dayHours: HourlyForecast[] = useMemo(() => {
    if (!selectedDay) return [];
    const list = forecast.hourly.filter((h) => h.dateKey === selectedDay.dateKey);
    return showNightHours ? list : list.filter((h) => h.isDay || h.isPerfect);
  }, [forecast.hourly, selectedDay, showNightHours]);

  const { current, nextHighTide, nextLowTide, perfectWindows } = forecast;
  const nextWindow = perfectWindows[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Primary Hero Condition & Gear Strip */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-6 lg:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Current Beach Telemetry</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{current.hourLabel} Local</span>
              <span aria-hidden="true">·</span>
              <span>{current.weatherLabel}</span>
            </div>

            <div className="flex flex-wrap items-baseline gap-4">
              <div className="flex items-baseline gap-2">
                <span className="text-5xl font-display font-bold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
                  {convertWind(current.windKn, unit)}
                </span>
                <span className="text-lg font-medium text-slate-600 dark:text-slate-300">
                  {u}
                </span>
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                Gusts {convertWind(current.gustKn, unit)} {u}
              </div>
              <span className={`text-sm font-semibold ${ratingTextClass(current.rating)}`}>
                {current.ratingLabel}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <CompassDial
              windDirDeg={current.windDirDeg}
              windCardinal={current.windCardinal}
              coastFacingDeg={forecast.spot.coastFacingDeg}
              windAspect={current.windAspect}
            />

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onNavigateWidget}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                iOS Widget Setup
              </button>
            </div>
          </div>
        </div>

        {/* 4-Column Gear, Wave & Tide Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-slate-200 dark:border-slate-800 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
          <div className="p-5">
            <div className="text-xs text-slate-500 dark:text-slate-400">Recommended Kite</div>
            <div className="mt-1.5 flex items-baseline gap-2.5">
              <span className="text-2xl font-display font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                {current.gear.kiteLabel}
              </span>
              {current.gear.backupKiteSizeM && (
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  or {current.gear.backupKiteSizeM}m²
                </span>
              )}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {current.gear.kiteSizeM
                ? current.gear.inUserQuiver
                  ? 'Matches your saved quiver'
                  : 'Outside saved quiver sizes'
                : 'Wait for stronger steady wind'}
            </div>
          </div>

          <div className="p-5">
            <div className="text-xs text-slate-500 dark:text-slate-400">Recommended Wetsuit</div>
            <div className="mt-1.5 text-xl font-display font-bold text-slate-900 dark:text-slate-50">
              {current.gear.wetsuitLabel}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              Water {current.waterTempC !== null ? `${current.waterTempC}°C` : 'N/A'} · Air {Math.round(current.airTempC)}°C
              {current.gear.accessories.length > 0 && ` · ${current.gear.accessories.join(', ')}`}
            </div>
          </div>

          <div className="p-5">
            <div className="text-xs text-slate-500 dark:text-slate-400">Wave &amp; Swell</div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-2xl font-display font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                {current.waveHeightM !== null ? `${current.waveHeightM.toFixed(1)}m` : '—'}
              </span>
              {current.wavePeriodS !== null && (
                <span className="text-sm font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                  @ {Math.round(current.wavePeriodS)}s
                </span>
              )}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {current.waveHeightM !== null
                ? current.waveHeightM < 0.5
                  ? 'Flat / light chop'
                  : current.waveHeightM < 1.3
                    ? 'Clean play waves'
                    : 'Overhead surf / heavy swell'
                : 'Inland spot (no open-sea swell)'}
            </div>
          </div>

          <div className="p-5">
            <div className="text-xs text-slate-500 dark:text-slate-400">Tide Level</div>
            <div className="mt-1.5 flex items-center gap-2">
              <span className="text-2xl font-display font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                {current.tideHeightM !== null
                  ? `${current.tideHeightM >= 0 ? '+' : ''}${current.tideHeightM.toFixed(2)}m`
                  : '—'}
              </span>
              {current.tideTrend === 'rising' && (
                <span className="inline-flex items-center gap-0.5 text-xs font-medium text-teal-700 dark:text-teal-400">
                  <ArrowUp className="w-3.5 h-3.5" /> Rising
                </span>
              )}
              {current.tideTrend === 'falling' && (
                <span className="inline-flex items-center gap-0.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                  <ArrowDown className="w-3.5 h-3.5" /> Falling
                </span>
              )}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {nextHighTide ? `High ${nextHighTide.hourLabel} (${nextHighTide.heightM >= 0 ? '+' : ''}${nextHighTide.heightM.toFixed(1)}m)` : 'Tide N/A'}
              {nextLowTide ? ` · Low ${nextLowTide.hourLabel}` : ''}
            </div>
          </div>
        </div>
      </section>

      {/* Next Perfect Session Alert Strip */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <BellRing
            className={`w-5 h-5 shrink-0 mt-0.5 sm:mt-0 ${
              nextWindow ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
            }`}
          />
          <div className="min-w-0">
            {nextWindow ? (
              <>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Next Perfect Session: {nextWindow.dayLabel} · {nextWindow.startHourLabel}–{nextWindow.endHourLabel} ({nextWindow.durationHours}h window)
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                  Avg {convertWind(nextWindow.avgWindKn, unit)} {u} (Gusts {convertWind(nextWindow.peakGustKn, unit)} {u}) · {nextWindow.dominantCardinal} · Kite {nextWindow.recommendedKite} · {nextWindow.recommendedWetsuit}
                </div>
              </>
            ) : (
              <>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  No multi-hour perfect windows in the next 5 days matching your thresholds
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Target range: {convertWind(prefs.minWindKn, unit)}–{convertWind(prefs.maxWindKn, unit)} {u}. Adjust thresholds or enable alerts to get notified when forecast shifts.
                </div>
              </>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onNavigateAlerts}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 whitespace-nowrap shrink-0"
        >
          Manage Session Alerts
          <ChevronRight className="w-4 h-4" />
        </button>
      </section>

      {/* 5-Day Forecast Selector Strip */}
      <section aria-label="5-day wind and wave summary">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            5-Day Coastal Outlook
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Select a day to inspect hourly wind, gear &amp; tide
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {forecast.days.map((day, idx) => {
            const active = idx === selectedDayIdx;
            return (
              <button
                key={day.dateKey}
                type="button"
                onClick={() => setSelectedDayIdx(idx)}
                className={`text-left p-4 rounded-xl border transition-colors ${
                  active
                    ? 'bg-white dark:bg-slate-900 border-sky-600 dark:border-sky-400 ring-1 ring-sky-600/20 dark:ring-sky-400/20'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {idx === 0 ? 'Today' : day.dayName}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {day.shortDate}
                  </span>
                </div>

                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <div className="font-mono tabular-nums">
                    <span className="text-2xl font-bold text-slate-900 dark:text-slate-50">
                      {convertWind(day.avgDayWindKn, unit)}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">
                      /{convertWind(day.peakGustKn, unit)} {u}
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1 text-xs font-mono text-slate-600 dark:text-slate-300">
                    <Navigation
                      className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400"
                      style={{ transform: `rotate(${(day.dominantDirDeg + 180) % 360}deg)` }}
                    />
                    {day.dominantCardinal}
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Kite</span>
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                      {day.bestKiteLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Waves</span>
                    <span className="font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                      {day.maxWaveM !== null ? `${day.maxWaveM.toFixed(1)}m` : '—'}
                    </span>
                  </div>
                  <div className="pt-1 flex items-center justify-between">
                    <span className={`font-medium ${ratingTextClass(day.rating)}`}>
                      {day.ratingLabel}
                    </span>
                    {day.perfectHours > 0 && (
                      <span className="text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
                        {day.perfectHours}h
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Day Interactive Wind & Tide Chart + Hourly Table */}
      {selectedDay && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {selectedDayIdx === 0 ? 'Today' : selectedDay.dayName}, {selectedDay.shortDate} — Hourly Telemetry
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {selectedDay.wetsuitSummary} · Air {selectedDay.minAirTempC}°–{selectedDay.maxAirTempC}°C
                {selectedDay.avgWaterTempC !== null ? ` · Water ${selectedDay.avgWaterTempC}°C` : ''}
                {selectedDay.tides.length > 0 &&
                  ` · Tides: ${selectedDay.tides
                    .map((t) => `${t.type === 'high' ? 'Hi' : 'Lo'} ${t.hourLabel}`)
                    .join(' / ')}`}
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setShowNightHours(false)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  !showNightHours
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                Daylight Hours
              </button>
              <button
                type="button"
                onClick={() => setShowNightHours(true)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  showNightHours
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                Full 24h
              </button>
            </div>
          </div>

          <div className="p-6 border-b border-slate-200 dark:border-slate-800">
            <WindTideChart hours={dayHours} unit={unit} prefs={prefs} />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4 text-right">Wind ({u})</th>
                  <th className="py-3 px-4 text-right">Gusts ({u})</th>
                  <th className="py-3 px-4">Direction</th>
                  <th className="py-3 px-4 text-right">Rec. Kite</th>
                  <th className="py-3 px-4">Wetsuit</th>
                  <th className="py-3 px-4 text-right">Waves</th>
                  <th className="py-3 px-4 text-right">Tide</th>
                  <th className="py-3 px-4">Verdict</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                {dayHours.map((h) => (
                  <tr
                    key={h.time}
                    className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${
                      h.isPerfect ? 'bg-emerald-50/40 dark:bg-emerald-950/15' : ''
                    }`}
                  >
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {h.hourLabel}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {convertWind(h.windKn, unit)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {convertWind(h.gustKn, unit)}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                        <Navigation
                          className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400"
                          style={{ transform: `rotate(${(h.windDirDeg + 180) % 360}deg)` }}
                        />
                        {h.windCardinal}
                        {h.windAspect ? ` · ${h.windAspect}` : ''}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {h.gear.kiteLabel}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {h.gear.wetsuitLabel}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {h.waveHeightM !== null
                        ? `${h.waveHeightM.toFixed(1)}m${h.wavePeriodS ? ` @${Math.round(h.wavePeriodS)}s` : ''}`
                        : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {h.tideHeightM !== null ? (
                        <span className="inline-flex items-center gap-1">
                          {h.tideHeightM >= 0 ? '+' : ''}
                          {h.tideHeightM.toFixed(2)}m
                          {h.tideTrend === 'rising' && <ArrowUp className="w-3 h-3 text-teal-600 dark:text-teal-400" />}
                          {h.tideTrend === 'falling' && <ArrowDown className="w-3 h-3 text-slate-400" />}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className={`py-2.5 px-4 text-xs font-semibold whitespace-nowrap ${ratingTextClass(h.rating)}`}>
                      {h.ratingLabel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};

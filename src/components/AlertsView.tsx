import React, { useState } from 'react';
import { Bell, BellOff, CalendarPlus, CheckCircle2, SlidersHorizontal } from 'lucide-react';
import {
  AlertPreferences,
  BoardType,
  ForecastPayload,
  RiderProfile,
  SessionWindow,
  WindUnit,
  convertWind,
  unitLabel,
} from '../shared/kiteLogic';

interface AlertsViewProps {
  forecast: ForecastPayload;
  unit: WindUnit;
  rider: RiderProfile;
  prefs: AlertPreferences;
  notificationPermission: NotificationPermission | 'unsupported';
  onUpdateRider: (next: RiderProfile) => void;
  onUpdatePrefs: (next: AlertPreferences) => void;
  onRequestNotificationPermission: () => Promise<void>;
  onSendTestNotification: () => void;
}

const QUIVER_OPTIONS = [5, 6, 7, 8, 9, 10, 11, 12, 13.5, 15, 17];

function downloadIcsFile(spotName: string, win: SessionWindow) {
  const formatIcsDate = (isoLocal: string) => {
    // isoLocal is YYYY-MM-DDTHH:MM
    return isoLocal.replace(/[-:]/g, '') + '00';
  };

  // End time + 1h from win.endTime
  const endHour = String((parseInt(win.endTime.slice(11, 13), 10) + 1) % 24).padStart(2, '0');
  const endIso = `${win.dateKey}T${endHour}:00`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KiteWindow//Session Alert//EN',
    'BEGIN:VEVENT',
    `UID:kitewindow-${win.id}@kitewindow.app`,
    `DTSTART:${formatIcsDate(win.startTime)}`,
    `DTEND:${formatIcsDate(endIso)}`,
    `SUMMARY:Kite Session at ${spotName} (${win.recommendedKite})`,
    `DESCRIPTION:Avg Wind ${win.avgWindKn} kts (Gusts ${win.peakGustKn} kts) ${win.dominantCardinal}. Recommended Kite: ${win.recommendedKite}. Wetsuit: ${win.recommendedWetsuit}.`,
    `LOCATION:${spotName}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT60M',
    'ACTION:DISPLAY',
    `DESCRIPTION:Kite session starting in 1 hour at ${spotName}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kite-session-${win.dateKey}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const AlertsView: React.FC<AlertsViewProps> = ({
  forecast,
  unit,
  rider,
  prefs,
  notificationPermission,
  onUpdateRider,
  onUpdatePrefs,
  onRequestNotificationPermission,
  onSendTestNotification,
}) => {
  const [savedNotice, setSavedNotice] = useState(false);
  const u = unitLabel(unit);

  const toggleQuiverSize = (size: number) => {
    const exists = rider.quiverSizes.includes(size);
    const nextSizes = exists
      ? rider.quiverSizes.filter((s) => s !== size)
      : [...rider.quiverSizes, size].sort((a, b) => a - b);
    onUpdateRider({ ...rider, quiverSizes: nextSizes });
  };

  const handleResetDefaults = () => {
    onUpdatePrefs({
      enabled: true,
      minWindKn: 15,
      maxWindKn: 30,
      maxGustSpreadKn: 10,
      minWaveM: 0,
      maxWaveM: 3.5,
      daylightOnly: true,
      minDurationHours: 2,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column: Rider Quiver & Session Criteria */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Rider Gear &amp; Perfect Session Thresholds
              </h2>
            </div>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            >
              {savedNotice ? 'Reset Applied' : 'Reset Defaults'}
            </button>
          </div>

          <div className="p-6 space-y-6">
            {/* Rider weight & Board */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <div className="flex items-center justify-between text-sm mb-2">
                  <label htmlFor="rider-weight" className="font-medium text-slate-700 dark:text-slate-300">
                    Rider Weight
                  </label>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {rider.weightKg} kg
                  </span>
                </div>
                <input
                  id="rider-weight"
                  type="range"
                  min={45}
                  max={120}
                  step={1}
                  value={rider.weightKg}
                  onChange={(e) => onUpdateRider({ ...rider, weightKg: Number(e.target.value) })}
                  className="w-full accent-sky-600"
                />
                <div className="flex justify-between text-[11px] text-slate-400 font-mono mt-1">
                  <span>45 kg</span>
                  <span>80 kg</span>
                  <span>120 kg</span>
                </div>
              </div>

              <div>
                <div className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Board Discipline
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  {(['twintip', 'surfboard', 'foil'] as BoardType[]).map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => onUpdateRider({ ...rider, board: b })}
                      className={`py-2 px-2 text-xs font-medium rounded-md transition-colors capitalize whitespace-nowrap ${
                        rider.board === b
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {b === 'twintip' ? 'Twin-Tip' : b === 'surfboard' ? 'Surfboard' : 'Hydrofoil'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Kite Quiver */}
            <div className="pt-5 border-t border-slate-100 dark:border-slate-800">
              <div className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Your Kite Quiver (m²)
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                Select the sizes you own so recommendations indicate when a session matches your bag.
              </p>
              <div className="flex flex-wrap gap-2">
                {QUIVER_OPTIONS.map((sz) => {
                  const active = rider.quiverSizes.includes(sz);
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => toggleQuiverSize(sz)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium border transition-colors tabular-nums ${
                        active
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      {sz}m
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Alert Thresholds */}
            <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <div className="flex items-center justify-between text-sm mb-2">
                    <label htmlFor="min-wind" className="font-medium text-slate-700 dark:text-slate-300">
                      Minimum Wind
                    </label>
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {convertWind(prefs.minWindKn, unit)} {u}
                    </span>
                  </div>
                  <input
                    id="min-wind"
                    type="range"
                    min={8}
                    max={30}
                    step={1}
                    value={prefs.minWindKn}
                    onChange={(e) => {
                      const nextMin = Number(e.target.value);
                      onUpdatePrefs({
                        ...prefs,
                        minWindKn: nextMin,
                        maxWindKn: Math.max(nextMin + 4, prefs.maxWindKn),
                      });
                    }}
                    className="w-full accent-sky-600"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-sm mb-2">
                    <label htmlFor="max-wind" className="font-medium text-slate-700 dark:text-slate-300">
                      Maximum Wind
                    </label>
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {convertWind(prefs.maxWindKn, unit)} {u}
                    </span>
                  </div>
                  <input
                    id="max-wind"
                    type="range"
                    min={15}
                    max={45}
                    step={1}
                    value={prefs.maxWindKn}
                    onChange={(e) => {
                      const nextMax = Number(e.target.value);
                      onUpdatePrefs({
                        ...prefs,
                        maxWindKn: nextMax,
                        minWindKn: Math.min(prefs.minWindKn, nextMax - 4),
                      });
                    }}
                    className="w-full accent-sky-600"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-sm mb-2">
                    <label htmlFor="max-gust-spread" className="font-medium text-slate-700 dark:text-slate-300">
                      Max Gust Spread
                    </label>
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      +{convertWind(prefs.maxGustSpreadKn, unit)} {u}
                    </span>
                  </div>
                  <input
                    id="max-gust-spread"
                    type="range"
                    min={3}
                    max={20}
                    step={1}
                    value={prefs.maxGustSpreadKn}
                    onChange={(e) =>
                      onUpdatePrefs({ ...prefs, maxGustSpreadKn: Number(e.target.value) })
                    }
                    className="w-full accent-sky-600"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-sm mb-2">
                    <label htmlFor="max-wave" className="font-medium text-slate-700 dark:text-slate-300">
                      Max Wave Height
                    </label>
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {prefs.maxWaveM.toFixed(1)} m
                    </span>
                  </div>
                  <input
                    id="max-wave"
                    type="range"
                    min={0.5}
                    max={6}
                    step={0.5}
                    value={prefs.maxWaveM}
                    onChange={(e) =>
                      onUpdatePrefs({ ...prefs, maxWaveM: Number(e.target.value) })
                    }
                    className="w-full accent-sky-600"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prefs.daylightOnly}
                    onChange={(e) => onUpdatePrefs({ ...prefs, daylightOnly: e.target.checked })}
                    className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  Daylight sessions only
                </label>

                <div className="flex items-center gap-2 text-sm">
                  <span className="text-slate-600 dark:text-slate-400">Min window:</span>
                  <select
                    value={prefs.minDurationHours}
                    onChange={(e) =>
                      onUpdatePrefs({ ...prefs, minDurationHours: Number(e.target.value) })
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs font-mono"
                  >
                    {[1, 2, 3, 4].map((h) => (
                      <option key={h} value={h}>
                        {h} {h === 1 ? 'hour' : 'hours'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right column: Browser Notification Engine */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Session Notifications
            </h2>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {notificationPermission === 'granted'
                ? 'Browser Alerts Active'
                : notificationPermission === 'denied'
                  ? 'Blocked in Browser'
                  : 'Not Enabled'}
            </span>
          </div>

          <div className="p-6 space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Receive instant alerts whenever conditions at <strong className="text-slate-900 dark:text-slate-100">{forecast.spot.name}</strong> enter your{' '}
              <span className="font-mono tabular-nums">
                {convertWind(prefs.minWindKn, unit)}–{convertWind(prefs.maxWindKn, unit)} {u}
              </span>{' '}
              sweet spot. For iPhone lock-screen alerts even when this page is closed, enable notifications inside your iOS Scriptable widget.
            </p>

            <div className="flex flex-wrap gap-3">
              {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
                <button
                  type="button"
                  onClick={onRequestNotificationPermission}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors"
                >
                  <Bell className="w-4 h-4" />
                  Enable Browser Alerts
                </button>
              )}

              {notificationPermission === 'granted' && (
                <div className="inline-flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  Notifications Authorized
                </div>
              )}

              <button
                type="button"
                onClick={onSendTestNotification}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Send Test Alert
              </button>
            </div>

            {notificationPermission === 'denied' && (
              <div className="p-3.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
                <BellOff className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Browser notifications are blocked for this site. Allow notifications in your browser site settings, or use the in-app banner &amp; iOS Scriptable notifications.
                </span>
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Auto-check forecast every 15 minutes while open
              </span>
              <button
                type="button"
                onClick={() => onUpdatePrefs({ ...prefs, enabled: !prefs.enabled })}
                className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                  prefs.enabled
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                }`}
              >
                {prefs.enabled ? 'Watcher On' : 'Watcher Paused'}
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Upcoming Perfect Session Windows */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Detected Perfect Session Windows ({forecast.perfectWindows.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Contiguous intervals of {prefs.minDurationHours}+ hours matching your wind, gust, and wave criteria
            </p>
          </div>
        </div>

        {forecast.perfectWindows.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No windows match your exact criteria over the next 5 days.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Try lowering your minimum wind threshold or switching board discipline to Hydrofoil to catch lighter-wind windows.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {forecast.perfectWindows.map((win) => (
              <div
                key={win.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {win.dayLabel}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {win.startHourLabel}–{win.endHourLabel} ({win.durationHours}h)
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        win.quality === 'epic'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-sky-700 dark:text-sky-400'
                      }`}
                    >
                      {win.quality === 'epic' ? 'Epic Conditions' : 'Good Window'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                    Avg {convertWind(win.avgWindKn, unit)} {u} · Gusts {convertWind(win.peakGustKn, unit)} {u} · {win.dominantCardinal} · Kite {win.recommendedKite} · {win.recommendedWetsuit}
                    {win.avgWaveM !== null ? ` · Waves ${win.avgWaveM}m` : ''}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => downloadIcsFile(forecast.spot.name, win)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  Add to Calendar
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

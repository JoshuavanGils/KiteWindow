import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  MapPin,
  Moon,
  RefreshCw,
  Sun,
  X,
} from 'lucide-react';
import {
  AlertPreferences,
  BeachSpot,
  CURATED_BEACHES,
  DEFAULT_ALERT_PREFERENCES,
  DEFAULT_RIDER_PROFILE,
  ForecastPayload,
  RiderProfile,
  WindUnit,
  convertWind,
  unitLabel,
} from './shared/kiteLogic';
import { BeachSelectorModal } from './components/BeachSelectorModal';
import { ForecastView } from './components/ForecastView';
import { TideSwellView } from './components/TideSwellView';
import { AlertsView } from './components/AlertsView';
import { ScriptableWidgetView } from './components/ScriptableWidgetView';

type ActiveTab = 'forecast' | 'tides' | 'alerts' | 'widget';

const STORAGE_KEYS = {
  spot: 'kitewindow_spot_v1',
  rider: 'kitewindow_rider_v1',
  prefs: 'kitewindow_prefs_v1',
  unit: 'kitewindow_unit_v1',
  theme: 'kitewindow_theme_v1',
};

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('forecast');
  const [spot, setSpot] = useState<BeachSpot>(() =>
    readJsonStorage<BeachSpot>(STORAGE_KEYS.spot, CURATED_BEACHES[0])
  );
  const [rider, setRider] = useState<RiderProfile>(() =>
    readJsonStorage<RiderProfile>(STORAGE_KEYS.rider, DEFAULT_RIDER_PROFILE)
  );
  const [prefs, setPrefs] = useState<AlertPreferences>(() =>
    readJsonStorage<AlertPreferences>(STORAGE_KEYS.prefs, DEFAULT_ALERT_PREFERENCES)
  );
  const [unit, setUnit] = useState<WindUnit>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.unit);
      return saved === 'kmh' || saved === 'mph' || saved === 'kn' ? saved : 'kn';
    } catch {
      return 'kn';
    }
  });
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.theme) === 'dark';
    } catch {
      return false;
    }
  });

  const [forecast, setForecast] = useState<ForecastPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [beachModalOpen, setBeachModalOpen] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);

  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );
  const [inAppToast, setInAppToast] = useState<{ title: string; body: string } | null>(null);
  const lastNotifiedWindowRef = useRef<string | null>(null);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  // Persist user preferences
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.spot, JSON.stringify(spot));
      localStorage.setItem(STORAGE_KEYS.rider, JSON.stringify(rider));
      localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify(prefs));
      localStorage.setItem(STORAGE_KEYS.unit, unit);
    } catch {
      // ignore storage errors
    }
  }, [spot, rider, prefs, unit]);

  const dispatchSessionNotification = useCallback(
    (title: string, body: string) => {
      setInAppToast({ title, body });
      window.setTimeout(() => {
        setInAppToast((curr) => (curr?.title === title ? null : curr));
      }, 7000);

      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification(title, { body });
        } catch {
          // Some embedded frames block Notification constructor; in-app toast already shown
        }
      }
    },
    []
  );

  const loadForecast = useCallback(
    async (isBackgroundCheck = false) => {
      if (!isBackgroundCheck) {
        setLoading(true);
      }
      setError(null);
      try {
        const url = new URL('/api/forecast', window.location.origin);
        url.searchParams.set('lat', String(spot.latitude));
        url.searchParams.set('lon', String(spot.longitude));
        url.searchParams.set('name', spot.name);
        url.searchParams.set('region', spot.region);
        url.searchParams.set('country', spot.country);
        if (spot.coastFacingDeg !== undefined) {
          url.searchParams.set('coastFacing', String(spot.coastFacingDeg));
        }
        url.searchParams.set('weight', String(rider.weightKg));
        url.searchParams.set('board', rider.board);
        url.searchParams.set('quiver', rider.quiverSizes.join(','));
        url.searchParams.set('minWind', String(prefs.minWindKn));
        url.searchParams.set('maxWind', String(prefs.maxWindKn));
        url.searchParams.set('maxGustSpread', String(prefs.maxGustSpreadKn));
        url.searchParams.set('minWave', String(prefs.minWaveM));
        url.searchParams.set('maxWave', String(prefs.maxWaveM));
        url.searchParams.set('daylightOnly', String(prefs.daylightOnly));
        url.searchParams.set('minDuration', String(prefs.minDurationHours));

        const res = await fetch(url.toString());
        if (!res.ok) {
          throw new Error('Could not load beach forecast');
        }
        const data = (await res.json()) as ForecastPayload;
        setForecast(data);

        // Background alert check when conditions are perfect right now or imminent
        if (prefs.enabled && data.current.isPerfect) {
          const stamp = `${data.spot.id}:${data.current.time}`;
          if (lastNotifiedWindowRef.current !== stamp && isBackgroundCheck) {
            lastNotifiedWindowRef.current = stamp;
            const u = unitLabel(unit);
            dispatchSessionNotification(
              `Perfect Session at ${data.spot.name}`,
              `${convertWind(data.current.windKn, unit)} ${u} ${data.current.windCardinal} · Rig ${data.current.gear.kiteLabel} · ${data.current.gear.wetsuitLabel}`
            );
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Forecast unavailable');
      } finally {
        setLoading(false);
      }
    },
    [spot, rider, prefs, unit, dispatchSessionNotification]
  );

  useEffect(() => {
    loadForecast(false);
  }, [loadForecast]);

  // 15-minute background watcher
  useEffect(() => {
    if (!prefs.enabled) return;
    const interval = window.setInterval(() => {
      loadForecast(true);
    }, 15 * 60 * 1000);
    return () => window.clearInterval(interval);
  }, [prefs.enabled, loadForecast]);

  const handleRequestNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setNotificationPermission(result);
      if (result === 'granted' && forecast) {
        dispatchSessionNotification(
          `KiteWindow Alerts Enabled (${forecast.spot.name})`,
          `We will alert you when wind hits ${convertWind(prefs.minWindKn, unit)}–${convertWind(prefs.maxWindKn, unit)} ${unitLabel(unit)}.`
        );
      }
    } catch {
      setNotificationPermission('denied');
    }
  };

  const handleSendTestNotification = () => {
    const activeSpot = forecast?.spot ?? spot;
    const kite = forecast?.current.gear.kiteLabel ?? '9m²';
    const wetsuit = forecast?.current.gear.wetsuitLabel ?? '4/3mm Fullsuit';
    const windStr = forecast
      ? `${convertWind(forecast.current.windKn, unit)} ${unitLabel(unit)} ${forecast.current.windCardinal}`
      : `19 ${unitLabel(unit)} WSW`;

    dispatchSessionNotification(
      `Session Alert: ${activeSpot.name}`,
      `${windStr} · Recommended Kite ${kite} · ${wetsuit}`
    );
  };

  const handleUseGeolocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSpot({
          id: `gps_${pos.coords.latitude.toFixed(3)}_${pos.coords.longitude.toFixed(3)}`,
          name: 'My Local Beach',
          region: `${pos.coords.latitude.toFixed(2)}°, ${pos.coords.longitude.toFixed(2)}°`,
          country: 'GPS Station',
          latitude: Number(pos.coords.latitude.toFixed(4)),
          longitude: Number(pos.coords.longitude.toFixed(4)),
        });
        setGeoLoading(false);
      },
      () => {
        setGeoLoading(false);
        setError('Location access was declined. Select a beach manually using Search.');
      },
      { timeout: 10000 }
    );
  };

  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'forecast', label: 'Forecast' },
    { id: 'tides', label: 'Tide & Swell' },
    { id: 'alerts', label: 'Session Alerts' },
    { id: 'widget', label: 'iOS Widget' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Bar Contract: Zone 1 (Wordmark) - Zone 2 (4 single-line links) - Zone 3 (1 Primary Action) */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#forecast"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('forecast');
            }}
            className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
          >
            KiteWindow
          </a>

          {/* Zone 2: 4 clean single-line navigation links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-sky-600 text-slate-900 dark:border-sky-400 dark:text-slate-50'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setBeachModalOpen(true)}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0"
            >
              Change Beach
            </button>
          </div>
        </div>

        {/* Mobile navigation row */}
        <div className="md:hidden border-t border-slate-100 dark:border-slate-800 px-4 flex items-center gap-5 overflow-x-auto">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-2.5 text-xs font-medium border-b-2 whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-sky-600 text-slate-900 dark:border-sky-400 dark:text-slate-50'
                    : 'border-transparent text-slate-500 dark:text-slate-400'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Workspace Toolbar (Beach Location & Display Controls) */}
      <div className="bg-white/60 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
            <button
              type="button"
              onClick={() => setBeachModalOpen(true)}
              className="inline-flex items-center gap-2 text-left group"
            >
              <MapPin className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <h1 className="text-base sm:text-lg font-display font-semibold text-slate-900 dark:text-slate-100 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
                {spot.name}
              </h1>
            </button>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {spot.region}
              {spot.country ? ` · ${spot.country}` : ''} · {spot.latitude.toFixed(2)}°,{' '}
              {spot.longitude.toFixed(2)}° · {rider.weightKg}kg {rider.board}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Wind Unit Segmented Control */}
            <div
              className="flex items-center gap-0.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
              role="group"
              aria-label="Wind speed unit"
            >
              {(['kn', 'kmh', 'mph'] as WindUnit[]).map((uOption) => (
                <button
                  key={uOption}
                  type="button"
                  onClick={() => setUnit(uOption)}
                  className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap ${
                    unit === uOption
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {unitLabel(uOption)}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => loadForecast(false)}
              disabled={loading}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
              aria-label="Refresh live forecast"
              title="Refresh live forecast"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Switch to Daylight mode' : 'Switch to Night Watch mode'}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {inAppToast && (
          <div
            role="status"
            className="mb-6 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl px-5 py-3.5 flex items-center justify-between gap-4"
          >
            <div>
              <div className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                {inAppToast.title}
              </div>
              <div className="text-xs text-emerald-800 dark:text-emerald-300 mt-0.5 font-mono">
                {inAppToast.body}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setInAppToast(null)}
              className="p-1 text-emerald-700 dark:text-emerald-300 hover:opacity-75"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {error && (
          <div className="mb-6 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-xl px-5 py-4 flex items-center justify-between gap-4">
            <span className="text-sm text-rose-800 dark:text-rose-300">{error}</span>
            <button
              type="button"
              onClick={() => loadForecast(false)}
              className="text-xs font-semibold text-rose-700 dark:text-rose-300 underline"
            >
              Retry
            </button>
          </div>
        )}

        {loading && !forecast ? (
          <div className="space-y-6 animate-pulse">
            <div className="h-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl" />
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              {[0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl"
                />
              ))}
            </div>
          </div>
        ) : forecast ? (
          <>
            {activeTab === 'forecast' && (
              <ForecastView
                forecast={forecast}
                unit={unit}
                prefs={prefs}
                onNavigateAlerts={() => setActiveTab('alerts')}
                onNavigateWidget={() => setActiveTab('widget')}
              />
            )}
            {activeTab === 'tides' && <TideSwellView forecast={forecast} />}
            {activeTab === 'alerts' && (
              <AlertsView
                forecast={forecast}
                unit={unit}
                rider={rider}
                prefs={prefs}
                notificationPermission={notificationPermission}
                onUpdateRider={setRider}
                onUpdatePrefs={setPrefs}
                onRequestNotificationPermission={handleRequestNotificationPermission}
                onSendTestNotification={handleSendTestNotification}
              />
            )}
            {activeTab === 'widget' && (
              <ScriptableWidgetView
                forecast={forecast}
                unit={unit}
                rider={rider}
                prefs={prefs}
              />
            )}
          </>
        ) : null}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>KiteWindow · Live Coastal Wind, Wave &amp; Tide Forecast</span>
          {forecast && (
            <span className="font-mono tabular-nums">
              Timezone: {forecast.timezone} · Updated {new Date(forecast.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>
      </footer>

      <BeachSelectorModal
        open={beachModalOpen}
        currentSpot={spot}
        onSelect={setSpot}
        onUseGeolocation={handleUseGeolocation}
        geoLoading={geoLoading}
        onClose={() => setBeachModalOpen(false)}
      />
    </div>
  );
}

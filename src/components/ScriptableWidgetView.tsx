import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Code2,
  Copy,
  Download,
  RefreshCw,
  Smartphone,
} from 'lucide-react';
import {
  AlertPreferences,
  ForecastPayload,
  RiderProfile,
  ScriptableWidgetPayload,
  WindUnit,
  buildScriptablePayload,
  unitLabel,
} from '../shared/kiteLogic';
import { buildWidgetApiUrl, generateScriptableCode } from '../lib/scriptableGenerator';

interface ScriptableWidgetViewProps {
  forecast: ForecastPayload;
  unit: WindUnit;
  rider: RiderProfile;
  prefs: AlertPreferences;
}

type WidgetSize = 'small' | 'medium' | 'large';
type FeedMode = 'github' | 'server';

export const ScriptableWidgetView: React.FC<ScriptableWidgetViewProps> = ({
  forecast,
  unit,
  rider,
  prefs,
}) => {
  const isGithubPages =
    typeof window !== 'undefined' && window.location.hostname.endsWith('github.io');
  const [widgetSize, setWidgetSize] = useState<WidgetSize>('medium');
  const [feedMode, setFeedMode] = useState<FeedMode>(isGithubPages ? 'github' : 'server');
  const [enableIosAlerts, setEnableIosAlerts] = useState(true);
  const [customOrigin, setCustomOrigin] = useState(() =>
    typeof window !== 'undefined' ? window.location.origin : ''
  );
  const [githubFeedUrl, setGithubFeedUrl] = useState(() => {
    if (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')) {
      const cleanPath = window.location.pathname.replace(/\/+$/, '');
      return `${window.location.origin}${cleanPath}/widget.json`;
    }
    return 'https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_REPO/main/public/widget.json';
  });
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [liveJson, setLiveJson] = useState<string | null>(null);
  const [testingEndpoint, setTestingEndpoint] = useState(false);

  const previewData: ScriptableWidgetPayload = useMemo(
    () => buildScriptablePayload(forecast, unit),
    [forecast, unit]
  );

  const effectiveOrigin = customOrigin.trim() || window.location.origin;

  const widgetApiUrl = useMemo(() => {
    if (feedMode === 'github') {
      return githubFeedUrl.trim();
    }
    return buildWidgetApiUrl(effectiveOrigin, forecast.spot, rider, prefs, unit);
  }, [feedMode, githubFeedUrl, effectiveOrigin, forecast.spot, rider, prefs, unit]);

  const appLaunchUrl = useMemo(() => {
    if (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')) {
      return window.location.href.split('#')[0];
    }
    return effectiveOrigin;
  }, [effectiveOrigin]);

  const scriptableCode = useMemo(
    () =>
      generateScriptableCode({
        apiUrl: widgetApiUrl,
        appUrl: appLaunchUrl,
        spotName: forecast.spot.name,
        enableIosAlerts,
      }),
    [widgetApiUrl, appLaunchUrl, forecast.spot.name, enableIosAlerts]
  );

  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(scriptableCode);
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyUrl = async () => {
    await navigator.clipboard.writeText(widgetApiUrl);
    setCopiedUrl(true);
    window.setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleDownloadJs = () => {
    const blob = new Blob([scriptableCode], { type: 'application/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'KiteWindow.js';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleTestLiveEndpoint = async () => {
    setTestingEndpoint(true);
    try {
      const targetUrl =
        feedMode === 'github' && !widgetApiUrl.includes('YOUR_USERNAME')
          ? widgetApiUrl
          : buildWidgetApiUrl(window.location.origin, forecast.spot, rider, prefs, unit);
      const res = await fetch(targetUrl);
      const json = await res.json();
      setLiveJson(JSON.stringify(json, null, 2));
    } catch {
      setLiveJson(JSON.stringify(previewData, null, 2));
    } finally {
      setTestingEndpoint(false);
    }
  };

  const u = unitLabel(unit);
  const statusTextColor =
    previewData.session.rating === 'epic'
      ? 'text-emerald-400'
      : previewData.session.rating === 'good'
        ? 'text-sky-400'
        : previewData.session.rating === 'marginal'
          ? 'text-amber-400'
          : previewData.session.rating === 'strong'
            ? 'text-rose-400'
            : 'text-slate-400';

  const waveStr =
    previewData.current.waveHeightM !== null
      ? `${previewData.current.waveHeightM.toFixed(1)}m${previewData.current.wavePeriodS ? ` @${Math.round(previewData.current.wavePeriodS)}s` : ''}`
      : '—';

  const tideStr =
    previewData.tide.currentM !== null
      ? `${previewData.tide.currentM >= 0 ? '+' : ''}${previewData.tide.currentM.toFixed(1)}m`
      : '—';

  return (
    <div className="space-y-6">
      {/* Top Grid: Live iOS Widget Preview + Installation Steps */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive iOS Home Screen Preview */}
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                iOS Home Screen Preview
              </h2>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(['small', 'medium', 'large'] as WidgetSize[]).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setWidgetSize(sz)}
                  className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors ${
                    widgetSize === sz
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          {/* Simulated iOS Home Screen Backdrop */}
          <div className="p-8 bg-gradient-to-br from-slate-200 via-sky-100 to-slate-300 dark:from-slate-950 dark:via-slate-900 dark:to-sky-950/60 flex flex-col items-center justify-center min-h-[360px]">
            <div
              className={`rounded-[26px] bg-gradient-to-b from-[#091526] to-[#0f2942] text-white shadow-2xl border border-white/10 p-4 flex flex-col justify-between transition-all ${
                widgetSize === 'small'
                  ? 'w-[172px] h-[172px]'
                  : widgetSize === 'medium'
                    ? 'w-full max-w-[356px] h-[172px]'
                    : 'w-full max-w-[356px] min-h-[344px]'
              }`}
            >
              {/* Widget Header */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold truncate">{previewData.spot.name}</span>
                <span className={`text-[11px] font-bold shrink-0 ${statusTextColor}`}>
                  {previewData.session.ratingLabel}
                </span>
              </div>

              {/* Hero Wind & Kite */}
              <div className="flex items-center justify-between gap-2 my-1">
                <div>
                  <div className="flex items-baseline gap-1">
                    <span
                      className={`font-bold tracking-tight tabular-nums ${
                        widgetSize === 'small' ? 'text-[28px]' : 'text-[34px]'
                      } leading-none`}
                    >
                      {previewData.current.wind}
                    </span>
                    <span className="text-[12px] font-medium text-sky-200">
                      {u} {previewData.current.cardinal}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                    Gusts {previewData.current.gust} {u}
                  </div>
                </div>

                <div className="text-right">
                  <div
                    className={`font-bold tabular-nums leading-none ${
                      widgetSize === 'small' ? 'text-[20px]' : 'text-[24px]'
                    } ${statusTextColor}`}
                  >
                    {previewData.gear.kite}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">Rec. Kite</div>
                </div>
              </div>

              {/* Metrics */}
              {widgetSize === 'small' ? (
                <div className="space-y-0.5">
                  <div className="text-[11px] font-medium text-slate-200 truncate">
                    {previewData.gear.wetsuit}
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono tabular-nums truncate">
                    Wave {waveStr} · Tide {tideStr}
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div className="min-w-0">
                      <div className="text-[10px] text-slate-400">Wetsuit</div>
                      <div className="text-[12px] font-semibold text-slate-100 truncate">
                        {previewData.gear.wetsuit}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] text-slate-400">Waves</div>
                      <div className="text-[12px] font-semibold text-sky-300 font-mono tabular-nums truncate">
                        {waveStr}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] text-slate-400 truncate">
                        Tide {previewData.tide.nextHigh ? `Hi ${previewData.tide.nextHigh.time}` : ''}
                      </div>
                      <div className="text-[12px] font-semibold text-slate-200 font-mono tabular-nums inline-flex items-center gap-0.5">
                        {tideStr}
                        {previewData.tide.trend === 'rising' && <ArrowUp className="w-3 h-3 text-teal-400" />}
                        {previewData.tide.trend === 'falling' && <ArrowDown className="w-3 h-3 text-slate-400" />}
                      </div>
                    </div>
                  </div>

                  {widgetSize === 'large' && (
                    <div className="mt-3 pt-2.5 border-t border-sky-900/70 space-y-1.5">
                      <div className="text-[10px] font-semibold text-slate-400">Next 4 Days</div>
                      {previewData.forecastDays.slice(0, 4).map((d) => (
                        <div
                          key={d.shortDate}
                          className="flex items-center justify-between text-[12px] font-mono tabular-nums"
                        >
                          <span className="text-slate-100 font-sans font-medium w-24 truncate">
                            {d.dayName} {d.shortDate}
                          </span>
                          <span className="text-sky-200">
                            {d.wind}/{d.gust} {u} {d.cardinal}
                          </span>
                          <span
                            className={`font-bold ${
                              d.rating === 'epic'
                                ? 'text-emerald-400'
                                : d.rating === 'good'
                                  ? 'text-sky-400'
                                  : 'text-slate-400'
                            }`}
                          >
                            {d.kite}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="pt-2 text-[10px] font-medium truncate">
                    {previewData.session.nextPerfectWindow ? (
                      <span className="text-emerald-400">
                        Next Perfect: {previewData.session.nextPerfectWindow.dayLabel}{' '}
                        {previewData.session.nextPerfectWindow.start}–
                        {previewData.session.nextPerfectWindow.end} (
                        {previewData.session.nextPerfectWindow.avgWind} {u},{' '}
                        {previewData.session.nextPerfectWindow.kite})
                      </span>
                    ) : (
                      <span className="text-slate-400">
                        Updated {previewData.current.time.slice(11, 16)} · Tap to open KiteWindow
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="mt-4 text-xs text-slate-600 dark:text-slate-400 font-medium">
              Live preview rendered with {forecast.spot.name} telemetry
            </div>
          </div>
        </section>

        {/* Configuration & Setup Guide */}
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Install on iPhone with Scriptable
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Your beach coordinates, rider weight ({rider.weightKg}kg), board ({rider.board}), and session thresholds are encoded right into your widget API URL.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setFeedMode('github')}
                className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  feedMode === 'github'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                GitHub Repo Feed (widget.json)
              </button>
              <button
                type="button"
                onClick={() => setFeedMode('server')}
                className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  feedMode === 'server'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                Live Server (/api/widget)
              </button>
            </div>

            {feedMode === 'github' ? (
              <div className="space-y-1.5">
                <label htmlFor="github-feed-url" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  GitHub Raw widget.json URL
                </label>
                <input
                  id="github-feed-url"
                  type="url"
                  value={githubFeedUrl}
                  onChange={(e) => setGithubFeedUrl(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            ) : (
              <div className="space-y-1.5">
                <label htmlFor="widget-host" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Deployed Server Base URL
                </label>
                <input
                  id="widget-host"
                  type="url"
                  value={customOrigin}
                  onChange={(e) => setCustomOrigin(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Personalized Widget JSON Feed
              </span>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 dark:text-sky-400 hover:text-sky-700"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedUrl ? 'Copied URL' : 'Copy Feed URL'}
              </button>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-600 dark:text-slate-400 break-all">
              {widgetApiUrl}
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={enableIosAlerts}
              onChange={(e) => setEnableIosAlerts(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
            <span>
              <span className="font-medium block">Trigger native iOS lock-screen notifications</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                When Scriptable refreshes in the background and conditions hit Perfect Session, send an iOS banner alert (max once per hour).
              </span>
            </span>
          </label>

          <ol className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-slate-100">01. Get Scriptable:</strong> Install the free <strong>Scriptable</strong> app from the iOS App Store.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-slate-100">02. Add the Script:</strong> Copy the code below (or download <code className="font-mono">KiteWindow.js</code>), open Scriptable, tap <strong>+</strong>, and paste it.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-slate-100">03. Add to Home Screen:</strong> Long-press your iPhone Home Screen, tap <strong>Edit → Add Widget → Scriptable</strong>, and choose Small, Medium, or Large.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-slate-100">04. Bind Script:</strong> Long-press the added widget, tap <strong>Edit Widget</strong>, and select <strong>KiteWindow</strong> as the Script.
            </li>
          </ol>
        </section>
      </div>

      {/* Scriptable JS Code & Live JSON Inspector */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Scriptable iOS Script (KiteWindow.js)
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleTestLiveEndpoint}
              disabled={testingEndpoint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${testingEndpoint ? 'animate-spin' : ''}`} />
              {testingEndpoint ? 'Fetching...' : 'Test Live JSON'}
            </button>
            <button
              type="button"
              onClick={handleDownloadJs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download .js
            </button>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCode ? 'Copied!' : 'Copy Script'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
          <div className={liveJson ? 'lg:col-span-7' : 'lg:col-span-12'}>
            <pre className="p-5 text-xs font-mono leading-relaxed text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-950 overflow-x-auto max-h-[420px]">
              <code>{scriptableCode}</code>
            </pre>
          </div>

          {liveJson && (
            <div className="lg:col-span-5 flex flex-col">
              <div className="px-4 py-2.5 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Live /api/widget Response
                </span>
                <button
                  type="button"
                  onClick={() => setLiveJson(null)}
                  className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                >
                  Close
                </button>
              </div>
              <pre className="p-4 text-[11px] font-mono leading-relaxed text-emerald-700 dark:text-emerald-300 bg-slate-50 dark:bg-slate-950 overflow-auto max-h-[380px] flex-1">
                <code>{liveJson}</code>
              </pre>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

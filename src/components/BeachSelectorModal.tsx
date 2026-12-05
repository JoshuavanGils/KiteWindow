import React, { useEffect, useState } from 'react';
import { Compass, MapPin, Search, X } from 'lucide-react';
import { BeachSpot, CURATED_BEACHES } from '../shared/kiteLogic';

interface BeachSelectorModalProps {
  open: boolean;
  currentSpot: BeachSpot;
  onSelect: (spot: BeachSpot) => void;
  onUseGeolocation: () => void;
  geoLoading: boolean;
  onClose: () => void;
}

export const BeachSelectorModal: React.FC<BeachSelectorModalProps> = ({
  open,
  currentSpot,
  onSelect,
  onUseGeolocation,
  geoLoading,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<BeachSpot[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchError(null);
      return;
    }

    const handle = window.setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const res = await fetch(`/api/beaches/search?q=${encodeURIComponent(trimmed)}`);
        const data = (await res.json()) as { results?: BeachSpot[]; error?: string };
        if (!res.ok) {
          setSearchError(data.error ?? 'Search failed.');
          setResults([]);
        } else {
          setResults(data.results ?? []);
        }
      } catch {
        setSearchError('Could not reach location search service.');
      } finally {
        setSearching(false);
      }
    }, 280);

    return () => window.clearTimeout(handle);
  }, [query, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 p-4 pt-16 sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Choose local beach"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Select Local Beach
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Search any coastal town worldwide or jump to your GPS location
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close beach selector"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search beach or coastal town (e.g. Tarifa, Zandvoort, Maui)..."
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
                autoFocus
              />
            </div>
            <button
              type="button"
              onClick={() => {
                onUseGeolocation();
                onClose();
              }}
              disabled={geoLoading}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Compass className="w-4 h-4" />
              {geoLoading ? 'Locating...' : 'Use GPS Location'}
            </button>
          </div>

          {query.trim().length >= 2 && (
            <div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                {searching ? 'Searching coastal stations...' : `Search Results (${results.length})`}
              </div>
              {searchError && (
                <div className="text-sm text-rose-600 dark:text-rose-400 py-2">{searchError}</div>
              )}
              {!searching && !searchError && results.length === 0 && (
                <div className="text-sm text-slate-500 dark:text-slate-400 py-3">
                  No matching locations found. Try a nearby coastal city name.
                </div>
              )}
              {results.length > 0 && (
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg max-h-56 overflow-y-auto">
                  {results.map((spot) => (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => {
                        onSelect(spot);
                        onClose();
                      }}
                      className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {spot.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {spot.region}{spot.country ? ` · ${spot.country}` : ''}
                        </div>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-slate-400 ml-4 shrink-0">
                        {spot.latitude.toFixed(2)}°, {spot.longitude.toFixed(2)}°
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              Popular Kite Beaches
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CURATED_BEACHES.map((spot) => {
                const isSelected =
                  Math.abs(spot.latitude - currentSpot.latitude) < 0.02 &&
                  Math.abs(spot.longitude - currentSpot.longitude) < 0.02;
                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => {
                      onSelect(spot);
                      onClose();
                    }}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-left transition-colors ${
                      isSelected
                        ? 'border-sky-600 bg-sky-50/70 dark:bg-sky-950/40 dark:border-sky-500'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <MapPin className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {spot.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {spot.region} · {spot.country}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

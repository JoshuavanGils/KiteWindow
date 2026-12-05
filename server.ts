import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  type AlertPreferences,
  type BeachSpot,
  type BoardType,
  CURATED_BEACHES,
  DEFAULT_ALERT_PREFERENCES,
  DEFAULT_RIDER_PROFILE,
  type RiderProfile,
  type WindUnit,
  buildForecastPayload,
  buildScriptablePayload,
} from './src/shared/kiteLogic.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_CACHE_ENTRIES = 200;

interface CachedWeatherEntry {
  fetchedAt: number;
  timezone: string;
  currentTimeIso?: string;
  weatherHourly: {
    time: string[];
    wind_speed_10m: number[];
    wind_gusts_10m: number[];
    wind_direction_10m: number[];
    temperature_2m: number[];
    apparent_temperature: number[];
    weather_code: number[];
    is_day: number[];
  };
  marineHourly?: {
    time: string[];
    wave_height?: Array<number | null>;
    wave_period?: Array<number | null>;
    wave_direction?: Array<number | null>;
    sea_surface_temperature?: Array<number | null>;
    sea_level_height_msl?: Array<number | null>;
  };
}

const weatherCache = new Map<string, CachedWeatherEntry>();

function clampNumber(raw: unknown, fallback: number, min: number, max: number): number {
  const n = typeof raw === 'string' ? Number(raw) : typeof raw === 'number' ? raw : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitizeLabel(raw: unknown, fallback: string, maxLen = 80): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F<>]/g, '').trim();
  return cleaned.length > 0 ? cleaned.slice(0, maxLen) : fallback;
}

function parseQueryConfig(query: express.Request['query']) {
  const defaultSpot = CURATED_BEACHES[0];

  const lat = clampNumber(query.lat, defaultSpot.latitude, -90, 90);
  const lon = clampNumber(query.lon, defaultSpot.longitude, -180, 180);
  const name = sanitizeLabel(query.name, defaultSpot.name);
  const region = sanitizeLabel(query.region, defaultSpot.region);
  const country = sanitizeLabel(query.country, defaultSpot.country);

  const coastFacingRaw = query.coastFacing !== undefined ? Number(query.coastFacing) : NaN;
  const coastFacingDeg = Number.isFinite(coastFacingRaw)
    ? ((coastFacingRaw % 360) + 360) % 360
    : undefined;

  const spot: BeachSpot = {
    id: `${lat.toFixed(3)}_${lon.toFixed(3)}`,
    name,
    region,
    country,
    latitude: lat,
    longitude: lon,
    coastFacingDeg,
  };

  const boardRaw = typeof query.board === 'string' ? query.board : DEFAULT_RIDER_PROFILE.board;
  const board: BoardType =
    boardRaw === 'surfboard' || boardRaw === 'foil' || boardRaw === 'twintip'
      ? boardRaw
      : 'twintip';

  const quiverRaw =
    typeof query.quiver === 'string'
      ? query.quiver
          .split(',')
          .map((v) => Number(v.trim()))
          .filter((v) => Number.isFinite(v) && v >= 3 && v <= 21)
      : DEFAULT_RIDER_PROFILE.quiverSizes;

  const rider: RiderProfile = {
    weightKg: clampNumber(query.weight, DEFAULT_RIDER_PROFILE.weightKg, 40, 140),
    board,
    quiverSizes: quiverRaw.length > 0 ? quiverRaw : DEFAULT_RIDER_PROFILE.quiverSizes,
  };

  const prefs: AlertPreferences = {
    enabled: query.alertsEnabled !== 'false',
    minWindKn: clampNumber(query.minWind, DEFAULT_ALERT_PREFERENCES.minWindKn, 6, 40),
    maxWindKn: clampNumber(query.maxWind, DEFAULT_ALERT_PREFERENCES.maxWindKn, 10, 50),
    maxGustSpreadKn: clampNumber(
      query.maxGustSpread,
      DEFAULT_ALERT_PREFERENCES.maxGustSpreadKn,
      2,
      25
    ),
    minWaveM: clampNumber(query.minWave, DEFAULT_ALERT_PREFERENCES.minWaveM, 0, 6),
    maxWaveM: clampNumber(query.maxWave, DEFAULT_ALERT_PREFERENCES.maxWaveM, 0.3, 10),
    daylightOnly: query.daylightOnly !== 'false',
    minDurationHours: Math.round(
      clampNumber(query.minDuration, DEFAULT_ALERT_PREFERENCES.minDurationHours, 1, 8)
    ),
  };

  if (prefs.maxWindKn < prefs.minWindKn) {
    prefs.maxWindKn = Math.min(50, prefs.minWindKn + 10);
  }

  const unitRaw = typeof query.unit === 'string' ? query.unit : 'kn';
  const unit: WindUnit =
    unitRaw === 'kmh' || unitRaw === 'mph' || unitRaw === 'kn' ? unitRaw : 'kn';

  return { spot, rider, prefs, unit };
}

async function fetchOpenMeteoData(lat: number, lon: number): Promise<CachedWeatherEntry> {
  const cacheKey = `${lat.toFixed(2)}:${lon.toFixed(2)}`;
  const cached = weatherCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached;
  }

  const weatherUrl = new URL('https://api.open-meteo.com/v1/forecast');
  weatherUrl.searchParams.set('latitude', lat.toFixed(4));
  weatherUrl.searchParams.set('longitude', lon.toFixed(4));
  weatherUrl.searchParams.set(
    'hourly',
    'wind_speed_10m,wind_gusts_10m,wind_direction_10m,temperature_2m,apparent_temperature,weather_code,is_day'
  );
  weatherUrl.searchParams.set('current', 'temperature_2m,wind_speed_10m,wind_gusts_10m,wind_direction_10m');
  weatherUrl.searchParams.set('wind_speed_unit', 'kn');
  weatherUrl.searchParams.set('forecast_days', '5');
  weatherUrl.searchParams.set('timezone', 'auto');

  const marineUrl = new URL('https://marine-api.open-meteo.com/v1/marine');
  marineUrl.searchParams.set('latitude', lat.toFixed(4));
  marineUrl.searchParams.set('longitude', lon.toFixed(4));
  marineUrl.searchParams.set(
    'hourly',
    'wave_height,wave_period,wave_direction,sea_surface_temperature,sea_level_height_msl'
  );
  marineUrl.searchParams.set('forecast_days', '5');
  marineUrl.searchParams.set('timezone', 'auto');

  const [weatherRes, marineRes] = await Promise.all([
    fetch(weatherUrl.toString(), { signal: AbortSignal.timeout(10000) }),
    fetch(marineUrl.toString(), { signal: AbortSignal.timeout(10000) }).catch(() => null),
  ]);

  if (!weatherRes.ok) {
    throw new Error(`Weather API responded with status ${weatherRes.status}`);
  }

  const weatherJson = (await weatherRes.json()) as {
    timezone?: string;
    current?: { time?: string };
    hourly?: CachedWeatherEntry['weatherHourly'];
  };

  if (!weatherJson.hourly || !Array.isArray(weatherJson.hourly.time)) {
    throw new Error('Weather API returned incomplete hourly forecast');
  }

  let marineHourly: CachedWeatherEntry['marineHourly'] | undefined;
  if (marineRes && marineRes.ok) {
    const marineJson = (await marineRes.json()) as {
      hourly?: CachedWeatherEntry['marineHourly'];
    };
    if (marineJson.hourly && Array.isArray(marineJson.hourly.time)) {
      marineHourly = marineJson.hourly;
    }
  }

  const entry: CachedWeatherEntry = {
    fetchedAt: Date.now(),
    timezone: weatherJson.timezone ?? 'UTC',
    currentTimeIso: weatherJson.current?.time,
    weatherHourly: weatherJson.hourly,
    marineHourly,
  };

  if (weatherCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = weatherCache.keys().next().value;
    if (firstKey) weatherCache.delete(firstKey);
  }
  weatherCache.set(cacheKey, entry);

  return entry;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.get('/api/beaches/search', async (req, res) => {
    const queryText = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (queryText.length < 2 || queryText.length > 80) {
      res.status(400).json({ error: 'Search query must be between 2 and 80 characters.' });
      return;
    }

    try {
      const geoUrl = new URL('https://geocoding-api.open-meteo.com/v1/search');
      geoUrl.searchParams.set('name', queryText);
      geoUrl.searchParams.set('count', '8');
      geoUrl.searchParams.set('language', 'en');
      geoUrl.searchParams.set('format', 'json');

      const geoRes = await fetch(geoUrl.toString(), { signal: AbortSignal.timeout(8000) });
      if (!geoRes.ok) {
        res.status(502).json({ error: 'Location search service temporarily unavailable.' });
        return;
      }

      const data = (await geoRes.json()) as {
        results?: Array<{
          id: number;
          name: string;
          admin1?: string;
          country?: string;
          latitude: number;
          longitude: number;
          timezone?: string;
        }>;
      };

      const results: BeachSpot[] = (data.results ?? []).map((item) => ({
        id: `geo_${item.id}`,
        name: item.name,
        region: item.admin1 ?? item.country ?? 'Coast',
        country: item.country ?? '',
        latitude: Number(item.latitude.toFixed(4)),
        longitude: Number(item.longitude.toFixed(4)),
        timezone: item.timezone,
      }));

      res.json({ results });
    } catch {
      res.status(502).json({ error: 'Failed to search coastal locations.' });
    }
  });

  app.get('/api/forecast', async (req, res) => {
    try {
      const { spot, rider, prefs } = parseQueryConfig(req.query);
      const raw = await fetchOpenMeteoData(spot.latitude, spot.longitude);
      const payload = buildForecastPayload(
        {
          spot: { ...spot, timezone: raw.timezone },
          timezone: raw.timezone,
          currentTimeIso: raw.currentTimeIso,
          weatherHourly: raw.weatherHourly,
          marineHourly: raw.marineHourly,
        },
        rider,
        prefs
      );
      res.json(payload);
    } catch (err) {
      console.error('Forecast fetch error:', err);
      res.status(502).json({ error: 'Unable to retrieve live coastal forecast.' });
    }
  });

  app.get('/api/widget', async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=300');
    try {
      const { spot, rider, prefs, unit } = parseQueryConfig(req.query);
      const raw = await fetchOpenMeteoData(spot.latitude, spot.longitude);
      const forecast = buildForecastPayload(
        {
          spot: { ...spot, timezone: raw.timezone },
          timezone: raw.timezone,
          currentTimeIso: raw.currentTimeIso,
          weatherHourly: raw.weatherHourly,
          marineHourly: raw.marineHourly,
        },
        rider,
        prefs
      );
      const widgetPayload = buildScriptablePayload(forecast, unit);
      res.json(widgetPayload);
    } catch (err) {
      console.error('Widget fetch error:', err);
      res.status(502).json({ error: 'Unable to retrieve widget forecast.' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KiteWindow server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();

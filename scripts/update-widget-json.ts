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
} from '../src/shared/kiteLogic.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  const defaultSpot = CURATED_BEACHES[0];

  const lat = Number(process.env.KITE_LAT ?? defaultSpot.latitude);
  const lon = Number(process.env.KITE_LON ?? defaultSpot.longitude);
  const spot: BeachSpot = {
    id: `${lat.toFixed(3)}_${lon.toFixed(3)}`,
    name: process.env.KITE_SPOT_NAME || defaultSpot.name,
    region: process.env.KITE_SPOT_REGION || defaultSpot.region,
    country: process.env.KITE_SPOT_COUNTRY || defaultSpot.country,
    latitude: lat,
    longitude: lon,
    coastFacingDeg: process.env.KITE_COAST_FACING
      ? Number(process.env.KITE_COAST_FACING)
      : defaultSpot.coastFacingDeg,
  };

  const boardRaw = process.env.KITE_BOARD ?? DEFAULT_RIDER_PROFILE.board;
  const board: BoardType =
    boardRaw === 'surfboard' || boardRaw === 'foil' || boardRaw === 'twintip'
      ? boardRaw
      : 'twintip';

  const rider: RiderProfile = {
    weightKg: Number(process.env.KITE_WEIGHT ?? DEFAULT_RIDER_PROFILE.weightKg),
    board,
    quiverSizes: process.env.KITE_QUIVER
      ? process.env.KITE_QUIVER.split(',').map(Number).filter(Number.isFinite)
      : DEFAULT_RIDER_PROFILE.quiverSizes,
  };

  const prefs: AlertPreferences = {
    ...DEFAULT_ALERT_PREFERENCES,
    minWindKn: Number(process.env.KITE_MIN_WIND ?? DEFAULT_ALERT_PREFERENCES.minWindKn),
    maxWindKn: Number(process.env.KITE_MAX_WIND ?? DEFAULT_ALERT_PREFERENCES.maxWindKn),
    maxGustSpreadKn: Number(
      process.env.KITE_MAX_GUST_SPREAD ?? DEFAULT_ALERT_PREFERENCES.maxGustSpreadKn
    ),
    maxWaveM: Number(process.env.KITE_MAX_WAVE ?? DEFAULT_ALERT_PREFERENCES.maxWaveM),
    minDurationHours: Number(
      process.env.KITE_MIN_DURATION ?? DEFAULT_ALERT_PREFERENCES.minDurationHours
    ),
  };

  const unitRaw = process.env.KITE_UNIT ?? 'kn';
  const unit: WindUnit =
    unitRaw === 'kmh' || unitRaw === 'mph' || unitRaw === 'kn' ? unitRaw : 'kn';

  const weatherUrl = new URL('https://api.open-meteo.com/v1/forecast');
  weatherUrl.searchParams.set('latitude', spot.latitude.toFixed(4));
  weatherUrl.searchParams.set('longitude', spot.longitude.toFixed(4));
  weatherUrl.searchParams.set(
    'hourly',
    'wind_speed_10m,wind_gusts_10m,wind_direction_10m,temperature_2m,apparent_temperature,weather_code,is_day'
  );
  weatherUrl.searchParams.set('current', 'temperature_2m,wind_speed_10m,wind_gusts_10m,wind_direction_10m');
  weatherUrl.searchParams.set('wind_speed_unit', 'kn');
  weatherUrl.searchParams.set('forecast_days', '5');
  weatherUrl.searchParams.set('timezone', 'auto');

  const marineUrl = new URL('https://marine-api.open-meteo.com/v1/marine');
  marineUrl.searchParams.set('latitude', spot.latitude.toFixed(4));
  marineUrl.searchParams.set('longitude', spot.longitude.toFixed(4));
  marineUrl.searchParams.set(
    'hourly',
    'wave_height,wave_period,wave_direction,sea_surface_temperature,sea_level_height_msl'
  );
  marineUrl.searchParams.set('forecast_days', '5');
  marineUrl.searchParams.set('timezone', 'auto');

  const [weatherRes, marineRes] = await Promise.all([
    fetch(weatherUrl.toString(), { signal: AbortSignal.timeout(15000) }),
    fetch(marineUrl.toString(), { signal: AbortSignal.timeout(15000) }).catch(() => null),
  ]);

  if (!weatherRes.ok) {
    throw new Error(`Weather API failed with status ${weatherRes.status}`);
  }

  const weatherJson = await weatherRes.json();
  const marineJson = marineRes && marineRes.ok ? await marineRes.json() : null;

  const forecast = buildForecastPayload(
    {
      spot: { ...spot, timezone: weatherJson.timezone ?? 'UTC' },
      timezone: weatherJson.timezone ?? 'UTC',
      currentTimeIso: weatherJson.current?.time,
      weatherHourly: weatherJson.hourly,
      marineHourly: marineJson?.hourly,
    },
    rider,
    prefs
  );

  const widgetPayload = buildScriptablePayload(forecast, unit);
  const outDir = path.resolve(__dirname, '../public');
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, 'widget.json');
  fs.writeFileSync(outFile, JSON.stringify(widgetPayload, null, 2) + '\n', 'utf8');
  console.log(`Updated ${outFile} for ${spot.name} (${widgetPayload.current.wind} ${unit})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

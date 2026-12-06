import {
  AlertPreferences,
  BeachSpot,
  ForecastPayload,
  RiderProfile,
  buildForecastPayload,
} from '../shared/kiteLogic';

export async function fetchForecastWithFallback(
  spot: BeachSpot,
  rider: RiderProfile,
  prefs: AlertPreferences
): Promise<ForecastPayload> {
  // 1. Try local/hosted backend API first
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
    const ct = res.headers.get('content-type') ?? '';
    if (res.ok && ct.includes('application/json')) {
      return (await res.json()) as ForecastPayload;
    }
  } catch {
    // Fall through to direct Open-Meteo browser fetch (e.g. GitHub Pages static hosting)
  }

  // 2. Direct Open-Meteo fallback (CORS-enabled public marine & weather APIs)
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
    fetch(weatherUrl.toString()),
    fetch(marineUrl.toString()).catch(() => null),
  ]);

  if (!weatherRes.ok) {
    throw new Error('Could not load beach forecast');
  }

  const weatherJson = await weatherRes.json();
  const marineJson = marineRes && marineRes.ok ? await marineRes.json() : null;

  return buildForecastPayload(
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
}

export async function searchBeachesWithFallback(queryText: string): Promise<BeachSpot[]> {
  try {
    const res = await fetch(`/api/beaches/search?q=${encodeURIComponent(queryText)}`);
    const ct = res.headers.get('content-type') ?? '';
    if (res.ok && ct.includes('application/json')) {
      const data = (await res.json()) as { results?: BeachSpot[] };
      return data.results ?? [];
    }
  } catch {
    // Fall through to direct Open-Meteo geocoding
  }

  const geoUrl = new URL('https://geocoding-api.open-meteo.com/v1/search');
  geoUrl.searchParams.set('name', queryText);
  geoUrl.searchParams.set('count', '8');
  geoUrl.searchParams.set('language', 'en');
  geoUrl.searchParams.set('format', 'json');

  const geoRes = await fetch(geoUrl.toString());
  if (!geoRes.ok) {
    throw new Error('Location search service temporarily unavailable.');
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

  return (data.results ?? []).map((item) => ({
    id: `geo_${item.id}`,
    name: item.name,
    region: item.admin1 ?? item.country ?? 'Coast',
    country: item.country ?? '',
    latitude: Number(item.latitude.toFixed(4)),
    longitude: Number(item.longitude.toFixed(4)),
    timezone: item.timezone,
  }));
}

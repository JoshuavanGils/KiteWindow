export type BoardType = 'twintip' | 'surfboard' | 'foil';
export type WindUnit = 'kn' | 'kmh' | 'mph';
export type SessionRating = 'epic' | 'good' | 'marginal' | 'light' | 'strong';
export type TideTrend = 'rising' | 'falling' | 'high-slack' | 'low-slack';

export interface BeachSpot {
  id: string;
  name: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  coastFacingDeg?: number; // Direction the beach faces into the sea (e.g. 290 = WNW facing North Sea)
}

export interface RiderProfile {
  weightKg: number;
  board: BoardType;
  quiverSizes: number[];
}

export interface AlertPreferences {
  enabled: boolean;
  minWindKn: number;
  maxWindKn: number;
  maxGustSpreadKn: number;
  minWaveM: number;
  maxWaveM: number;
  daylightOnly: boolean;
  minDurationHours: number;
}

export interface GearRecommendation {
  kiteSizeM: number | null;
  backupKiteSizeM: number | null;
  kiteLabel: string;
  inUserQuiver: boolean;
  wetsuitLabel: string;
  wetsuitThickness: string;
  accessories: string[];
}

export interface HourlyForecast {
  time: string; // ISO local string e.g. 2026-12-05T14:00
  dateKey: string; // YYYY-MM-DD
  hourLabel: string; // 14:00
  isDay: boolean;
  windKn: number;
  gustKn: number;
  windDirDeg: number;
  windCardinal: string;
  windAspect: string | null; // Onshore / Sideshore / Offshore if coastFacingDeg known
  airTempC: number;
  feelsLikeC: number;
  waterTempC: number | null;
  waveHeightM: number | null;
  wavePeriodS: number | null;
  waveDirDeg: number | null;
  tideHeightM: number | null;
  tideTrend: TideTrend | null;
  weatherCode: number;
  weatherLabel: string;
  rating: SessionRating;
  ratingLabel: string;
  isPerfect: boolean;
  gear: GearRecommendation;
}

export interface TideEvent {
  time: string;
  hourLabel: string;
  dateKey: string;
  type: 'high' | 'low';
  heightM: number;
}

export interface SessionWindow {
  id: string;
  dateKey: string;
  dayLabel: string;
  startTime: string;
  endTime: string;
  startHourLabel: string;
  endHourLabel: string;
  durationHours: number;
  avgWindKn: number;
  peakGustKn: number;
  dominantCardinal: string;
  avgWaveM: number | null;
  recommendedKite: string;
  recommendedWetsuit: string;
  quality: 'epic' | 'good';
}

export interface DailySummary {
  dateKey: string;
  dayName: string;
  shortDate: string;
  peakWindKn: number;
  peakGustKn: number;
  avgDayWindKn: number;
  dominantDirDeg: number;
  dominantCardinal: string;
  maxWaveM: number | null;
  avgWavePeriodS: number | null;
  minAirTempC: number;
  maxAirTempC: number;
  avgWaterTempC: number | null;
  bestHour: HourlyForecast;
  bestKiteLabel: string;
  wetsuitSummary: string;
  rideableHours: number;
  perfectHours: number;
  rating: SessionRating;
  ratingLabel: string;
  tides: TideEvent[];
}

export interface ForecastPayload {
  spot: BeachSpot;
  timezone: string;
  fetchedAt: string;
  current: HourlyForecast;
  hourly: HourlyForecast[];
  days: DailySummary[];
  tides: TideEvent[];
  nextHighTide: TideEvent | null;
  nextLowTide: TideEvent | null;
  perfectWindows: SessionWindow[];
}

export interface ScriptableWidgetPayload {
  spot: {
    name: string;
    region: string;
    latitude: number;
    longitude: number;
  };
  updatedAt: string;
  timezone: string;
  unit: WindUnit;
  current: {
    time: string;
    wind: number;
    gust: number;
    windKn: number;
    gustKn: number;
    directionDeg: number;
    cardinal: string;
    aspect: string | null;
    airTempC: number;
    waterTempC: number | null;
    weatherLabel: string;
    waveHeightM: number | null;
    wavePeriodS: number | null;
    tideHeightM: number | null;
    tideTrend: TideTrend | null;
  };
  gear: {
    kite: string;
    backupKite: string | null;
    wetsuit: string;
    accessories: string[];
  };
  tide: {
    currentM: number | null;
    trend: TideTrend | null;
    nextHigh: { time: string; heightM: number } | null;
    nextLow: { time: string; heightM: number } | null;
  };
  session: {
    rating: SessionRating;
    ratingLabel: string;
    isPerfect: boolean;
    nextPerfectWindow: {
      dayLabel: string;
      start: string;
      end: string;
      avgWind: number;
      kite: string;
    } | null;
  };
  forecastDays: Array<{
    dayName: string;
    shortDate: string;
    wind: number;
    gust: number;
    cardinal: string;
    waveM: number | null;
    kite: string;
    wetsuit: string;
    rating: SessionRating;
    isPerfect: boolean;
  }>;
}

export const CURATED_BEACHES: BeachSpot[] = [
  {
    id: 'zandvoort',
    name: 'Zandvoort aan Zee',
    region: 'North Holland',
    country: 'Netherlands',
    latitude: 52.3749,
    longitude: 4.5255,
    coastFacingDeg: 285,
  },
  {
    id: 'scheveningen',
    name: 'Scheveningen',
    region: 'South Holland',
    country: 'Netherlands',
    latitude: 52.1086,
    longitude: 4.2698,
    coastFacingDeg: 300,
  },
  {
    id: 'brouwersdam',
    name: 'Brouwersdam',
    region: 'Zeeland',
    country: 'Netherlands',
    latitude: 51.7662,
    longitude: 3.8414,
    coastFacingDeg: 295,
  },
  {
    id: 'tarifa',
    name: 'Tarifa (Los Lances)',
    region: 'Andalusia',
    country: 'Spain',
    latitude: 36.0267,
    longitude: -5.6224,
    coastFacingDeg: 225,
  },
  {
    id: 'blouberg',
    name: 'Bloubergstrand',
    region: 'Western Cape',
    country: 'South Africa',
    latitude: -33.8027,
    longitude: 18.4631,
    coastFacingDeg: 255,
  },
  {
    id: 'kanaha',
    name: 'Kanaha Beach',
    region: 'Maui, Hawaii',
    country: 'United States',
    latitude: 20.8994,
    longitude: -156.4536,
    coastFacingDeg: 10,
  },
  {
    id: 'hood-river',
    name: 'Hood River Event Site',
    region: 'Oregon',
    country: 'United States',
    latitude: 45.7145,
    longitude: -121.5112,
    coastFacingDeg: 0,
  },
  {
    id: 'cabarete',
    name: 'Cabarete (Kite Beach)',
    region: 'Puerto Plata',
    country: 'Dominican Republic',
    latitude: 19.7574,
    longitude: -70.4227,
    coastFacingDeg: 25,
  },
];

export const DEFAULT_RIDER_PROFILE: RiderProfile = {
  weightKg: 75,
  board: 'twintip',
  quiverSizes: [7, 9, 12],
};

export const DEFAULT_ALERT_PREFERENCES: AlertPreferences = {
  enabled: true,
  minWindKn: 15,
  maxWindKn: 30,
  maxGustSpreadKn: 10,
  minWaveM: 0,
  maxWaveM: 3.5,
  daylightOnly: true,
  minDurationHours: 2,
};

const STANDARD_KITE_SIZES = [5, 6, 7, 8, 9, 10, 11, 12, 13.5, 15, 17];
const CARDINALS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];

export function degreesToCardinal(deg: number): string {
  const normalized = ((deg % 360) + 360) % 360;
  const idx = Math.round(normalized / 22.5) % 16;
  return CARDINALS[idx];
}

export function getWindAspect(windDirDeg: number, coastFacingDeg?: number): string | null {
  if (coastFacingDeg === undefined || coastFacingDeg === null || Number.isNaN(coastFacingDeg)) {
    return null;
  }
  // Wind direction is where wind comes FROM. If wind comes from the sea (same angle as coastFacingDeg), it's Onshore.
  const diff = Math.abs((((windDirDeg - coastFacingDeg) % 360) + 540) % 360 - 180);
  if (diff <= 30) return 'Onshore';
  if (diff <= 65) return 'Side-Onshore';
  if (diff <= 115) return 'Sideshore';
  if (diff <= 150) return 'Side-Offshore';
  return 'Offshore';
}

export function convertWind(knots: number, unit: WindUnit): number {
  if (unit === 'kmh') return Math.round(knots * 1.852);
  if (unit === 'mph') return Math.round(knots * 1.15078);
  return Math.round(knots);
}

export function unitLabel(unit: WindUnit): string {
  if (unit === 'kmh') return 'km/h';
  if (unit === 'mph') return 'mph';
  return 'kts';
}

export function weatherCodeToLabel(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code === 1) return 'Mainly Clear';
  if (code === 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Coastal Fog';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snow';
  if (code >= 80 && code <= 82) return 'Rain Showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Variable';
}

export function calculateGearRecommendation(
  windKn: number,
  gustKn: number,
  airTempC: number,
  waterTempC: number | null,
  rider: RiderProfile
): GearRecommendation {
  // Effective wind accounts slightly for gusts while prioritizing base sustained wind
  const effectiveWind = windKn + Math.max(0, gustKn - windKn) * 0.25;

  const minRideable = rider.board === 'foil' ? 8 : rider.board === 'surfboard' ? 11 : 11;
  const maxSafeGust = rider.board === 'foil' ? 32 : 40;

  let kiteSizeM: number | null = null;
  let backupKiteSizeM: number | null = null;
  let kiteLabel = 'Too Light';
  let inUserQuiver = false;

  if (gustKn > maxSafeGust || windKn > 36) {
    kiteLabel = 'Too Strong';
  } else if (effectiveWind >= minRideable) {
    const boardFactor = rider.board === 'foil' ? 0.66 : rider.board === 'surfboard' ? 0.91 : 1.0;
    const rawSize = (rider.weightKg / effectiveWind) * 2.22 * boardFactor;

    // Find closest standard kite size
    let best = STANDARD_KITE_SIZES[0];
    let bestDiff = Infinity;
    for (const s of STANDARD_KITE_SIZES) {
      const diff = Math.abs(s - rawSize);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = s;
      }
    }

    kiteSizeM = best;
    // Backup size one step up or down depending on rounding direction
    const bestIdx = STANDARD_KITE_SIZES.indexOf(best);
    if (rawSize > best && bestIdx < STANDARD_KITE_SIZES.length - 1) {
      backupKiteSizeM = STANDARD_KITE_SIZES[bestIdx + 1];
    } else if (rawSize < best && bestIdx > 0) {
      backupKiteSizeM = STANDARD_KITE_SIZES[bestIdx - 1];
    }

    kiteLabel = `${best}m²`;
    inUserQuiver = rider.quiverSizes.includes(best);
  }

  // Wetsuit calculation from water temp (fallback to air temp - 3°C if marine SST missing)
  const effectiveWater = waterTempC !== null ? waterTempC : Math.max(4, airTempC - 2);
  const windChillPenalty = windKn >= 20 && airTempC < 16 ? 1.5 : 0;
  const thermalScore = effectiveWater - windChillPenalty * 0.5 + (airTempC - effectiveWater) * 0.15;

  let wetsuitThickness = '4/3mm';
  let wetsuitLabel = '4/3mm Fullsuit';
  const accessories: string[] = [];

  if (thermalScore < 7.5) {
    wetsuitThickness = '6/5mm';
    wetsuitLabel = '6/5mm Hooded Full';
    accessories.push('5mm Boots', 'Neoprene Gloves');
  } else if (thermalScore < 11.5) {
    wetsuitThickness = '5/4mm';
    wetsuitLabel = '5/4mm Fullsuit';
    accessories.push('5mm Boots');
    if (airTempC < 11) accessories.push('Hood', 'Gloves');
  } else if (thermalScore < 15.0) {
    wetsuitThickness = '4/3mm';
    wetsuitLabel = '4/3mm Fullsuit';
    if (effectiveWater < 13.5 || airTempC < 13) accessories.push('3mm Boots');
  } else if (thermalScore < 18.5) {
    wetsuitThickness = '3/2mm';
    wetsuitLabel = '3/2mm Fullsuit';
  } else if (thermalScore < 21.5) {
    wetsuitThickness = '2mm';
    wetsuitLabel = '2mm Shorty / Springsuit';
  } else if (thermalScore < 24.5) {
    wetsuitThickness = '1.5mm';
    wetsuitLabel = 'Lycra + 1.5mm Top';
  } else {
    wetsuitThickness = 'Rashguard';
    wetsuitLabel = 'Boardshorts & UV Rashguard';
  }

  return {
    kiteSizeM,
    backupKiteSizeM,
    kiteLabel,
    inUserQuiver,
    wetsuitLabel,
    wetsuitThickness,
    accessories,
  };
}

export function evaluateHourRating(
  windKn: number,
  gustKn: number,
  waveHeightM: number | null,
  weatherCode: number,
  isDay: boolean,
  rider: RiderProfile,
  prefs: AlertPreferences
): { rating: SessionRating; ratingLabel: string; isPerfect: boolean } {
  const minRideable = rider.board === 'foil' ? 8 : 11;
  const gustSpread = Math.max(0, gustKn - windKn);

  if (gustKn > 38 || windKn > 34 || weatherCode >= 95) {
    return { rating: 'strong', ratingLabel: weatherCode >= 95 ? 'Storm Risk' : 'Too Strong', isPerfect: false };
  }
  if (windKn < minRideable) {
    return { rating: 'light', ratingLabel: 'Too Light', isPerfect: false };
  }

  const waveOk =
    waveHeightM === null ||
    (waveHeightM >= prefs.minWaveM && waveHeightM <= prefs.maxWaveM);
  const daylightOk = !prefs.daylightOnly || isDay;
  const inPreferredWind = windKn >= prefs.minWindKn && windKn <= prefs.maxWindKn;
  const steadyEnough = gustSpread <= prefs.maxGustSpreadKn;

  if (inPreferredWind && steadyEnough && waveOk && daylightOk) {
    // Extra steady or ideal middle of range => Epic
    const midWind = (prefs.minWindKn + prefs.maxWindKn) / 2;
    const isEpic = Math.abs(windKn - midWind) <= 5 && gustSpread <= Math.max(6, prefs.maxGustSpreadKn - 2);
    return {
      rating: isEpic ? 'epic' : 'good',
      ratingLabel: isEpic ? 'Perfect Session' : 'Good Window',
      isPerfect: true,
    };
  }

  if (windKn >= minRideable && gustSpread <= prefs.maxGustSpreadKn + 4) {
    return { rating: 'good', ratingLabel: 'Rideable', isPerfect: false };
  }

  return { rating: 'marginal', ratingLabel: 'Gusty / Marginal', isPerfect: false };
}

export function detectTideEvents(
  times: string[],
  heights: Array<number | null>
): { events: TideEvent[]; trends: Array<TideTrend | null> } {
  const events: TideEvent[] = [];
  const trends: Array<TideTrend | null> = new Array(times.length).fill(null);

  for (let i = 0; i < times.length; i++) {
    const prev = i > 0 ? heights[i - 1] : null;
    const curr = heights[i];
    const next = i < heights.length - 1 ? heights[i + 1] : null;

    if (curr === null) continue;

    if (prev !== null && next !== null) {
      if (curr >= prev && curr > next) {
        events.push({
          time: times[i],
          hourLabel: times[i].slice(11, 16),
          dateKey: times[i].slice(0, 10),
          type: 'high',
          heightM: Number(curr.toFixed(2)),
        });
        trends[i] = 'high-slack';
      } else if (curr <= prev && curr < next) {
        events.push({
          time: times[i],
          hourLabel: times[i].slice(11, 16),
          dateKey: times[i].slice(0, 10),
          type: 'low',
          heightM: Number(curr.toFixed(2)),
        });
        trends[i] = 'low-slack';
      } else if (next > prev) {
        trends[i] = 'rising';
      } else {
        trends[i] = 'falling';
      }
    } else if (next !== null) {
      trends[i] = next >= curr ? 'rising' : 'falling';
    } else if (prev !== null) {
      trends[i] = curr >= prev ? 'rising' : 'falling';
    }
  }

  return { events, trends };
}

function formatDayLabel(dateKey: string): { dayName: string; shortDate: string } {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const dayName = dt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
  const shortDate = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  return { dayName, shortDate };
}

export interface RawOpenMeteoInput {
  spot: BeachSpot;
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

export function buildForecastPayload(
  raw: RawOpenMeteoInput,
  rider: RiderProfile,
  prefs: AlertPreferences
): ForecastPayload {
  const { weatherHourly, marineHourly, spot, timezone } = raw;
  const marineMap = new Map<string, number>();
  if (marineHourly?.time) {
    marineHourly.time.forEach((t, idx) => marineMap.set(t, idx));
  }

  const alignedTides: Array<number | null> = weatherHourly.time.map((t) => {
    const idx = marineMap.get(t);
    if (idx === undefined) return null;
    const val = marineHourly?.sea_level_height_msl?.[idx];
    return typeof val === 'number' && Number.isFinite(val) ? Number(val.toFixed(2)) : null;
  });

  const { events: tideEvents, trends: tideTrends } = detectTideEvents(weatherHourly.time, alignedTides);

  const hourly: HourlyForecast[] = weatherHourly.time.map((t, i) => {
    const mIdx = marineMap.get(t);
    const windKn = Number((weatherHourly.wind_speed_10m[i] ?? 0).toFixed(1));
    const gustKn = Number((weatherHourly.wind_gusts_10m[i] ?? windKn).toFixed(1));
    const windDirDeg = Math.round(weatherHourly.wind_direction_10m[i] ?? 0);
    const airTempC = Number((weatherHourly.temperature_2m[i] ?? 15).toFixed(1));
    const feelsLikeC = Number((weatherHourly.apparent_temperature[i] ?? airTempC).toFixed(1));
    const weatherCode = weatherHourly.weather_code[i] ?? 0;
    const isDay = (weatherHourly.is_day[i] ?? 1) === 1;

    const waterRaw = mIdx !== undefined ? marineHourly?.sea_surface_temperature?.[mIdx] : null;
    const waterTempC = typeof waterRaw === 'number' && Number.isFinite(waterRaw) ? Number(waterRaw.toFixed(1)) : null;

    const waveRaw = mIdx !== undefined ? marineHourly?.wave_height?.[mIdx] : null;
    const waveHeightM = typeof waveRaw === 'number' && Number.isFinite(waveRaw) ? Number(waveRaw.toFixed(2)) : null;

    const periodRaw = mIdx !== undefined ? marineHourly?.wave_period?.[mIdx] : null;
    const wavePeriodS = typeof periodRaw === 'number' && Number.isFinite(periodRaw) ? Number(periodRaw.toFixed(1)) : null;

    const waveDirRaw = mIdx !== undefined ? marineHourly?.wave_direction?.[mIdx] : null;
    const waveDirDeg = typeof waveDirRaw === 'number' && Number.isFinite(waveDirRaw) ? Math.round(waveDirRaw) : null;

    const gear = calculateGearRecommendation(windKn, gustKn, airTempC, waterTempC, rider);
    const evalRes = evaluateHourRating(windKn, gustKn, waveHeightM, weatherCode, isDay, rider, prefs);

    return {
      time: t,
      dateKey: t.slice(0, 10),
      hourLabel: t.slice(11, 16),
      isDay,
      windKn,
      gustKn,
      windDirDeg,
      windCardinal: degreesToCardinal(windDirDeg),
      windAspect: getWindAspect(windDirDeg, spot.coastFacingDeg),
      airTempC,
      feelsLikeC,
      waterTempC,
      waveHeightM,
      wavePeriodS,
      waveDirDeg,
      tideHeightM: alignedTides[i],
      tideTrend: tideTrends[i],
      weatherCode,
      weatherLabel: weatherCodeToLabel(weatherCode),
      rating: evalRes.rating,
      ratingLabel: evalRes.ratingLabel,
      isPerfect: evalRes.isPerfect,
      gear,
    };
  });

  // Find current hour index matching currentTimeIso (or closest)
  let currentIndex = 0;
  if (raw.currentTimeIso) {
    const targetPrefix = raw.currentTimeIso.slice(0, 13);
    const foundIdx = hourly.findIndex((h) => h.time.startsWith(targetPrefix));
    if (foundIdx >= 0) currentIndex = foundIdx;
  }
  const current = hourly[currentIndex] ?? hourly[0];

  // Group into days (up to 5 days)
  const dayBuckets = new Map<string, HourlyForecast[]>();
  for (const h of hourly) {
    const arr = dayBuckets.get(h.dateKey) ?? [];
    arr.push(h);
    dayBuckets.set(h.dateKey, arr);
  }

  const days: DailySummary[] = [];
  for (const [dateKey, list] of dayBuckets.entries()) {
    const { dayName, shortDate } = formatDayLabel(dateKey);
    const dayHours = list.filter((h) => h.isDay);
    const activeSet = dayHours.length > 0 ? dayHours : list;

    let peakWindKn = 0;
    let peakGustKn = 0;
    let windSum = 0;
    let dirSin = 0;
    let dirCos = 0;
    let maxWaveM: number | null = null;
    let periodSum = 0;
    let periodCount = 0;
    let minAir = Infinity;
    let maxAir = -Infinity;
    let waterSum = 0;
    let waterCount = 0;
    let rideableHours = 0;
    let perfectHours = 0;

    let bestHour = activeSet[0];
    const ratingScore = (r: SessionRating) =>
      r === 'epic' ? 4 : r === 'good' ? 3 : r === 'marginal' ? 2 : r === 'light' ? 1 : 0;

    for (const h of list) {
      if (h.windKn > peakWindKn) peakWindKn = h.windKn;
      if (h.gustKn > peakGustKn) peakGustKn = h.gustKn;
      if (h.airTempC < minAir) minAir = h.airTempC;
      if (h.airTempC > maxAir) maxAir = h.airTempC;
      if (h.waveHeightM !== null) {
        maxWaveM = maxWaveM === null ? h.waveHeightM : Math.max(maxWaveM, h.waveHeightM);
      }
      if (h.wavePeriodS !== null) {
        periodSum += h.wavePeriodS;
        periodCount++;
      }
      if (h.waterTempC !== null) {
        waterSum += h.waterTempC;
        waterCount++;
      }
      if (h.isDay && (h.rating === 'epic' || h.rating === 'good')) {
        rideableHours++;
      }
      if (h.isPerfect) {
        perfectHours++;
      }
    }

    for (const h of activeSet) {
      windSum += h.windKn;
      const rad = (h.windDirDeg * Math.PI) / 180;
      dirSin += Math.sin(rad) * h.windKn;
      dirCos += Math.cos(rad) * h.windKn;

      const currScore = ratingScore(h.rating) * 100 + h.windKn;
      const bestScore = ratingScore(bestHour.rating) * 100 + bestHour.windKn;
      if (currScore > bestScore) {
        bestHour = h;
      }
    }

    const dominantDirDeg = ((Math.round((Math.atan2(dirSin, dirCos) * 180) / Math.PI) % 360) + 360) % 360;
    const dayRating = bestHour.rating;
    const dayRatingLabel =
      perfectHours >= prefs.minDurationHours
        ? 'Perfect Window'
        : dayRating === 'good'
          ? 'Rideable'
          : bestHour.ratingLabel;

    days.push({
      dateKey,
      dayName,
      shortDate,
      peakWindKn: Math.round(peakWindKn),
      peakGustKn: Math.round(peakGustKn),
      avgDayWindKn: Math.round(windSum / activeSet.length),
      dominantDirDeg,
      dominantCardinal: degreesToCardinal(dominantDirDeg),
      maxWaveM: maxWaveM !== null ? Number(maxWaveM.toFixed(1)) : null,
      avgWavePeriodS: periodCount > 0 ? Number((periodSum / periodCount).toFixed(0)) : null,
      minAirTempC: Math.round(minAir),
      maxAirTempC: Math.round(maxAir),
      avgWaterTempC: waterCount > 0 ? Number((waterSum / waterCount).toFixed(1)) : null,
      bestHour,
      bestKiteLabel: bestHour.gear.kiteLabel,
      wetsuitSummary: bestHour.gear.wetsuitLabel,
      rideableHours,
      perfectHours,
      rating: dayRating,
      ratingLabel: dayRatingLabel,
      tides: tideEvents.filter((te) => te.dateKey === dateKey),
    });
  }

  // Detect contiguous perfect session windows from current hour onward
  const perfectWindows: SessionWindow[] = [];
  let run: HourlyForecast[] = [];

  const flushRun = () => {
    if (run.length >= prefs.minDurationHours) {
      const first = run[0];
      const last = run[run.length - 1];
      const { dayName, shortDate } = formatDayLabel(first.dateKey);
      const avgWind = Math.round(run.reduce((acc, h) => acc + h.windKn, 0) / run.length);
      const peakGust = Math.round(Math.max(...run.map((h) => h.gustKn)));
      const waves = run.map((h) => h.waveHeightM).filter((v): v is number => v !== null);
      const avgWaveM = waves.length > 0 ? Number((waves.reduce((a, b) => a + b, 0) / waves.length).toFixed(1)) : null;
      const mid = run[Math.floor(run.length / 2)];
      const hasEpic = run.some((h) => h.rating === 'epic');

      // End time + 1h display
      const endHourNum = (parseInt(last.hourLabel.slice(0, 2), 10) + 1) % 24;
      const endHourLabel = `${String(endHourNum).padStart(2, '0')}:00`;

      perfectWindows.push({
        id: `${first.time}-${last.time}`,
        dateKey: first.dateKey,
        dayLabel: `${dayName}, ${shortDate}`,
        startTime: first.time,
        endTime: last.time,
        startHourLabel: first.hourLabel,
        endHourLabel,
        durationHours: run.length,
        avgWindKn: avgWind,
        peakGustKn: peakGust,
        dominantCardinal: mid.windCardinal,
        avgWaveM,
        recommendedKite: mid.gear.kiteLabel,
        recommendedWetsuit: mid.gear.wetsuitLabel,
        quality: hasEpic ? 'epic' : 'good',
      });
    }
    run = [];
  };

  for (let i = currentIndex; i < hourly.length; i++) {
    const h = hourly[i];
    if (h.isPerfect && (run.length === 0 || run[run.length - 1].dateKey === h.dateKey)) {
      run.push(h);
    } else {
      flushRun();
      if (h.isPerfect) run.push(h);
    }
  }
  flushRun();

  const futureTides = tideEvents.filter((te) => te.time >= current.time);
  const nextHighTide = futureTides.find((te) => te.type === 'high') ?? null;
  const nextLowTide = futureTides.find((te) => te.type === 'low') ?? null;

  return {
    spot,
    timezone,
    fetchedAt: new Date().toISOString(),
    current,
    hourly,
    days: days.slice(0, 5),
    tides: tideEvents,
    nextHighTide,
    nextLowTide,
    perfectWindows,
  };
}

export function buildScriptablePayload(
  forecast: ForecastPayload,
  unit: WindUnit
): ScriptableWidgetPayload {
  const { spot, current, nextHighTide, nextLowTide, perfectWindows, days, timezone, fetchedAt } = forecast;
  const nextWin = perfectWindows[0] ?? null;

  return {
    spot: {
      name: spot.name,
      region: `${spot.region}, ${spot.country}`,
      latitude: spot.latitude,
      longitude: spot.longitude,
    },
    updatedAt: fetchedAt,
    timezone,
    unit,
    current: {
      time: current.time,
      wind: convertWind(current.windKn, unit),
      gust: convertWind(current.gustKn, unit),
      windKn: Math.round(current.windKn),
      gustKn: Math.round(current.gustKn),
      directionDeg: current.windDirDeg,
      cardinal: current.windCardinal,
      aspect: current.windAspect,
      airTempC: Math.round(current.airTempC),
      waterTempC: current.waterTempC !== null ? Number(current.waterTempC.toFixed(1)) : null,
      weatherLabel: current.weatherLabel,
      waveHeightM: current.waveHeightM,
      wavePeriodS: current.wavePeriodS,
      tideHeightM: current.tideHeightM,
      tideTrend: current.tideTrend,
    },
    gear: {
      kite: current.gear.kiteLabel,
      backupKite: current.gear.backupKiteSizeM ? `${current.gear.backupKiteSizeM}m²` : null,
      wetsuit: current.gear.wetsuitLabel,
      accessories: current.gear.accessories,
    },
    tide: {
      currentM: current.tideHeightM,
      trend: current.tideTrend,
      nextHigh: nextHighTide ? { time: nextHighTide.hourLabel, heightM: nextHighTide.heightM } : null,
      nextLow: nextLowTide ? { time: nextLowTide.hourLabel, heightM: nextLowTide.heightM } : null,
    },
    session: {
      rating: current.rating,
      ratingLabel: current.ratingLabel,
      isPerfect: current.isPerfect,
      nextPerfectWindow: nextWin
        ? {
            dayLabel: nextWin.dayLabel,
            start: nextWin.startHourLabel,
            end: nextWin.endHourLabel,
            avgWind: convertWind(nextWin.avgWindKn, unit),
            kite: nextWin.recommendedKite,
          }
        : null,
    },
    forecastDays: days.slice(0, 5).map((d) => ({
      dayName: d.dayName,
      shortDate: d.shortDate,
      wind: convertWind(d.avgDayWindKn, unit),
      gust: convertWind(d.peakGustKn, unit),
      cardinal: d.dominantCardinal,
      waveM: d.maxWaveM,
      kite: d.bestKiteLabel,
      wetsuit: d.wetsuitSummary,
      rating: d.rating,
      isPerfect: d.perfectHours > 0,
    })),
  };
}

import { AlertPreferences, BeachSpot, RiderProfile, WindUnit } from '../shared/kiteLogic';

export function buildWidgetApiUrl(
  baseOrigin: string,
  spot: BeachSpot,
  rider: RiderProfile,
  prefs: AlertPreferences,
  unit: WindUnit
): string {
  const cleanBase = baseOrigin.replace(/\/+$/, '');
  const url = new URL(`${cleanBase}/api/widget`);
  url.searchParams.set('lat', spot.latitude.toFixed(4));
  url.searchParams.set('lon', spot.longitude.toFixed(4));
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
  url.searchParams.set('unit', unit);
  return url.toString();
}

export function generateScriptableCode(options: {
  apiUrl: string;
  appUrl: string;
  spotName: string;
  enableIosAlerts: boolean;
}): string {
  const { apiUrl, appUrl, spotName, enableIosAlerts } = options;

  return `// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-blue; icon-glyph: wind;

// KiteWindow iOS Home Screen Widget
// Spot: ${spotName}
// Supports Small, Medium, and Large iOS Home Screen widgets.

const API_URL = "${apiUrl}";
const APP_URL = "${appUrl}";
const ENABLE_PERFECT_ALERTS = ${enableIosAlerts ? 'true' : 'false'};

async function run() {
  const data = await fetchForecast();
  if (ENABLE_PERFECT_ALERTS && data && data.session && data.session.isPerfect) {
    await maybeNotifyPerfectSession(data);
  }

  const widget = await createWidget(data);
  if (config.runsInWidget) {
    Script.setWidget(widget);
  } else {
    await widget.presentMedium();
  }
  Script.complete();
}

async function fetchForecast() {
  const fm = FileManager.local();
  const cachePath = fm.joinPath(fm.documentsDirectory(), "kitewindow_cache.json");
  try {
    const req = new Request(API_URL);
    req.timeoutInterval = 12;
    const json = await req.loadJSON();
    fm.writeString(cachePath, JSON.stringify(json));
    return json;
  } catch (err) {
    if (fm.fileExists(cachePath)) {
      return JSON.parse(fm.readString(cachePath));
    }
    return null;
  }
}

async function maybeNotifyPerfectSession(data) {
  const fm = FileManager.local();
  const stampPath = fm.joinPath(fm.documentsDirectory(), "kitewindow_last_alert.txt");
  const todayStamp = new Date().toISOString().slice(0, 13); // Max 1 alert per hour
  if (fm.fileExists(stampPath) && fm.readString(stampPath) === todayStamp) {
    return;
  }
  const n = new Notification();
  n.title = "Perfect Kite Session: " + data.spot.name;
  n.body =
    data.current.wind + " " + unitText(data.unit) + " " + data.current.cardinal +
    " (Gusts " + data.current.gust + ") · Rig " + data.gear.kite +
    " · " + data.gear.wetsuit +
    (data.current.waveHeightM !== null ? " · Waves " + data.current.waveHeightM + "m" : "");
  n.sound = "default";
  n.openURL = APP_URL;
  await n.schedule();
  fm.writeString(stampPath, todayStamp);
}

function unitText(u) {
  if (u === "kmh") return "km/h";
  if (u === "mph") return "mph";
  return "kts";
}

function ratingColor(rating) {
  if (rating === "epic") return new Color("#10b981");
  if (rating === "good") return new Color("#38bdf8");
  if (rating === "marginal") return new Color("#f59e0b");
  if (rating === "strong") return new Color("#f43f5e");
  return new Color("#94a3b8");
}

function tideSymbol(trend) {
  if (trend === "rising") return "↑";
  if (trend === "falling") return "↓";
  return "•";
}

async function createWidget(data) {
  const w = new ListWidget();
  w.url = APP_URL;
  w.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000);

  const grad = new LinearGradient();
  grad.colors = [new Color("#091526"), new Color("#0f2942")];
  grad.locations = [0, 1];
  w.backgroundGradient = grad;
  w.setPadding(14, 16, 14, 16);

  if (!data || !data.current) {
    const errTxt = w.addText("KiteWindow: Offline");
    errTxt.textColor = Color.white();
    errTxt.font = Font.semiboldSystemFont(14);
    return w;
  }

  const family = config.widgetFamily || "medium";
  const u = unitText(data.unit);
  const accent = ratingColor(data.session.rating);

  // Header row
  const header = w.addStack();
  header.centerAlignContent();
  const spotTxt = header.addText(data.spot.name);
  spotTxt.textColor = Color.white();
  spotTxt.font = Font.semiboldSystemFont(13);
  spotTxt.lineLimit = 1;

  header.addSpacer();

  const statusTxt = header.addText(data.session.ratingLabel);
  statusTxt.textColor = accent;
  statusTxt.font = Font.boldSystemFont(11);
  statusTxt.lineLimit = 1;

  w.addSpacer(6);

  // Primary Wind + Gear Hero
  const hero = w.addStack();
  hero.centerAlignContent();

  const windCol = hero.addStack();
  windCol.layoutVertically();
  const windRow = windCol.addStack();
  windRow.bottomAlignContent();
  const windNum = windRow.addText(String(data.current.wind));
  windNum.textColor = Color.white();
  windNum.font = Font.boldSystemFont(family === "small" ? 28 : 34);
  windRow.addSpacer(3);
  const windUnit = windRow.addText(u + " " + data.current.cardinal);
  windUnit.textColor = new Color("#bae6fd");
  windUnit.font = Font.mediumSystemFont(12);

  const gustTxt = windCol.addText("Gusts " + data.current.gust + " " + u);
  gustTxt.textColor = new Color("#94a3b8");
  gustTxt.font = Font.regularSystemFont(11);

  hero.addSpacer();

  // Kite Size Callout
  const kiteCol = hero.addStack();
  kiteCol.layoutVertically();
  const kiteVal = kiteCol.addText(data.gear.kite);
  kiteVal.textColor = accent;
  kiteVal.font = Font.boldSystemFont(family === "small" ? 20 : 24);
  kiteVal.rightAlignText();
  const kiteSub = kiteCol.addText("Rec. Kite");
  kiteSub.textColor = new Color("#94a3b8");
  kiteSub.font = Font.regularSystemFont(10);
  kiteSub.rightAlignText();

  w.addSpacer(8);

  // Metrics strip: Wetsuit · Wave · Tide
  const waveStr =
    data.current.waveHeightM !== null
      ? data.current.waveHeightM.toFixed(1) + "m" + (data.current.wavePeriodS ? " @" + Math.round(data.current.wavePeriodS) + "s" : "")
      : "—";
  const tideStr =
    data.tide.currentM !== null
      ? (data.tide.currentM >= 0 ? "+" : "") + data.tide.currentM.toFixed(1) + "m " + tideSymbol(data.tide.trend)
      : "—";

  if (family === "small") {
    const line1 = w.addText(data.gear.wetsuit);
    line1.textColor = new Color("#e2e8f0");
    line1.font = Font.mediumSystemFont(11);
    line1.lineLimit = 1;

    const line2 = w.addText("Wave " + waveStr + " · Tide " + tideStr);
    line2.textColor = new Color("#94a3b8");
    line2.font = Font.regularSystemFont(10);
    line2.lineLimit = 1;
    return w;
  }

  const metrics = w.addStack();
  metrics.centerAlignContent();
  addMetricBlock(metrics, "Wetsuit", data.gear.wetsuit, new Color("#e2e8f0"));
  metrics.addSpacer();
  addMetricBlock(metrics, "Waves", waveStr, new Color("#7dd3fc"));
  metrics.addSpacer();
  addMetricBlock(
    metrics,
    "Tide " + (data.tide.nextHigh ? "Hi " + data.tide.nextHigh.time : ""),
    tideStr,
    new Color("#cbd5e1")
  );

  if (family === "large") {
    w.addSpacer(10);
    const div = w.addStack();
    div.size = new Size(0, 1);
    div.backgroundColor = new Color("#1e3a5f");
    w.addSpacer(8);

    const outlookTitle = w.addText("Next 4 Days");
    outlookTitle.textColor = new Color("#94a3b8");
    outlookTitle.font = Font.semiboldSystemFont(10);
    w.addSpacer(4);

    const days = (data.forecastDays || []).slice(0, 4);
    for (const d of days) {
      const row = w.addStack();
      row.centerAlignContent();
      const dayLbl = row.addText(d.dayName + " " + d.shortDate);
      dayLbl.textColor = Color.white();
      dayLbl.font = Font.mediumSystemFont(12);
      dayLbl.size = new Size(88, 16);

      const windLbl = row.addText(d.wind + "/" + d.gust + " " + u + " " + d.cardinal);
      windLbl.textColor = new Color("#bae6fd");
      windLbl.font = Font.regularSystemFont(12);

      row.addSpacer();

      const kiteLbl = row.addText(d.kite);
      kiteLbl.textColor = ratingColor(d.rating);
      kiteLbl.font = Font.boldSystemFont(12);
      w.addSpacer(3);
    }
  }

  w.addSpacer();

  // Footer: Next Perfect Window or Updated Time
  const footer = w.addStack();
  footer.centerAlignContent();
  if (data.session.nextPerfectWindow) {
    const nw = data.session.nextPerfectWindow;
    const nwTxt = footer.addText(
      "Next Perfect: " + nw.dayLabel + " " + nw.start + "–" + nw.end + " (" + nw.avgWind + " " + u + ", " + nw.kite + ")"
    );
    nwTxt.textColor = new Color("#34d399");
    nwTxt.font = Font.mediumSystemFont(10);
    nwTxt.lineLimit = 1;
  } else {
    const upd = footer.addText("Updated " + data.current.time.slice(11, 16) + " · Tap to open KiteWindow");
    upd.textColor = new Color("#64748b");
    upd.font = Font.regularSystemFont(10);
  }

  return w;
}

function addMetricBlock(parent, label, value, color) {
  const col = parent.addStack();
  col.layoutVertically();
  const lbl = col.addText(label);
  lbl.textColor = new Color("#64748b");
  lbl.font = Font.regularSystemFont(10);
  lbl.lineLimit = 1;
  const val = col.addText(value);
  val.textColor = color;
  val.font = Font.semiboldSystemFont(12);
  val.lineLimit = 1;
}

await run();
`;
}

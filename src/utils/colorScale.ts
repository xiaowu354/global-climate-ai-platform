import type { ClimateLayer, Scenario } from "./climateModel";
import { clamp, getTemperatureAnomaly, getWarmingProgress } from "./climateModel";

type RGB = [number, number, number];

function mix(a: RGB, b: RGB, t: number): RGB {
  const p = clamp(t);
  return [
    Math.round(a[0] + (b[0] - a[0]) * p),
    Math.round(a[1] + (b[1] - a[1]) * p),
    Math.round(a[2] + (b[2] - a[2]) * p),
  ];
}

export function rgb([r, g, b]: RGB, alpha = 1) {
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function smoothstep(edge0: number, edge1: number, value: number) {
  const x = clamp((value - edge0) / (edge1 - edge0));
  return x * x * (3 - 2 * x);
}

function gaussian(value: number, center: number, spread: number) {
  const distance = (value - center) / spread;
  return Math.exp(-(distance * distance));
}

function pseudoNoise(latitude: number, longitude: number, seed = 0) {
  const raw = Math.sin(latitude * 12.9898 + longitude * 78.233 + seed * 37.719) * 43758.5453;
  return raw - Math.floor(raw);
}

function temperatureIndex(latitude: number, longitude: number, year: number, scenario: Scenario) {
  const anomaly = getTemperatureAnomaly(latitude, year, scenario);
  const absLat = Math.abs(latitude);
  const solarHeat = clamp(1 - absLat / 88);
  const continentalWave = Math.sin((longitude + year * 0.45) * Math.PI / 78) * Math.cos(latitude * Math.PI / 92);
  const warmPool = gaussian(latitude, 2, 18) * gaussian(longitude, 128, 52) * 0.12;
  const saharaArabia = gaussian(latitude, 24, 12) * gaussian(longitude, 32, 48) * 0.14;
  const polarCold = smoothstep(56, 86, absLat) * 0.38;
  const noise = (pseudoNoise(latitude * 0.8, longitude * 0.8, year) - 0.5) * 0.08;
  return clamp(
    0.18
    + solarHeat * 0.62
    + anomaly * 0.14
    + continentalWave * 0.08
    + warmPool
    + saharaArabia
    + noise
    - polarCold,
  );
}

function temperatureBandColor(value: number): RGB {
  if (value < 0.16) return mix([56, 24, 150], [33, 86, 216], value / 0.16);
  if (value < 0.31) return mix([33, 86, 216], [38, 210, 255], (value - 0.16) / 0.15);
  if (value < 0.47) return mix([38, 210, 255], [70, 232, 166], (value - 0.31) / 0.16);
  if (value < 0.63) return mix([70, 232, 166], [255, 226, 76], (value - 0.47) / 0.16);
  if (value < 0.79) return mix([255, 226, 76], [255, 126, 52], (value - 0.63) / 0.16);
  if (value < 0.92) return mix([255, 126, 52], [255, 54, 76], (value - 0.79) / 0.13);
  return mix([255, 54, 76], [126, 0, 76], (value - 0.92) / 0.08);
}

function precipitationIntensity(latitude: number, longitude: number, year: number, scenario: Scenario) {
  const absLat = Math.abs(latitude);
  const future = getWarmingProgress(year) * (scenario === "high" ? 1.55 : scenario === "medium" ? 1.18 : 0.82);
  const itczLat = Math.sin((longitude + year * 1.4) * Math.PI / 68) * 5.5;
  const westStormNorth = 46 + Math.sin((longitude + year) * Math.PI / 58) * 4;
  const westStormSouth = -47 + Math.sin((longitude - year * 0.8) * Math.PI / 62) * 5;

  let value = 0.03;
  value += gaussian(latitude, itczLat, 8.5) * 0.56;
  value += gaussian(latitude, westStormNorth, 7.5) * 0.26;
  value += gaussian(latitude, westStormSouth, 8) * 0.3;
  value += gaussian(latitude, 22, 7) * gaussian(longitude, 112, 30) * 0.56;
  value += gaussian(latitude, 16, 8) * gaussian(longitude, 80, 26) * 0.42;
  value += gaussian(latitude, -8, 9) * gaussian(longitude, -62, 34) * 0.34;
  value += gaussian(latitude, 2, 8) * gaussian(longitude, 23, 30) * 0.3;
  value += gaussian(latitude, -20, 9) * gaussian(longitude, 138, 32) * 0.28;
  value += gaussian(latitude, 15, 7) * gaussian(longitude, -86, 24) * 0.24;
  value -= gaussian(absLat, 29, 7) * 0.2;
  value += (pseudoNoise(latitude * 1.3, longitude * 1.1, year + 5) - 0.5) * 0.12;
  value *= 1 + future * 0.22;
  return clamp(value);
}

function precipitationBandColor(value: number): RGB {
  if (value < 0.2) return mix([38, 172, 255], [42, 102, 255], value / 0.2);
  if (value < 0.44) return mix([42, 102, 255], [151, 82, 255], (value - 0.2) / 0.24);
  if (value < 0.68) return mix([151, 82, 255], [255, 80, 188], (value - 0.44) / 0.24);
  if (value < 0.86) return mix([255, 80, 188], [255, 240, 62], (value - 0.68) / 0.18);
  return mix([255, 240, 62], [255, 255, 238], (value - 0.86) / 0.14);
}

function circulationIntensity(latitude: number, longitude: number) {
  const absLat = Math.abs(latitude);
  const belt =
    gaussian(absLat, 2, 8) * 0.76
    + gaussian(absLat, 30, 7) * 0.72
    + gaussian(absLat, 55, 8) * 0.68
    + gaussian(absLat, 72, 6) * 0.42;
  const planetaryWave = (Math.sin((longitude * 2 + latitude * 1.2) * Math.PI / 180) + 1) * 0.08;
  return clamp(belt + planetaryWave);
}

function anomalyIndex(latitude: number, longitude: number, year: number, scenario: Scenario) {
  const absLat = Math.abs(latitude);
  const anomaly = getTemperatureAnomaly(latitude, year, scenario);
  const continentalSignal = Math.max(
    gaussian(latitude, 58, 23) * gaussian(longitude, 85, 92),
    gaussian(latitude, 42, 18) * gaussian(longitude, -105, 58),
    gaussian(latitude, 24, 18) * gaussian(longitude, 35, 55),
  );
  return clamp(0.16 + anomaly * 0.28 + absLat / 90 * 0.34 + continentalSignal * 0.24);
}

function warmingRateIndex(latitude: number, longitude: number, year: number, scenario: Scenario) {
  const progress = getWarmingProgress(year);
  const absLat = Math.abs(latitude);
  const landPulse =
    gaussian(latitude, 55, 24) * gaussian(longitude, 90, 100) * 0.32
    + gaussian(latitude, 38, 18) * gaussian(longitude, -102, 62) * 0.2
    + gaussian(latitude, 26, 15) * gaussian(longitude, 35, 50) * 0.18;
  const scenarioBoost = scenario === "high" ? 0.18 : scenario === "medium" ? 0.1 : 0.04;
  return clamp(0.12 + progress * 0.26 + absLat / 90 * 0.36 + landPulse + scenarioBoost);
}

function extremeRiskIndex(latitude: number, longitude: number, year: number, scenario: Scenario) {
  const absLat = Math.abs(latitude);
  const subtropicalDry = gaussian(absLat, 28, 10);
  const continentalHot =
    gaussian(latitude, 34, 16) * gaussian(longitude, 76, 55)
    + gaussian(latitude, 34, 15) * gaussian(longitude, -104, 45)
    + gaussian(latitude, 23, 12) * gaussian(longitude, 38, 55)
    + gaussian(latitude, -25, 14) * gaussian(longitude, 132, 45);
  const warming = getWarmingProgress(year) * (scenario === "high" ? 1.35 : scenario === "medium" ? 1.05 : 0.72);
  return clamp(0.06 + subtropicalDry * 0.28 + continentalHot * 0.4 + warming * 0.34);
}

function hotspotIndex(latitude: number, longitude: number, year: number, scenario: Scenario) {
  const arcticEdge = gaussian(Math.abs(latitude), 67, 11);
  const drylands =
    gaussian(Math.abs(latitude), 29, 8)
    * (gaussian(longitude, 20, 70) + gaussian(longitude, 95, 58) + gaussian(longitude, -108, 38));
  const mountains =
    gaussian(latitude, 32, 9) * gaussian(longitude, 88, 28)
    + gaussian(latitude, -21, 12) * gaussian(longitude, -70, 16);
  const warming = getWarmingProgress(year) * SCENARIO_HINT[scenario];
  return clamp(arcticEdge * 0.34 + drylands * 0.32 + mountains * 0.28 + warming * 0.22);
}

const SCENARIO_HINT: Record<Scenario, number> = {
  low: 0.72,
  medium: 1,
  high: 1.32,
};

function uncertaintyIndex(latitude: number, longitude: number, year: number, scenario: Scenario) {
  const polarEdge = gaussian(Math.abs(latitude), 70, 9);
  const mountains =
    gaussian(latitude, 32, 9) * gaussian(longitude, 88, 26)
    + gaussian(latitude, -21, 12) * gaussian(longitude, -70, 16)
    + gaussian(latitude, 0, 10) * gaussian(longitude, 36, 20);
  const coastTransition = Math.abs(Math.sin(longitude * Math.PI / 18) * Math.cos(latitude * Math.PI / 24));
  const future = year > 2024 ? (year - 2024) / 31 : 0;
  return clamp(0.08 + polarEdge * 0.34 + mountains * 0.36 + coastTransition * 0.12 + future * SCENARIO_HINT[scenario] * 0.18);
}

function landSeaIndex(latitude: number, longitude: number, year: number, scenario: Scenario) {
  const landHeat =
    gaussian(latitude, 45, 25) * gaussian(longitude, 85, 110)
    + gaussian(latitude, 36, 20) * gaussian(longitude, -98, 70)
    + gaussian(latitude, 8, 28) * gaussian(longitude, 23, 46)
    + gaussian(latitude, -25, 22) * gaussian(longitude, 134, 48);
  const oceanBuffer =
    gaussian(latitude, 0, 36) * gaussian(longitude, -145, 70)
    + gaussian(latitude, -20, 34) * gaussian(longitude, -25, 70)
    + gaussian(latitude, 20, 34) * gaussian(longitude, 145, 76);
  return clamp(0.32 + landHeat * 0.36 - oceanBuffer * 0.18 + getWarmingProgress(year) * SCENARIO_HINT[scenario] * 0.14);
}

function terrainIndex(latitude: number, longitude: number) {
  const tibet = gaussian(latitude, 32, 8) * gaussian(longitude, 88, 23);
  const andes = gaussian(latitude, -20, 20) * gaussian(longitude, -70, 10);
  const rockies = gaussian(latitude, 44, 18) * gaussian(longitude, -112, 14);
  const eastAfrica = gaussian(latitude, 0, 10) * gaussian(longitude, 36, 14);
  return clamp(0.08 + tibet * 0.62 + andes * 0.48 + rockies * 0.34 + eastAfrica * 0.28);
}

function factorContributionColor(latitude: number, longitude: number): RGB {
  const absLat = Math.abs(latitude);
  const terrain = terrainIndex(latitude, longitude);
  const coast = Math.abs(Math.sin(longitude * Math.PI / 28) * Math.cos(latitude * Math.PI / 34));
  if (terrain > 0.45) return mix([124, 72, 255], [235, 220, 255], terrain);
  if (absLat > 52) return mix([42, 218, 255], [255, 246, 125], (absLat - 52) / 38);
  if (coast > 0.72) return [49, 236, 173];
  return [255, 185, 82];
}

function aiZoningColor(latitude: number, longitude: number, year: number, scenario: Scenario): RGB {
  const hot = extremeRiskIndex(latitude, longitude, year, scenario);
  const rain = precipitationIntensity(latitude, longitude, year, scenario);
  const terrain = terrainIndex(latitude, longitude);
  if (terrain > 0.42) return [164, 108, 255];
  if (hot > 0.55) return [255, 92, 74];
  if (rain > 0.5) return [52, 205, 255];
  if (Math.abs(latitude) > 55) return [225, 246, 255];
  return getZoneColor(latitude, longitude);
}

function anomalyColor(value: number): RGB {
  if (value < 0.25) return mix([35, 85, 216], [43, 219, 255], value / 0.25);
  if (value < 0.48) return mix([43, 219, 255], [255, 232, 90], (value - 0.25) / 0.23);
  if (value < 0.72) return mix([255, 232, 90], [255, 111, 64], (value - 0.48) / 0.24);
  return mix([255, 111, 64], [126, 0, 86], (value - 0.72) / 0.28);
}

function riskColor(value: number): RGB {
  if (value < 0.25) return mix([35, 95, 195], [60, 232, 161], value / 0.25);
  if (value < 0.48) return mix([60, 232, 161], [255, 226, 76], (value - 0.25) / 0.23);
  if (value < 0.72) return mix([255, 226, 76], [255, 88, 72], (value - 0.48) / 0.24);
  return mix([255, 88, 72], [112, 0, 88], (value - 0.72) / 0.28);
}

export function getTemperatureColor(latitude: number, longitude: number, year: number, scenario: Scenario): RGB {
  return temperatureBandColor(temperatureIndex(latitude, longitude, year, scenario));
}

export function getPrecipitationColor(latitude: number, longitude: number, year: number, scenario: Scenario): RGB {
  return precipitationBandColor(precipitationIntensity(latitude, longitude, year, scenario));
}

export function getZoneColor(latitude: number, longitude: number): RGB {
  const absLat = Math.abs(latitude);
  const desert = absLat > 18 && absLat < 34 && (longitude > -20 && longitude < 55 || longitude > 95 && longitude < 140 || longitude < -95 && longitude > -125);
  const plateau = latitude > 24 && latitude < 38 && longitude > 70 && longitude < 104;
  if (plateau) return [178, 118, 255];
  if (desert) return [210, 155, 78];
  if (absLat <= 23.5) return [39, 215, 130];
  if (absLat <= 40) return [255, 205, 86];
  if (absLat <= 66.5) return [79, 176, 255];
  return [225, 246, 255];
}

export function getCirculationColor(latitude: number, longitude: number): RGB {
  const absLat = Math.abs(latitude);
  const band = circulationIntensity(latitude, longitude);
  const flow = Math.sin((longitude * 2 + latitude * 0.6) * Math.PI / 180);
  if (absLat < 10) return mix([255, 42, 76], [255, 92, 92], band);
  if (absLat > 22 && absLat < 38) return mix([255, 218, 68], [255, 168, 50], band);
  if (absLat > 44 && absLat < 64) return mix([175, 68, 255], [72, 228, 255], clamp((flow + 1) / 2));
  if (absLat > 66 && absLat < 80) return mix([110, 235, 255], [235, 252, 255], band);
  return mix([24, 116, 178], [88, 224, 255], band * 0.45);
}

export function getLayerColor(layer: ClimateLayer, latitude: number, longitude: number, year: number, scenario: Scenario): RGB {
  if (layer === "precipitation") return getPrecipitationColor(latitude, longitude, year, scenario);
  if (layer === "zones") return getZoneColor(latitude, longitude);
  if (layer === "circulation" || layer === "pressureWinds") return getCirculationColor(latitude, longitude);
  if (layer === "prediction") {
    return getTemperatureColor(latitude, longitude, Math.max(2035, year), scenario);
  }
  if (layer === "latitude") return temperatureBandColor(clamp(1 - Math.abs(latitude) / 88));
  if (layer === "landSea") return anomalyColor(landSeaIndex(latitude, longitude, year, scenario));
  if (layer === "terrain") return mix([42, 206, 255], [178, 118, 255], terrainIndex(latitude, longitude));
  if (layer === "anomaly") return anomalyColor(anomalyIndex(latitude, longitude, year, scenario));
  if (layer === "warmingRate") return anomalyColor(warmingRateIndex(latitude, longitude, year, scenario));
  if (layer === "extremeRisk") return riskColor(extremeRiskIndex(latitude, longitude, year, scenario));
  if (layer === "hotspots") return riskColor(hotspotIndex(latitude, longitude, year, scenario));
  if (layer === "uncertainty") return mix([47, 186, 255], [202, 80, 255], uncertaintyIndex(latitude, longitude, year, scenario));
  if (layer === "factorContribution") return factorContributionColor(latitude, longitude);
  if (layer === "aiZoning") return aiZoningColor(latitude, longitude, year, scenario);
  return getTemperatureColor(latitude, longitude, year, scenario);
}

type LonLat = [number, number];

function project([lon, lat]: LonLat, width: number, height: number) {
  return {
    x: ((lon + 180) / 360) * width,
    y: ((90 - lat) / 180) * height,
  };
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  points: LonLat[],
  fill: CanvasGradient | string,
  stroke = "rgba(210, 242, 218, 0.34)",
  lineWidth = 1.15,
) {
  if (!points.length) return;
  ctx.beginPath();
  points.forEach((point, index) => {
    const { x, y } = project(point, width, height);
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function drawSoftEllipse(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  lon: number,
  lat: number,
  rx: number,
  ry: number,
  color: string,
) {
  const center = project([lon, lat], width, height);
  ctx.save();
  ctx.translate(center.x, center.y);
  ctx.scale(rx, ry);
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawIntensityBlob(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  lon: number,
  lat: number,
  rx: number,
  ry: number,
  centerColor: string,
  midColor: string,
  outerColor: string,
) {
  const center = project([lon, lat], width, height);
  ctx.save();
  ctx.translate(center.x, center.y);
  ctx.scale(rx, ry);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, centerColor);
  gradient.addColorStop(0.36, midColor);
  gradient.addColorStop(0.72, outerColor);
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPolyline(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  points: LonLat[],
  color: string,
  lineWidth = 2,
) {
  if (!points.length) return;
  ctx.beginPath();
  points.forEach((point, index) => {
    const { x, y } = project(point, width, height);
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
}

const continents: Array<{ name: string; fill: string; points: LonLat[] }> = [
  {
    name: "North America",
    fill: "rgba(79, 153, 92, 0.96)",
    points: [
      [-168, 70], [-142, 72], [-126, 60], [-124, 50], [-132, 42], [-122, 31], [-106, 24],
      [-94, 18], [-82, 24], [-76, 34], [-65, 43], [-55, 51], [-57, 60], [-76, 66],
      [-98, 73], [-124, 76], [-150, 74],
    ],
  },
  {
    name: "South America",
    fill: "rgba(55, 142, 83, 0.96)",
    points: [
      [-81, 12], [-70, 8], [-60, -4], [-49, -17], [-43, -29], [-52, -44],
      [-66, -55], [-74, -42], [-78, -22], [-84, -7],
    ],
  },
  {
    name: "Eurasia",
    fill: "rgba(91, 154, 92, 0.96)",
    points: [
      [-11, 71], [20, 72], [48, 69], [76, 72], [112, 66], [142, 57], [160, 45],
      [145, 32], [122, 22], [102, 11], [86, 16], [77, 28], [59, 25], [43, 36],
      [28, 32], [18, 43], [5, 39], [-9, 52], [-23, 60],
    ],
  },
  {
    name: "Africa",
    fill: "rgba(118, 146, 75, 0.96)",
    points: [
      [-18, 35], [3, 37], [25, 33], [42, 18], [51, 2], [43, -17],
      [30, -34], [13, -36], [-3, -27], [-12, -8], [-17, 12],
    ],
  },
  {
    name: "Australia",
    fill: "rgba(156, 126, 66, 0.96)",
    points: [
      [112, -12], [132, -10], [153, -18], [154, -35], [137, -44], [118, -36], [109, -23],
    ],
  },
  {
    name: "Greenland",
    fill: "rgba(230, 248, 255, 0.97)",
    points: [
      [-73, 61], [-60, 75], [-42, 84], [-25, 78], [-31, 65], [-48, 58],
    ],
  },
  {
    name: "Antarctica",
    fill: "rgba(232, 248, 255, 0.97)",
    points: [
      [-180, -72], [-145, -66], [-95, -70], [-45, -64], [8, -69], [60, -65],
      [115, -70], [180, -66], [180, -90], [-180, -90],
    ],
  },
];

function drawEarthBase(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const ocean = ctx.createLinearGradient(0, 0, width, height);
  ocean.addColorStop(0, "#083f86");
  ocean.addColorStop(0.35, "#0b6fa8");
  ocean.addColorStop(0.62, "#063b7b");
  ocean.addColorStop(1, "#041f4d");
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, width, height);

  ctx.globalAlpha = 0.35;
  for (let i = 0; i < 90; i += 1) {
    const x = (i * 137) % width;
    const y = (i * 59) % height;
    const r = 18 + ((i * 17) % 54);
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, "rgba(72, 195, 255, 0.24)");
    gradient.addColorStop(1, "rgba(72, 195, 255, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.globalAlpha = 1;

  continents.forEach((continent) => {
    const land = ctx.createLinearGradient(0, height * 0.1, width, height * 0.9);
    land.addColorStop(0, continent.fill);
    land.addColorStop(0.5, "rgba(118, 164, 85, 0.96)");
    land.addColorStop(1, "rgba(71, 122, 72, 0.96)");
    drawPolygon(ctx, width, height, continent.points, land);
  });

  drawSoftEllipse(ctx, width, height, 18, 22, 118, 38, "rgba(211, 162, 80, 0.66)");
  drawSoftEllipse(ctx, width, height, 45, 24, 62, 24, "rgba(197, 138, 72, 0.56)");
  drawSoftEllipse(ctx, width, height, 134, -25, 78, 32, "rgba(202, 143, 72, 0.58)");
  drawSoftEllipse(ctx, width, height, -62, -8, 62, 44, "rgba(28, 117, 68, 0.46)");
  drawSoftEllipse(ctx, width, height, 21, 0, 52, 38, "rgba(31, 118, 72, 0.42)");
  drawSoftEllipse(ctx, width, height, 105, 10, 68, 36, "rgba(37, 132, 80, 0.38)");

  drawPolyline(ctx, width, height, [[-77, 8], [-74, -10], [-70, -25], [-68, -42], [-72, -54]], "rgba(219, 216, 173, 0.48)", 4);
  drawPolyline(ctx, width, height, [[70, 31], [82, 32], [92, 30], [101, 28]], "rgba(235, 232, 206, 0.48)", 5);
  drawPolyline(ctx, width, height, [[-127, 54], [-116, 45], [-111, 35], [-105, 28]], "rgba(220, 210, 170, 0.34)", 3);

  ctx.fillStyle = "rgba(245, 252, 255, 0.9)";
  ctx.fillRect(0, 0, width, 24);
  ctx.fillRect(0, height - 25, width, 25);
}

function drawClouds(ctx: CanvasRenderingContext2D, width: number, height: number, year: number) {
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
  ctx.lineWidth = 1.5;
  ctx.lineCap = "round";
  for (let i = 0; i < 12; i += 1) {
    const y = ((i * 37 + year * 0.9) % (height - 60)) + 30;
    const start = (i * 83 + year * 2.4) % width;
    ctx.beginPath();
    ctx.moveTo(start - 160, y);
    for (let k = 0; k < 5; k += 1) {
      const x = start - 160 + k * 82;
      ctx.quadraticCurveTo(x + 35, y + Math.sin(i + k) * 18, x + 78, y + Math.cos(i * 0.8 + k) * 12);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawLandDefinition(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.save();
  continents.forEach((continent) => {
    const polar = continent.name === "Greenland" || continent.name === "Antarctica";
    drawPolygon(
      ctx,
      width,
      height,
      continent.points,
      polar ? "rgba(238, 250, 255, 0.52)" : "rgba(67, 133, 74, 0.42)",
      polar ? "rgba(246, 253, 255, 0.92)" : "rgba(235, 249, 210, 0.9)",
      1.9,
    );
  });
  drawSoftEllipse(ctx, width, height, 18, 22, 118, 38, "rgba(208, 150, 70, 0.32)");
  drawSoftEllipse(ctx, width, height, 134, -25, 78, 32, "rgba(210, 144, 69, 0.3)");
  drawPolyline(ctx, width, height, [[-77, 8], [-74, -10], [-70, -25], [-68, -42], [-72, -54]], "rgba(245, 236, 186, 0.72)", 3.4);
  drawPolyline(ctx, width, height, [[70, 31], [82, 32], [92, 30], [101, 28]], "rgba(245, 240, 214, 0.72)", 4.2);
  ctx.restore();
}

function drawClimateOverlay(ctx: CanvasRenderingContext2D, width: number, height: number, layer: ClimateLayer, year: number, scenario: Scenario) {
  const image = ctx.createImageData(width, height);
  for (let y = 0; y < height; y += 1) {
    const latitude = 90 - (y / (height - 1)) * 180;
    for (let x = 0; x < width; x += 1) {
      const longitude = (x / (width - 1)) * 360 - 180;
      const [r, g, b] = getLayerColor(layer, latitude, longitude, year, scenario);
      let alpha = 0;
      if (layer === "temperature" || layer === "latitude") {
        const thermal = temperatureIndex(latitude, longitude, year, scenario);
        alpha = 96 + thermal * 78 + Math.abs(thermal - 0.48) * 28;
      } else if (layer === "prediction") {
        const thermal = temperatureIndex(latitude, longitude, Math.max(2035, year), scenario);
        alpha = 116 + thermal * 92;
      } else if (layer === "precipitation") {
        const rain = precipitationIntensity(latitude, longitude, year, scenario);
        alpha = rain < 0.08 ? 12 : 62 + rain * 224;
      } else if (layer === "zones" || layer === "aiZoning") {
        alpha = 74;
      } else if (layer === "anomaly") {
        alpha = 86 + anomalyIndex(latitude, longitude, year, scenario) * 118;
      } else if (layer === "warmingRate") {
        alpha = 76 + warmingRateIndex(latitude, longitude, year, scenario) * 128;
      } else if (layer === "extremeRisk") {
        alpha = 32 + extremeRiskIndex(latitude, longitude, year, scenario) * 212;
      } else if (layer === "hotspots") {
        const hotspot = hotspotIndex(latitude, longitude, year, scenario);
        alpha = hotspot < 0.2 ? 16 : 32 + hotspot * 216;
      } else if (layer === "uncertainty") {
        alpha = 38 + uncertaintyIndex(latitude, longitude, year, scenario) * 184;
      } else if (layer === "landSea") {
        alpha = 92 + landSeaIndex(latitude, longitude, year, scenario) * 68;
      } else if (layer === "terrain") {
        const terrain = terrainIndex(latitude, longitude);
        alpha = terrain < 0.16 ? 38 : 82 + terrain * 144;
      } else if (layer === "factorContribution") {
        alpha = 118;
      } else {
        const flow = circulationIntensity(latitude, longitude);
        alpha = layer === "circulation" || layer === "pressureWinds"
          ? 46 + flow * 210
          : 26 + flow * 168;
      }
      const index = (y * width + x) * 4;
      image.data[index] = r;
      image.data[index + 1] = g;
      image.data[index + 2] = b;
      image.data[index + 3] = Math.round(clamp(alpha / 255, 0, layer === "precipitation" || layer === "hotspots" ? 0.96 : 0.84) * 255);
    }
  }
  ctx.putImageData(image, 0, 0);
}

function drawWavyBand(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  baseLat: number,
  amplitude: number,
  wavelength: number,
  phase: number,
  color: string,
  lineWidth: number,
) {
  const points: LonLat[] = [];
  for (let lon = -180; lon <= 180; lon += 4) {
    const lat = baseLat + Math.sin((lon + phase) * Math.PI / wavelength) * amplitude;
    points.push([lon, lat]);
  }
  drawPolyline(ctx, width, height, points, color, lineWidth);
}

function drawTemperatureContours(ctx: CanvasRenderingContext2D, width: number, height: number, year: number, scenario: Scenario) {
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const warmAlpha = scenario === "high" && year >= 2035 ? 0.48 : 0.34;
  drawIntensityBlob(ctx, width, height, 30, 24, 112, 42, `rgba(255, 58, 72, ${warmAlpha})`, "rgba(255, 128, 54, 0.22)", "rgba(255, 220, 68, 0.04)");
  drawIntensityBlob(ctx, width, height, 125, 9, 136, 46, "rgba(255, 210, 66, 0.3)", "rgba(255, 120, 58, 0.17)", "rgba(255, 90, 88, 0.03)");
  drawIntensityBlob(ctx, width, height, -102, 32, 92, 38, "rgba(255, 96, 70, 0.22)", "rgba(255, 174, 66, 0.14)", "rgba(255, 222, 75, 0.03)");

  [-60, -30, 0, 30, 60].forEach((lat, index) => {
    const color = index === 2 ? "rgba(255, 244, 142, 0.48)" : "rgba(235, 252, 255, 0.24)";
    drawWavyBand(ctx, width, height, lat, index === 2 ? 3 : 2, 58 + index * 9, year * 0.8, color, index === 2 ? 2.2 : 1.2);
  });
  ctx.restore();
}

function drawRainBelts(ctx: CanvasRenderingContext2D, width: number, height: number, year: number) {
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  drawWavyBand(ctx, width, height, 0, 6.2, 68, year * 1.3, "rgba(25, 164, 255, 0.58)", 34);
  drawWavyBand(ctx, width, height, 0, 5.2, 68, year * 1.3 + 12, "rgba(174, 69, 255, 0.62)", 22);
  drawWavyBand(ctx, width, height, 0, 3.4, 68, year * 1.3 + 25, "rgba(255, 240, 70, 0.48)", 8);
  drawWavyBand(ctx, width, height, 46, 5.4, 58, year, "rgba(49, 188, 255, 0.46)", 26);
  drawWavyBand(ctx, width, height, 46, 4.4, 58, year + 19, "rgba(214, 88, 255, 0.28)", 12);
  drawWavyBand(ctx, width, height, -47, 5.8, 62, -year * 0.8, "rgba(49, 188, 255, 0.48)", 28);
  drawWavyBand(ctx, width, height, -47, 4.6, 62, -year * 0.8 + 24, "rgba(214, 88, 255, 0.3)", 13);

  [
    [112, 23, 118, 34],
    [78, 16, 82, 28],
    [-62, -8, 96, 36],
    [23, 2, 82, 32],
    [138, -20, 96, 34],
    [-86, 15, 72, 26],
    [150, 8, 82, 28],
  ].forEach(([lon, lat, rx, ry]) => {
    drawIntensityBlob(
      ctx,
      width,
      height,
      lon,
      lat,
      rx,
      ry,
      "rgba(255, 250, 66, 0.8)",
      "rgba(255, 79, 190, 0.62)",
      "rgba(36, 166, 255, 0.34)",
    );
  });

  [
    [120, 31, 64, 20],
    [10, 52, 76, 22],
    [-35, 43, 92, 24],
    [-76, 8, 76, 24],
    [168, -12, 82, 28],
  ].forEach(([lon, lat, rx, ry]) => {
    drawIntensityBlob(
      ctx,
      width,
      height,
      lon,
      lat,
      rx,
      ry,
      "rgba(255, 255, 238, 0.54)",
      "rgba(255, 240, 72, 0.42)",
      "rgba(45, 196, 255, 0.18)",
    );
  });
  ctx.restore();
}

function drawWindEye(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  lon: number,
  lat: number,
  radius: number,
  color: string,
) {
  const center = project([lon, lat], width, height);
  ctx.save();
  ctx.translate(center.x, center.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  for (let i = 1; i <= 4; i += 1) {
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * i * 0.25, radius * i * 0.16, i * 0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(235, 252, 255, 0.76)";
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(2.5, radius * 0.08), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCirculationOverlay(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  drawWavyBand(ctx, width, height, 0, 2.8, 74, 8, "rgba(255, 42, 76, 0.76)", 46);
  drawWavyBand(ctx, width, height, 0, 2.2, 74, 18, "rgba(255, 248, 242, 0.34)", 7);
  drawWavyBand(ctx, width, height, 30, 2.2, 62, 24, "rgba(255, 218, 68, 0.72)", 39);
  drawWavyBand(ctx, width, height, -30, 2.2, 62, -18, "rgba(255, 218, 68, 0.72)", 39);
  drawWavyBand(ctx, width, height, 55, 3.6, 58, 12, "rgba(189, 73, 255, 0.68)", 30);
  drawWavyBand(ctx, width, height, -55, 3.6, 58, -12, "rgba(189, 73, 255, 0.68)", 30);
  drawWavyBand(ctx, width, height, 72, 2.2, 54, 20, "rgba(130, 239, 255, 0.42)", 18);
  drawWavyBand(ctx, width, height, -72, 2.2, 54, -20, "rgba(130, 239, 255, 0.42)", 18);

  [0, 28, -28, 50, -50].forEach((lat, row) => {
    for (let lon = -170; lon <= 170; lon += 20) {
      const yOffset = Math.sin((lon + row * 19) * Math.PI / 56) * (Math.abs(lat) > 40 ? 4 : 2);
      const forward = lat >= 0 ? 20 : -20;
      drawPolyline(
        ctx,
        width,
        height,
        [[lon, lat + yOffset], [lon + forward, lat + yOffset + Math.sin(lon * Math.PI / 70) * 1.4]],
        Math.abs(lat) > 40 ? "rgba(236, 252, 255, 0.9)" : "rgba(255, 255, 255, 0.82)",
        Math.abs(lat) > 40 ? 4.2 : 3.8,
      );
    }
  });

  drawWindEye(ctx, width, height, 135, 18, 46, "rgba(110, 235, 255, 0.7)");
  drawWindEye(ctx, width, height, -54, 34, 38, "rgba(100, 218, 255, 0.58)");
  drawWindEye(ctx, width, height, 76, -28, 42, "rgba(120, 238, 255, 0.62)");
  drawWindEye(ctx, width, height, -148, -42, 32, "rgba(255, 205, 110, 0.54)");
  ctx.restore();
}

function drawLatitudeGuides(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  [
    { lat: 0, label: "赤道 0°", color: "rgba(255, 238, 120, 0.82)", width: 2.4 },
    { lat: 23.5, label: "北回归线", color: "rgba(255, 184, 92, 0.7)", width: 1.8 },
    { lat: -23.5, label: "南回归线", color: "rgba(255, 184, 92, 0.7)", width: 1.8 },
    { lat: 66.5, label: "北极圈", color: "rgba(116, 231, 255, 0.72)", width: 1.6 },
    { lat: -66.5, label: "南极圈", color: "rgba(116, 231, 255, 0.72)", width: 1.6 },
  ].forEach((line) => {
    drawPolyline(ctx, width, height, [[-180, line.lat], [180, line.lat]], line.color, line.width);
    const pos = project([-167, line.lat], width, height);
    ctx.fillStyle = line.color;
    ctx.font = "bold 19px Microsoft YaHei, sans-serif";
    ctx.fillText(line.label, pos.x + 8, pos.y - 5);
  });

  [
    [0, 0, 142, 24],
    [0, 30, 142, 20],
    [0, -30, 142, 20],
    [0, 60, 142, 18],
    [0, -60, 142, 18],
  ].forEach(([lon, lat, rx, ry]) => {
    drawSoftEllipse(ctx, width, height, lon, lat, rx, ry, "rgba(255, 255, 255, 0.035)");
  });
  ctx.restore();
}

function drawLandSeaExplanation(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  drawIntensityBlob(ctx, width, height, 85, 48, 180, 58, "rgba(255, 98, 68, 0.42)", "rgba(255, 184, 74, 0.24)", "rgba(255, 232, 82, 0.04)");
  drawIntensityBlob(ctx, width, height, -102, 36, 114, 42, "rgba(255, 106, 70, 0.34)", "rgba(255, 184, 76, 0.18)", "rgba(255, 230, 90, 0.04)");
  drawIntensityBlob(ctx, width, height, -150, 0, 150, 58, "rgba(48, 218, 255, 0.28)", "rgba(49, 118, 255, 0.18)", "rgba(0, 0, 0, 0)");
  drawIntensityBlob(ctx, width, height, 155, -18, 130, 54, "rgba(45, 226, 255, 0.24)", "rgba(49, 118, 255, 0.16)", "rgba(0, 0, 0, 0)");
  ctx.restore();
}

function drawTerrainExplanation(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  [
    { lon: 88, lat: 32, rx: 92, ry: 28, label: "青藏高原" },
    { lon: -70, lat: -22, rx: 38, ry: 104, label: "安第斯山脉" },
    { lon: -112, lat: 44, rx: 44, ry: 74, label: "落基山脉" },
    { lon: 36, lat: 0, rx: 48, ry: 40, label: "东非高原" },
  ].forEach((item) => {
    drawIntensityBlob(
      ctx,
      width,
      height,
      item.lon,
      item.lat,
      item.rx,
      item.ry,
      "rgba(236, 223, 255, 0.7)",
      "rgba(161, 103, 255, 0.42)",
      "rgba(82, 214, 255, 0.1)",
    );
    const pos = project([item.lon, item.lat], width, height);
    ctx.fillStyle = "rgba(246, 252, 255, 0.82)";
    ctx.font = "bold 17px Microsoft YaHei, sans-serif";
    ctx.fillText(item.label, pos.x + 12, pos.y - 8);
  });
  drawPolyline(ctx, width, height, [[72, 28], [82, 31], [92, 32], [103, 29]], "rgba(255, 244, 180, 0.86)", 4.4);
  drawPolyline(ctx, width, height, [[-74, 8], [-72, -8], [-70, -24], [-69, -42], [-73, -55]], "rgba(255, 244, 180, 0.82)", 4);
  ctx.restore();
}

function drawUncertaintyOverlay(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  ctx.strokeStyle = "rgba(218, 112, 255, 0.55)";
  ctx.lineWidth = 2.2;
  for (let lon = -180; lon <= 180; lon += 18) {
    drawPolyline(ctx, width, height, [[lon, 62], [lon + 22, 76]], "rgba(218, 112, 255, 0.32)", 2);
    drawPolyline(ctx, width, height, [[lon, -62], [lon + 22, -76]], "rgba(218, 112, 255, 0.28)", 2);
  }
  [
    [88, 32, 88, 26],
    [-70, -22, 42, 94],
    [145, 12, 92, 36],
    [-15, 58, 92, 30],
  ].forEach(([lon, lat, rx, ry]) => {
    drawIntensityBlob(
      ctx,
      width,
      height,
      lon,
      lat,
      rx,
      ry,
      "rgba(238, 126, 255, 0.46)",
      "rgba(108, 126, 255, 0.3)",
      "rgba(0, 0, 0, 0)",
    );
  });
  ctx.restore();
}

export function createClimateTexture(layer: ClimateLayer, year: number, scenario: Scenario) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  drawEarthBase(ctx, canvas.width, canvas.height);
  drawClimateOverlay(ctx, canvas.width, canvas.height, layer, year, scenario);
  drawLandDefinition(ctx, canvas.width, canvas.height);
  drawClouds(ctx, canvas.width, canvas.height, year);

  ctx.globalCompositeOperation = "screen";
  const glow = ctx.createRadialGradient(420, 220, 30, 512, 256, 560);
  glow.addColorStop(0, "rgba(255,255,255,0.04)");
  glow.addColorStop(0.42, "rgba(50,210,255,0.05)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "source-over";

  return canvas;
}

export function createClimateOverlayTexture(layer: ClimateLayer, year: number, scenario: Scenario) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawClimateOverlay(ctx, canvas.width, canvas.height, layer, year, scenario);

  if (layer === "temperature" || layer === "prediction" || layer === "anomaly" || layer === "warmingRate" || layer === "extremeRisk" || layer === "hotspots") {
    drawTemperatureContours(ctx, canvas.width, canvas.height, year, scenario);
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const north = ctx.createLinearGradient(0, 0, 0, canvas.height * 0.45);
    north.addColorStop(0, scenario === "high" && year > 2035 ? "rgba(255, 75, 70, 0.32)" : "rgba(255, 178, 82, 0.18)");
    north.addColorStop(1, "rgba(255, 178, 82, 0)");
    ctx.fillStyle = north;
    ctx.fillRect(0, 0, canvas.width, canvas.height * 0.45);
    ctx.restore();
  }

  if (layer === "precipitation") {
    drawRainBelts(ctx, canvas.width, canvas.height, year);
  }

  if (layer === "circulation" || layer === "pressureWinds") {
    drawCirculationOverlay(ctx, canvas.width, canvas.height);
  }

  if (layer === "latitude") {
    drawLatitudeGuides(ctx, canvas.width, canvas.height);
  }

  if (layer === "landSea") {
    drawLandSeaExplanation(ctx, canvas.width, canvas.height);
  }

  if (layer === "terrain") {
    drawTerrainExplanation(ctx, canvas.width, canvas.height);
  }

  if (layer === "uncertainty") {
    drawUncertaintyOverlay(ctx, canvas.width, canvas.height);
  }

  return canvas;
}

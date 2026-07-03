export type ClimateLayer =
  | "temperature"
  | "precipitation"
  | "zones"
  | "circulation"
  | "prediction"
  | "latitude"
  | "pressureWinds"
  | "landSea"
  | "terrain"
  | "anomaly"
  | "warmingRate"
  | "extremeRisk"
  | "hotspots"
  | "uncertainty"
  | "factorContribution"
  | "aiZoning";

export type Scenario = "low" | "medium" | "high";

export interface ClimateState {
  year: number;
  layer: ClimateLayer;
  scenario: Scenario;
}

export interface LayerDefinition {
  key: ClimateLayer;
  title: string;
  desc: string;
  group: "base" | "explain" | "change" | "geoai";
}

export const LAYER_LABELS: Record<ClimateLayer, string> = {
  temperature: "气温变化",
  precipitation: "降水变化",
  zones: "气候带分布",
  circulation: "大气环流",
  prediction: "未来预测",
  latitude: "纬度地带性",
  pressureWinds: "气压带风带",
  landSea: "海陆热力差异",
  terrain: "地形垂直分异",
  anomaly: "气温距平",
  warmingRate: "升温速率",
  extremeRisk: "极端高温风险区",
  hotspots: "气候热点区识别",
  uncertainty: "预测不确定性",
  factorContribution: "模型因子贡献度",
  aiZoning: "AI气候区划",
};

export const LAYER_GROUPS: Array<{
  key: LayerDefinition["group"];
  title: string;
  subtitle: string;
  layers: LayerDefinition[];
}> = [
  {
    key: "base",
    title: "基础气候层",
    subtitle: "气温、降水、气候带与风场",
    layers: [
      { key: "temperature", title: LAYER_LABELS.temperature, desc: "全球冷热色阶 · ℃", group: "base" },
      { key: "precipitation", title: LAYER_LABELS.precipitation, desc: "雨带与强降水等级 · mm", group: "base" },
      { key: "zones", title: LAYER_LABELS.zones, desc: "热带、温带、寒带与特殊区", group: "base" },
      { key: "circulation", title: LAYER_LABELS.circulation, desc: "三圈环流与全球风场", group: "base" },
      { key: "prediction", title: LAYER_LABELS.prediction, desc: "2035-2055情景模拟", group: "base" },
    ],
  },
  {
    key: "explain",
    title: "地理解释层",
    subtitle: "把分布规律直接标出来",
    layers: [
      { key: "latitude", title: LAYER_LABELS.latitude, desc: "赤道、回归线、极圈", group: "explain" },
      { key: "pressureWinds", title: LAYER_LABELS.pressureWinds, desc: "信风、西风、副热带高压", group: "explain" },
      { key: "landSea", title: LAYER_LABELS.landSea, desc: "陆地升温快、海洋调节强", group: "explain" },
      { key: "terrain", title: LAYER_LABELS.terrain, desc: "高原山地与垂直气候带", group: "explain" },
    ],
  },
  {
    key: "change",
    title: "变化分析层",
    subtitle: "距平、速率、热点与风险",
    layers: [
      { key: "anomaly", title: LAYER_LABELS.anomaly, desc: "相对1991-2020平均值 · ℃", group: "change" },
      { key: "warmingRate", title: LAYER_LABELS.warmingRate, desc: "1961-2024升温速率 · ℃/10a", group: "change" },
      { key: "extremeRisk", title: LAYER_LABELS.extremeRisk, desc: "极端高温暴露等级", group: "change" },
      { key: "hotspots", title: LAYER_LABELS.hotspots, desc: "增温与脆弱性叠加区", group: "change" },
    ],
  },
  {
    key: "geoai",
    title: "GeoAI预测层",
    subtitle: "模型、因子、区划与不确定性",
    layers: [
      { key: "prediction", title: "2035-2055预测", desc: "未来气候情景推演", group: "geoai" },
      { key: "uncertainty", title: LAYER_LABELS.uncertainty, desc: "高山、极地、海陆过渡区", group: "geoai" },
      { key: "factorContribution", title: LAYER_LABELS.factorContribution, desc: "纬度、海拔、距海距离等", group: "geoai" },
      { key: "aiZoning", title: LAYER_LABELS.aiZoning, desc: "AI识别气候功能区", group: "geoai" },
    ],
  },
];

export const SCENARIO_LABELS: Record<Scenario, string> = {
  low: "低排放",
  medium: "中排放",
  high: "高排放",
};

export const SCENARIO_FACTORS: Record<Scenario, number> = {
  low: 0.8,
  medium: 1.2,
  high: 1.8,
};

export const FEATURE_IMPORTANCE = [
  { factor: "纬度", value: 32, desc: "控制太阳辐射收入，是气温空间分异的首要因子。" },
  { factor: "海拔", value: 24, desc: "影响气温垂直递减和地形降水。" },
  { factor: "距海距离", value: 18, desc: "反映海陆热力差异和海洋调节作用。" },
  { factor: "历史趋势", value: 15, desc: "用于识别持续变暖或降水异常区域。" },
  { factor: "植被覆盖", value: 11, desc: "影响地表反照率、蒸散发和局地热量收支。" },
];

export const MODEL_INPUTS = ["纬度", "经度", "海拔", "距海距离", "NDVI", "历史气温", "历史降水", "城市化强度"];

export function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

export function getWarmingProgress(year: number) {
  return clamp((year - 1961) / 94);
}

export function getTemperatureAnomaly(latitude: number, year: number, scenario: Scenario) {
  const warming = getWarmingProgress(year);
  const warmingFactor = SCENARIO_FACTORS[scenario];
  const polarAmplification = Math.abs(latitude) / 90;
  return warming * warmingFactor * (1 + polarAmplification * 0.8);
}

export function getGlobalAnomaly(year: number, scenario: Scenario) {
  const factor = SCENARIO_FACTORS[scenario];
  const historicBoost = year > 2000 ? 0.12 : 0;
  const predictionBoost = year > 2024 ? ((year - 2024) / 31) * 0.18 : 0;
  return Number((getWarmingProgress(year) * factor * 1.72 + historicBoost + predictionBoost).toFixed(2));
}

export function getWarmingRate(year: number, scenario: Scenario) {
  const current = getGlobalAnomaly(year, scenario);
  const baseline = getGlobalAnomaly(1961, scenario);
  const decades = Math.max(0.1, (Math.min(year, 2055) - 1961) / 10);
  return Number(((current - baseline) / decades).toFixed(2));
}

export function getRiskLevel(year: number, scenario: Scenario) {
  const anomaly = getGlobalAnomaly(year, scenario);
  if (anomaly < 0.7) return { label: "低风险", tone: "#3ceca1" };
  if (anomaly < 1.3) return { label: "关注风险", tone: "#ffe167" };
  if (anomaly < 2.0) return { label: "较高风险", tone: "#ff9f43" };
  if (anomaly < 2.8) return { label: "高风险", tone: "#ff5f5f" };
  return { label: "极端风险", tone: "#ff2d83" };
}

export function getPhaseLabel(year: number) {
  if (year <= 1961) return "基准期";
  if (year < 1990) return "历史观测回放";
  if (year < 2000) return "工业化加速期";
  if (year <= 2024) return "当前观测期";
  if (year < 2035) return "AI预测模式";
  if (year < 2055) return "未来风险窗口";
  return "长期预测情景";
}

export function getClimateMetrics(state: ClimateState) {
  const anomaly = getGlobalAnomaly(state.year, state.scenario);
  const risk = getRiskLevel(state.year, state.scenario);
  const polarIndex = clamp(getTemperatureAnomaly(78, state.year, state.scenario) / 3.6, 0, 1);
  const extremeIndex = Math.round(clamp(anomaly / 3.2, 0, 1) * 100);
  const predictionConfidence = state.year <= 2024 ? 92 : Math.round(88 - (state.year - 2025) * 0.42);
  const warmingRate = getWarmingRate(state.year, state.scenario);

  return {
    anomaly,
    baseline: "1991-2020",
    warmingRate,
    rateUnit: "℃/10a",
    risk,
    polarIndex: Math.round(polarIndex * 100),
    extremeIndex,
    confidence: Math.max(72, predictionConfidence),
    uncertainty: Math.min(38, Math.max(8, 100 - Math.max(72, predictionConfidence))),
    phase: getPhaseLabel(state.year),
  };
}

function layerPhenomenon(state: ClimateState) {
  const metrics = getClimateMetrics(state);
  const scenarioLabel = SCENARIO_LABELS[state.scenario];
  const prediction = state.year >= 2025 ? "AI预测" : "历史观测";

  const common = `${state.year}年 · ${prediction} · ${scenarioLabel}`;
  const map: Record<ClimateLayer, string> = {
    temperature: `${common}：低纬高温带明显，高纬地区升温信号更强；全球平均气温距平约 ${metrics.anomaly}℃。`,
    precipitation: `${common}：赤道低压带、季风区和中纬锋面雨带更突出，强降水核心呈带状和斑块状分布。`,
    zones: `${common}：气候类型仍以纬度地带性为基本骨架，干旱区、高原区和季风区形成局地分异。`,
    circulation: `${common}：三圈环流、信风、西风和副热带高压带共同控制全球水热再分配。`,
    prediction: `${common}：未来增暖范围扩大，高纬放大效应和大陆内部高温风险增强。`,
    latitude: `${common}：赤道、回归线、极圈构成气温和太阳辐射差异的主轴。`,
    pressureWinds: `${common}：赤道低压多上升雨带，副热带高压控制区易形成干旱带，中纬西风输送水汽。`,
    landSea: `${common}：大陆升温更快、昼夜和季节变化更大，海洋升温慢但调节范围广。`,
    terrain: `${common}：青藏高原、安第斯山等高海拔区表现出低温、迎风坡降水和雨影效应。`,
    anomaly: `${common}：相对1991-2020年平均值，全球气温距平约 ${metrics.anomaly}℃，高纬距平更大。`,
    warmingRate: `${common}：1961年至当前的模拟升温速率约 ${metrics.warmingRate}℃/10a，2000年后斜率明显增大。`,
    extremeRisk: `${common}：极端高温风险指数 ${metrics.extremeIndex}/100，副热带大陆和城市群更敏感。`,
    hotspots: `${common}：气候热点集中在北极边缘、干旱半干旱带、山地冰川区和人口密集沿海带。`,
    uncertainty: `${common}：高山、极地边缘、海陆交界和资料稀疏区预测不确定性较高，约 ${metrics.uncertainty}%。`,
    factorContribution: `${common}：模型判断最关键因子为纬度、海拔和距海距离，三者合计贡献约74%。`,
    aiZoning: `${common}：GeoAI将全球识别为升温放大区、季风增强区、干旱扩张区和海洋缓冲区。`,
  };
  return map[state.layer];
}

function layerCause(state: ClimateState) {
  const map: Record<ClimateLayer, string> = {
    temperature: "原因：太阳高度角随纬度变化，太阳辐射由赤道向两极递减；温室气体增强地表长波辐射吸收，放大全球变暖。",
    precipitation: "原因：降水取决于水汽来源和空气上升运动；赤道低压、季风环流和锋面抬升会形成强雨带。",
    zones: "原因：气候带由纬度热量差异奠定基础，再受海陆位置、大气环流和地形影响产生区域差异。",
    circulation: "原因：太阳辐射纬度差异造成气压梯度，叠加地转偏向力，形成 Hadley、Ferrel、Polar 三圈环流。",
    prediction: "原因：未来气候变化取决于排放情景、海陆热力差异、冰雪反照率反馈和区域环流调整。",
    latitude: "原因：纬度决定太阳高度角和昼夜长短，是解释气温纬度地带性的第一把钥匙。",
    pressureWinds: "原因：赤道低压盛行上升气流，副热带高压盛行下沉气流，信风和西风决定水汽输送路径。",
    landSea: "原因：陆地比热容小、升温降温快；海洋比热容大、蒸发强，对沿海气候有缓冲作用。",
    terrain: "原因：海拔升高气温降低，山地迎风坡水汽抬升多雨，背风坡下沉增温易形成雨影区。",
    anomaly: "原因：气温距平反映当前或未来气温相对气候平均态的偏离，能消除不同地区绝对温度差异。",
    warmingRate: "原因：升温速率体现单位时间内的变化斜率，受温室气体累积、下垫面反馈和海洋吸热滞后影响。",
    extremeRisk: "原因：高背景温度叠加城市化、干旱、下垫面改变，会提高极端高温事件发生概率。",
    hotspots: "原因：当升温幅度、生态脆弱性和人口暴露度同时较高时，区域会成为气候变化热点。",
    uncertainty: "原因：复杂地形、海陆过渡区和极地边缘空间异质性强，观测资料少，模型误差范围更大。",
    factorContribution: "原因：GeoAI综合纬度、经度、海拔、距海距离、NDVI和历史序列，按贡献度解释预测结果。",
    aiZoning: "原因：AI气候区划不是行政边界，而是依据热量、水分、环流和历史变化特征进行聚类识别。",
  };
  return map[state.layer];
}

function layerPattern(state: ClimateState) {
  const map: Record<ClimateLayer, string> = {
    temperature: "规律：气温总体由赤道向两极递减，但大陆内部、沙漠区和高原区会形成局地异常。",
    precipitation: "规律：多雨区常对应上升气流和水汽通道，少雨区多位于副热带高压控制区或背风坡。",
    zones: "规律：热带、温带、寒带呈纬向分布，干旱区和高原山地区打破简单带状格局。",
    circulation: "规律：气压带和风带随季节南北移动，控制降水带迁移和气候类型分布。",
    prediction: "规律：升温具有空间差异，高纬陆地区域通常比低纬海洋区域变化更剧烈。",
    latitude: "规律：赤道附近获得太阳辐射最多，向两极递减，形成气温纬度地带性。",
    pressureWinds: "规律：赤道低压对应多雨带，30度附近副热带高压对应干旱带，40-60度西风带多锋面降水。",
    landSea: "规律：同纬度地区，沿海温差小、湿度大，内陆温差大、干旱风险更高。",
    terrain: "规律：山地气候随海拔呈垂直更替，形成“山脚到山顶”的热量和植被带变化。",
    anomaly: "规律：距平越高，说明该区偏离多年平均态越明显；高纬放大效应会使极地距平突出。",
    warmingRate: "规律：速率越高，说明同一地区气候状态转换越快，生态和人类活动适应压力越大。",
    extremeRisk: "规律：极端风险常在干热大陆、副热带下沉气流区和城市化强区叠加增强。",
    hotspots: "规律：热点区并不只看温度，还看生态脆弱性、水资源压力和人口暴露。",
    uncertainty: "规律：不确定性高的地方需要把预测结果与误差范围一起阅读，避免把模型输出当作绝对结论。",
    factorContribution: "规律：纬度解释大尺度热量格局，海拔和距海距离解释区域差异，NDVI和城市化解释局地变化。",
    aiZoning: "规律：AI区划会把相似气候响应区域归为同类，用于比较区域风险和适应策略。",
  };
  return map[state.layer];
}

function layerRisk(state: ClimateState) {
  const metrics = getClimateMetrics(state);
  if (state.year >= 2035 || state.scenario === "high") {
    return `风险：若排放维持较高水平，极端高温、强降水和干旱事件可能同步增加；当前风险等级为 ${metrics.risk.label}。`;
  }
  if (state.layer === "uncertainty") {
    return "风险：预测不确定性较高区需要更多观测资料校正，课堂解读时应同时关注结果和可信区间。";
  }
  return `风险：当前为 ${metrics.risk.label}，但2000年后升温斜率增加，仍需关注区域适应和减缓措施。`;
}

function layerAIReason(state: ClimateState) {
  const metrics = getClimateMetrics(state);
  const top = FEATURE_IMPORTANCE.slice(0, 3).map((item) => `${item.factor}${item.value}%`).join("、");
  return `AI依据：模型输入 ${MODEL_INPUTS.join("、")}；当前置信度 ${metrics.confidence}%，主要贡献因子为 ${top}。`;
}

export function getDiagnosis(state: ClimateState) {
  return {
    phenomenon: layerPhenomenon(state),
    cause: layerCause(state),
    pattern: layerPattern(state),
    risk: layerRisk(state),
    ai: layerAIReason(state),
    feature: layerPhenomenon(state),
    reason: layerCause(state),
    trend: layerPattern(state),
    warning: layerRisk(state),
    learning: `学习提示：结合“${LAYER_LABELS[state.layer]}”图层，把颜色等级、空间位置和地理成因连成解释链，而不是只描述画面。`,
  };
}

export function getTrendPoints(scenario: Scenario) {
  const years = [1961, 1980, 2000, 2024, 2035, 2055];
  return years.map((year) => ({
    year,
    value: getGlobalAnomaly(year, scenario),
  }));
}

export function getTeachingSummary(state: ClimateState) {
  const metrics = getClimateMetrics(state);
  return `该图层显示全球气候变化具有明显空间差异：纬度地带性决定基本热量格局，海陆热力差异、地形和大气环流共同塑造区域差异。当前气温距平约 ${metrics.anomaly}℃，升温速率约 ${metrics.warmingRate}℃/10a，说明气候变化既有全球性，也有区域性。`;
}

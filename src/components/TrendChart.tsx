import type { Scenario } from "../utils/climateModel";
import { getClimateMetrics, getTrendPoints } from "../utils/climateModel";

interface TrendChartProps {
  scenario: Scenario;
  year: number;
}

export default function TrendChart({ scenario, year }: TrendChartProps) {
  const points = getTrendPoints(scenario);
  const metrics = getClimateMetrics({ year, scenario, layer: "anomaly" });
  const width = 420;
  const height = 156;
  const padding = 30;
  const max = Math.max(3.2, ...points.map((point) => point.value));
  const minYear = 1961;
  const maxYear = 2055;

  const coords = points.map((point) => {
    const x = padding + ((point.year - minYear) / (maxYear - minYear)) * (width - padding * 2);
    const y = height - padding - (point.value / max) * (height - padding * 2);
    return { ...point, x, y };
  });
  const path = coords.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
  const yearX = padding + ((year - minYear) / (maxYear - minYear)) * (width - padding * 2);

  return (
    <section className="trend glass">
      <div className="panel-title compact">
        <span className="kicker">TEMPERATURE ANOMALY / ℃</span>
        <h2>气温距平与升温速率分析</h2>
      </div>
      <div className="trend-meta">
        <span>基准期：1991-2020年平均值</span>
        <span>1961-当前升温速率：<strong>{metrics.warmingRate}℃/10a</strong></span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="相对1991-2020年平均值的气温距平趋势图">
        <defs>
          <linearGradient id="trendLine" x1="0" x2="1">
            <stop offset="0" stopColor="#43e7ff" />
            <stop offset="1" stopColor="#ff5577" />
          </linearGradient>
        </defs>
        <text className="axis-unit" x={padding - 16} y={padding - 10}>℃</text>
        <path d={`M ${padding} ${height - padding} H ${width - padding}`} className="axis" />
        <path d={`M ${padding} ${padding} V ${height - padding}`} className="axis" />
        {[1, 2, 3].map((tick) => {
          const y = height - padding - (tick / max) * (height - padding * 2);
          return (
            <g key={tick}>
              <path d={`M ${padding} ${y} H ${width - padding}`} className="grid-line" />
              <text x={padding - 12} y={y + 4}>{tick}</text>
            </g>
          );
        })}
        <path d={path} className="trend-path" />
        <line x1={yearX} x2={yearX} y1={padding} y2={height - padding} className="year-marker" />
        {coords.map((point) => (
          <g key={point.year}>
            <circle cx={point.x} cy={point.y} r="4" />
            <text x={point.x} y={height - 7}>{point.year}</text>
          </g>
        ))}
      </svg>
    </section>
  );
}

import { Activity, BrainCircuit, Database, Layers3 } from "lucide-react";
import type { ClimateState } from "../utils/climateModel";
import { getClimateMetrics, LAYER_LABELS } from "../utils/climateModel";

interface HeaderProps {
  state: ClimateState;
}

export default function Header({ state }: HeaderProps) {
  const metrics = getClimateMetrics(state);

  return (
    <header className="header glass">
      <div className="brand">
        <span className="kicker"><Activity size={15} /> GLOBAL CLIMATE DIGITAL TWIN</span>
        <h1>全球气候演变 · AI气候预测三维平台</h1>
        <p>60年气候变化回放 · 未来30年AI预测 · 高中地理综合探究</p>
      </div>

      <div className="status-strip">
        <div className="status-card hot-year">
          <span>当前年份</span>
          <strong>{state.year}</strong>
          <em>{metrics.phase}</em>
        </div>
        <div className="status-card">
          <Layers3 size={16} />
          <span>当前图层</span>
          <strong>{LAYER_LABELS[state.layer]}</strong>
        </div>
        <div className="status-card">
          <BrainCircuit size={16} />
          <span>AI状态</span>
          <strong>GeoAI Prediction Online</strong>
        </div>
        <div className="status-card">
          <Database size={16} />
          <span>数据状态</span>
          <strong>教学模拟数据</strong>
        </div>
      </div>
    </header>
  );
}

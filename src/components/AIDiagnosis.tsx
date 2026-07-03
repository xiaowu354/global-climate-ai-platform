import { AlertTriangle, BarChart3, Brain, Compass, GraduationCap, Layers3, Radar, TrendingUp } from "lucide-react";
import { useState } from "react";
import type { ClimateState } from "../utils/climateModel";
import {
  FEATURE_IMPORTANCE,
  LAYER_LABELS,
  MODEL_INPUTS,
  SCENARIO_LABELS,
  getClimateMetrics,
  getDiagnosis,
  getTeachingSummary,
} from "../utils/climateModel";

interface AIDiagnosisProps {
  state: ClimateState;
}

type DiagnosisTab = "phenomenon" | "cause" | "geoai" | "summary";

const causeItems = [
  {
    title: "纬度位置",
    body: "太阳辐射由赤道向两极递减，形成气温纬度地带性，是全球热量分布的基本规律。",
  },
  {
    title: "大气环流",
    body: "赤道低压多上升降水，副热带高压多下沉干旱，西风带影响中纬度水汽输送。",
  },
  {
    title: "海陆位置",
    body: "陆地升温快、热容量小；海洋升温慢、蒸发强，对沿海气候有调节作用。",
  },
  {
    title: "地形影响",
    body: "海拔升高气温降低，迎风坡多降水，背风坡易形成雨影和干热环境。",
  },
  {
    title: "人类活动",
    body: "温室气体排放增强大气保温作用，城市化和土地利用变化改变下垫面热量收支。",
  },
];

export default function AIDiagnosis({ state }: AIDiagnosisProps) {
  const [tab, setTab] = useState<DiagnosisTab>("phenomenon");
  const diagnosis = getDiagnosis(state);
  const metrics = getClimateMetrics(state);

  return (
    <section className="diagnosis glass">
      <div className="panel-heading">
        <div>
          <span className="kicker"><Brain size={14} /> AI CLIMATE DIAGNOSIS</span>
          <h2>AI地理分析报告</h2>
        </div>
        <div className="risk-pill" style={{ "--risk": metrics.risk.tone } as React.CSSProperties}>
          <AlertTriangle size={15} />
          {metrics.risk.label}
        </div>
      </div>

      <div className="diagnosis-metrics">
        <span>气温距平 <strong>{metrics.anomaly}℃</strong><em>基准 {metrics.baseline}</em></span>
        <span>升温速率 <strong>{metrics.warmingRate}</strong><em>{metrics.rateUnit}</em></span>
        <span>极端指数 <strong>{metrics.extremeIndex}</strong><em>/100</em></span>
        <span>AI置信度 <strong>{metrics.confidence}%</strong><em>不确定性 {metrics.uncertainty}%</em></span>
      </div>

      <div className="diagnosis-tabs" role="tablist" aria-label="AI地理分析报告标签">
        {[
          { key: "phenomenon", label: "气候现象", icon: Radar },
          { key: "cause", label: "地理成因", icon: Compass },
          { key: "geoai", label: "GeoAI模型", icon: BarChart3 },
          { key: "summary", label: "风险总结", icon: GraduationCap },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              className={tab === item.key ? "active" : ""}
              key={item.key}
              type="button"
              onClick={() => setTab(item.key as DiagnosisTab)}
            >
              <Icon size={13} />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === "phenomenon" && (
        <div className="diagnosis-tab-panel">
          <article className="ai-card primary">
            <strong><Layers3 size={15} /> 当前识别图层</strong>
            <p>{state.year}年 · {LAYER_LABELS[state.layer]} · {SCENARIO_LABELS[state.scenario]} · {state.year <= 2024 ? "历史观测" : "AI预测"}</p>
          </article>
          <article className="ai-card compact">
            <strong>现象-原因-规律-风险-AI解释</strong>
            <div className="analysis-chain">
              {[
                ["现象", diagnosis.phenomenon],
                ["原因", diagnosis.cause],
                ["规律", diagnosis.pattern],
                ["风险", diagnosis.risk],
                ["AI", diagnosis.ai],
              ].map(([title, body]) => (
                <p key={title}>
                  <em>{title}</em>
                  <span>{body}</span>
                </p>
              ))}
            </div>
          </article>
        </div>
      )}

      {tab === "cause" && (
        <div className="diagnosis-tab-panel cause-list">
          {causeItems.map((item) => (
            <article className="ai-card compact" key={item.title}>
              <strong>{item.title}</strong>
              <p>{item.body}</p>
            </article>
          ))}
        </div>
      )}

      {tab === "geoai" && (
        <div className="diagnosis-tab-panel">
          <article className="ai-card primary">
            <strong><Brain size={15} /> 模型输入因子</strong>
            <div className="model-inputs">
              {MODEL_INPUTS.map((item) => <span key={item}>{item}</span>)}
            </div>
          </article>
          <article className="ai-card">
            <strong><BarChart3 size={15} /> 特征重要性</strong>
            <div className="importance-bars">
              {FEATURE_IMPORTANCE.map((item) => (
                <div className="importance-row" key={item.factor}>
                  <span>{item.factor}</span>
                  <i><b style={{ width: `${item.value}%` }} /></i>
                  <em>{item.value}%</em>
                </div>
              ))}
            </div>
          </article>
          <article className="ai-card warning">
            <strong><AlertTriangle size={15} /> 不确定性说明</strong>
            <p>高山地区、海陆交界、极地边缘和资料稀疏区空间异质性强，模型误差可能更大，因此未来预测必须同时展示结果和不确定性。</p>
          </article>
        </div>
      )}

      {tab === "summary" && (
        <div className="diagnosis-tab-panel">
          <article className="ai-card primary">
            <strong><TrendingUp size={15} /> 课程作业总结句</strong>
            <p>{getTeachingSummary(state)}</p>
          </article>
          <article className="ai-card">
            <strong>可用于汇报的表达</strong>
            <p>本平台不是单纯展示热力图，而是把气候变化可视化、物理地理解释和GeoAI预测结合起来，体现GIS与人工智能在地理分析中的应用。</p>
          </article>
        </div>
      )}

      <div className="diagnosis-tags">
        <span>{metrics.phase}</span>
        <span>{SCENARIO_LABELS[state.scenario]}</span>
        <span>{LAYER_LABELS[state.layer]}</span>
      </div>
    </section>
  );
}

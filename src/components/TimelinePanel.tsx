import { FileText, Pause, Play, RotateCcw } from "lucide-react";
import type { Scenario } from "../utils/climateModel";
import { SCENARIO_LABELS } from "../utils/climateModel";

interface TimelinePanelProps {
  year: number;
  scenario: Scenario;
  playing: boolean;
  onYearChange: (year: number) => void;
  onScenarioChange: (scenario: Scenario) => void;
  onTogglePlaying: () => void;
  onReport: () => void;
  onReset: () => void;
}

export default function TimelinePanel({
  year,
  scenario,
  playing,
  onYearChange,
  onScenarioChange,
  onTogglePlaying,
  onReport,
  onReset,
}: TimelinePanelProps) {
  const progress = ((year - 1961) / (2055 - 1961)) * 100;

  return (
    <footer className="timeline glass">
      <div className="timeline-head">
        <div>
          <span className="kicker">TIME AXIS & SCENARIO CONTROL</span>
          <h2>时间轴与情景控制</h2>
        </div>
        <div className="timeline-actions">
          <button type="button" className="control-btn" onClick={onTogglePlaying}>
            {playing ? <Pause size={17} /> : <Play size={17} />}
            {playing ? "暂停" : "播放"}
          </button>
          <button type="button" className="control-btn ghost" onClick={onReset}>
            <RotateCcw size={17} />
            重置
          </button>
          <button type="button" className="control-btn report" onClick={onReport}>
            <FileText size={17} />
            生成AI气候分析报告
          </button>
        </div>
      </div>

      <div className="timeline-body">
        <div className="year-readout">
          <strong>{year}</strong>
          <span>{year <= 2024 ? "历史气候演变" : "AI未来预测"}</span>
        </div>
        <label className="time-range">
          <input
            type="range"
            min={1961}
            max={2055}
            value={year}
            style={{ "--progress": `${progress}%` } as React.CSSProperties}
            onChange={(event) => onYearChange(Number(event.target.value))}
          />
          <span className="key-years">
            <b>1961 基准期</b>
            <b>1990 工业化</b>
            <b>2000 加快</b>
            <b>2024 当前</b>
            <b>2035 风险窗口</b>
            <b>2055 长期预测</b>
          </span>
        </label>

        <div className="scenario-toggle" role="group" aria-label="排放情景切换">
          {(["low", "medium", "high"] as Scenario[]).map((item) => (
            <button className={scenario === item ? "active" : ""} type="button" key={item} onClick={() => onScenarioChange(item)}>
              {SCENARIO_LABELS[item]}
            </button>
          ))}
        </div>
      </div>
    </footer>
  );
}

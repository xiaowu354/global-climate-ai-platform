import { Check, ClipboardCopy, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { ClimateState } from "../utils/climateModel";
import { getClimateMetrics } from "../utils/climateModel";
import { generateReport } from "../utils/reportGenerator";

interface ReportModalProps {
  open: boolean;
  state: ClimateState;
  onClose: () => void;
}

export default function ReportModal({ open, state, onClose }: ReportModalProps) {
  const [copied, setCopied] = useState(false);
  const report = useMemo(() => generateReport(state), [state]);
  const metrics = getClimateMetrics(state);

  if (!open) return null;

  const copy = async () => {
    await navigator.clipboard.writeText(report);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div className="modal-backdrop">
      <section className="report-modal glass" role="dialog" aria-modal="true" aria-label="AI气候分析报告">
        <div className="modal-head">
          <div>
            <span className="kicker">AI CLIMATE REPORT</span>
            <h2>《全球气候演变与AI预测分析报告》</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="关闭报告">
            <X size={18} />
          </button>
        </div>
        <div className="report-stats">
          <span>年份 <strong>{state.year}</strong></span>
          <span>距平 <strong>{metrics.anomaly}℃</strong></span>
          <span>风险 <strong>{metrics.risk.label}</strong></span>
          <span>AI置信度 <strong>{metrics.confidence}%</strong></span>
        </div>
        <pre>{report}</pre>
        <div className="modal-actions">
          <button type="button" className="control-btn ghost" onClick={copy}>
            {copied ? <Check size={17} /> : <ClipboardCopy size={17} />}
            {copied ? "已复制" : "复制报告"}
          </button>
          <button type="button" className="control-btn report" onClick={onClose}>关闭</button>
        </div>
      </section>
    </div>
  );
}

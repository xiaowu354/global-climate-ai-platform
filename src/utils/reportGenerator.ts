import type { ClimateState } from "./climateModel";
import { getClimateMetrics, getDiagnosis, LAYER_LABELS, SCENARIO_LABELS } from "./climateModel";

export function generateReport(state: ClimateState) {
  const metrics = getClimateMetrics(state);
  const diagnosis = getDiagnosis(state);
  const layer = LAYER_LABELS[state.layer];
  const scenario = SCENARIO_LABELS[state.scenario];

  return `《全球气候演变与AI预测分析报告》

1. 当前年份
${state.year}年（${metrics.phase}）

2. 当前图层
${layer}

3. 当前排放情景
${scenario}情景，全球平均气温距平模拟值约为 ${metrics.anomaly}℃，综合风险等级为${metrics.risk.label}。

4. 全球气候变化特征
${diagnosis.feature}

5. 主要地理原因
${diagnosis.reason}

6. 未来趋势判断
${diagnosis.trend}

7. 涉及高中地理知识点
全球变暖、纬度地带性、大气环流、海陆热力性质差异、地形影响气候、等温线判读、人地协调观。

8. 学生思考问题
为什么高纬度地区升温更明显？
同样的全球变暖背景下，为什么有的地区偏湿、有的地区偏干？
低碳发展与区域适应性规划如何体现人地协调观？`;
}

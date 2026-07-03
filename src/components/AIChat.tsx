import { Bot, MessageCircle, Send, Shuffle, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { ClimateState } from "../utils/climateModel";
import { LAYER_LABELS, SCENARIO_LABELS, getClimateMetrics } from "../utils/climateModel";

interface ChatMessage {
  role: "assistant" | "user";
  text: string;
}

interface AIChatProps {
  state: ClimateState;
}

const prompts = [
  "为什么气温由赤道向两极递减？",
  "降水雨带为什么呈带状分布？",
  "三圈环流如何影响气候带？",
  "海陆热力差异怎么读图？",
  "地形为什么会造成垂直气候分异？",
  "GeoAI模型主要看哪些因子？",
  "为什么未来预测要显示不确定性？",
  "当前图层适合怎么写课堂结论？",
];

function getAnswer(question: string, state: ClimateState) {
  const metrics = getClimateMetrics(state);
  const text = question.toLowerCase();

  if (question.includes("GeoAI") || question.includes("模型") || question.includes("因子") || state.layer === "factorContribution") {
    return "结论：GeoAI不是随机画图，而是综合纬度、经度、海拔、距海距离、NDVI、历史气温、历史降水和城市化强度。地理原理上，纬度决定热量大格局，海拔和距海距离解释区域差异。建议读图时同时看特征重要性和当前图层。";
  }

  if (question.includes("不确定") || state.layer === "uncertainty") {
    return `结论：未来预测必须展示不确定性。当前AI置信度约${metrics.confidence}%，高山、极地边缘、海陆交界和资料稀疏区误差可能更大。地理原因是这些地区空间异质性强。建议把预测结果和不确定性图层一起解读。`;
  }

  if (question.includes("降水") || question.includes("雨带") || state.layer === "precipitation") {
    return "结论：雨带通常对应水汽充足和空气上升。赤道低压带多对流雨，季风区受海陆热力差异影响，西风带和锋面也会形成中纬雨带。治理或适应上，应重点关注强降水核心区的洪涝风险。";
  }

  if (question.includes("环流") || question.includes("风") || question.includes("气压") || state.layer === "circulation" || state.layer === "pressureWinds") {
    return "结论：三圈环流决定全球水热输送。赤道低压上升多雨，副热带高压下沉少雨，中纬西风输送水汽和锋面活动。读图时看风带方向、风眼尺度和气压带位置，就能解释干湿分布。";
  }

  if (question.includes("海陆") || state.layer === "landSea") {
    return "结论：海陆热力差异会造成同纬度气候差别。陆地比热容小，升温降温快；海洋比热容大，升温慢、调节强。沿海地区温差较小、湿度较高，内陆地区更易出现高温或干旱风险。";
  }

  if (question.includes("地形") || question.includes("垂直") || question.includes("海拔") || state.layer === "terrain") {
    return "结论：地形通过海拔和坡向改变气候。海拔升高气温降低，迎风坡水汽抬升多雨，背风坡下沉增温形成雨影。山地因此会出现从山脚到山顶的垂直气候分异。";
  }

  if (question.includes("纬度") || question.includes("赤道") || state.layer === "latitude") {
    return "结论：纬度是解释气温分布的首要因子。赤道太阳高度角大、单位面积获得辐射多，两极太阳高度角小、热量少，所以气温大体由赤道向两极递减，形成纬度地带性。";
  }

  if (question.includes("课堂") || question.includes("结论")) {
    return `可以这样说：当前图层为“${LAYER_LABELS[state.layer]}”，${state.year}年${SCENARIO_LABELS[state.scenario]}情景下气温距平约${metrics.anomaly}℃，升温速率约${metrics.warmingRate}℃/10a。其空间差异与纬度、海陆、地形和大气环流共同有关。`;
  }

  return `结论：当前应把“${LAYER_LABELS[state.layer]}”作为读图对象。先看色标单位，再看空间位置，最后用纬度地带性、海陆热力差异、地形和大气环流解释原因。当前风险等级为${metrics.risk.label}，AI置信度约${metrics.confidence}%。`;
}

export default function AIChat({ state }: AIChatProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const initialAnswer = useMemo(() => getAnswer("当前图层适合怎么写课堂结论？", state), [state]);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", text: "我是 GeoAI 气候助手。你可以随机提问，也可以输入关键词，我会按当前图层给出“结论—原理—建议”的地理解释。" },
  ]);

  const ask = (question: string) => {
    const clean = question.trim();
    if (!clean) return;
    setMessages((current) => [
      ...current.slice(-4),
      { role: "user", text: clean },
      { role: "assistant", text: getAnswer(clean, state) },
    ]);
    setInput("");
  };

  const askRandom = () => {
    const question = prompts[Math.floor(Math.random() * prompts.length)];
    ask(question);
  };

  return (
    <div className={`ai-chat-widget ${open ? "open" : ""}`}>
      {!open ? (
        <button className="ai-chat-launcher" type="button" onClick={() => setOpen(true)}>
          <Bot size={17} />
          <span>GeoAI 对话</span>
        </button>
      ) : (
        <section className="ai-chat-panel glass" aria-label="GeoAI气候随机对话助手">
          <div className="ai-chat-head">
            <span><MessageCircle size={15} /> GeoAI 气候助手</span>
            <button type="button" onClick={() => setOpen(false)} aria-label="收起AI对话">
              <X size={15} />
            </button>
          </div>
          <div className="ai-chat-context">
            {state.year} · {LAYER_LABELS[state.layer]} · {SCENARIO_LABELS[state.scenario]}
          </div>
          <div className="ai-chat-messages">
            {messages.length === 1 && (
              <p className="ai-chat-hint">{initialAnswer}</p>
            )}
            {messages.map((message, index) => (
              <p className={message.role} key={`${message.role}-${index}`}>
                {message.text}
              </p>
            ))}
          </div>
          <div className="ai-chat-actions">
            <button className="control-btn ghost" type="button" onClick={askRandom}>
              <Shuffle size={14} /> 随机提问
            </button>
          </div>
          <form
            className="ai-chat-input"
            onSubmit={(event) => {
              event.preventDefault();
              ask(input);
            }}
          >
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="输入：纬度、雨带、环流、模型因子、不确定性..."
              aria-label="向GeoAI提问"
            />
            <button type="submit" aria-label="发送问题">
              <Send size={15} />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}

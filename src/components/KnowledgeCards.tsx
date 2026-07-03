import { BookOpenCheck } from "lucide-react";
import { knowledgeItems, type KnowledgeItem } from "../data/knowledge";

interface KnowledgeCardsProps {
  onKnowledgeSelect: (item: KnowledgeItem) => void;
}

export default function KnowledgeCards({ onKnowledgeSelect }: KnowledgeCardsProps) {
  return (
    <section className="knowledge glass">
      <div className="panel-title compact">
        <span className="kicker">GEOGRAPHY KNOWLEDGE</span>
        <h2>高中地理知识卡片</h2>
      </div>
      <div className="knowledge-grid">
        {knowledgeItems.map((item) => (
          <button className="knowledge-card" type="button" key={item.title} onClick={() => onKnowledgeSelect(item)}>
            <span>{item.tag}</span>
            <strong>{item.title}</strong>
            <p>{item.body}</p>
            <em><BookOpenCheck size={12} /> 知识点触发</em>
          </button>
        ))}
      </div>
    </section>
  );
}

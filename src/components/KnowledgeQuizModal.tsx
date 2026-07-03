import { CheckCircle2, GraduationCap, RotateCcw, X, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import type { KnowledgeItem } from "../data/knowledge";

interface KnowledgeQuizModalProps {
  item: KnowledgeItem | null;
  onClose: () => void;
}

export default function KnowledgeQuizModal({ item, onClose }: KnowledgeQuizModalProps) {
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    setSelected(null);
  }, [item]);

  if (!item) return null;

  const correct = selected === item.quiz.answer;

  return (
    <div className="quiz-backdrop" role="dialog" aria-modal="true" aria-label={`${item.title}知识点选择题`}>
      <section className="quiz-modal glass">
        <button className="icon-button" type="button" onClick={onClose} aria-label="关闭知识点选择题">
          <X size={17} />
        </button>
        <div className="quiz-head">
          <span className="kicker"><GraduationCap size={15} /> KNOWLEDGE TRIGGER</span>
          <h2>知识点触发题</h2>
          <p>{item.tag} · {item.title}</p>
        </div>

        <div className="quiz-question">
          <strong>{item.quiz.question}</strong>
        </div>

        <div className="quiz-options">
          {item.quiz.options.map((option, index) => {
            const chosen = selected === index;
            const isAnswer = item.quiz.answer === index;
            return (
              <button
                className={`quiz-option ${chosen ? "chosen" : ""} ${selected !== null && isAnswer ? "correct" : ""} ${chosen && !isAnswer ? "wrong" : ""}`}
                type="button"
                key={option}
                onClick={() => setSelected(index)}
              >
                <b>{String.fromCharCode(65 + index)}</b>
                <span>{option}</span>
              </button>
            );
          })}
        </div>

        {selected !== null && (
          <div className={`quiz-feedback ${correct ? "correct" : "wrong"}`}>
            {correct ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
            <span>
              <strong>{correct ? "回答正确" : "再想一步"}</strong>
              {item.quiz.explanation}
            </span>
          </div>
        )}

        <div className="quiz-actions">
          <button className="control-btn ghost" type="button" onClick={() => setSelected(null)}>
            <RotateCcw size={15} /> 重答
          </button>
          <button className="control-btn" type="button" onClick={onClose}>
            完成
          </button>
        </div>
      </section>
    </div>
  );
}

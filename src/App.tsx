import { useEffect, useMemo, useState } from "react";
import AIDiagnosis from "./components/AIDiagnosis";
import AIChat from "./components/AIChat";
import CityCard from "./components/CityCard";
import GlobeViewer from "./components/GlobeViewer";
import Header from "./components/Header";
import KnowledgeCards from "./components/KnowledgeCards";
import KnowledgeQuizModal from "./components/KnowledgeQuizModal";
import LayerPanel from "./components/LayerPanel";
import ReportModal from "./components/ReportModal";
import TimelinePanel from "./components/TimelinePanel";
import TrendChart from "./components/TrendChart";
import type { ClimateCity } from "./data/cities";
import type { KnowledgeItem } from "./data/knowledge";
import type { ClimateLayer, ClimateState, Scenario } from "./utils/climateModel";

export default function App() {
  const [year, setYear] = useState(2024);
  const [layer, setLayer] = useState<ClimateLayer>("temperature");
  const [scenario, setScenario] = useState<Scenario>("medium");
  const [playing, setPlaying] = useState(false);
  const [selectedCity, setSelectedCity] = useState<ClimateCity | null>(null);
  const [selectedKnowledge, setSelectedKnowledge] = useState<KnowledgeItem | null>(null);
  const [reportOpen, setReportOpen] = useState(false);

  const state: ClimateState = useMemo(() => ({ year, layer, scenario }), [year, layer, scenario]);

  useEffect(() => {
    if (!playing) return undefined;
    const timer = window.setInterval(() => {
      setYear((current) => (current >= 2055 ? 1961 : current + 1));
    }, 520);
    return () => window.clearInterval(timer);
  }, [playing]);

  const handleLayerChange = (nextLayer: ClimateLayer) => {
    setLayer(nextLayer);
    if ((nextLayer === "prediction" || nextLayer === "uncertainty" || nextLayer === "factorContribution" || nextLayer === "aiZoning") && year < 2035) {
      setYear(2035);
    }
  };

  return (
    <div className="app-shell">
      <div className="starfield" />
      <div className="aurora aurora-warm" />
      <div className="aurora aurora-cold" />

      <Header state={state} />

      <main className="dashboard">
        <LayerPanel layer={layer} onLayerChange={handleLayerChange} />

        <section className="globe-panel glass">
          <GlobeViewer
            state={state}
            selectedCityId={selectedCity?.id ?? null}
            onSelectCity={setSelectedCity}
          />
          <CityCard
            city={selectedCity}
            year={year}
            scenario={scenario}
            onClose={() => setSelectedCity(null)}
          />
        </section>

        <aside className="right-column">
          <AIDiagnosis state={state} />
          <KnowledgeCards onKnowledgeSelect={setSelectedKnowledge} />
          <TrendChart scenario={scenario} year={year} />
        </aside>
      </main>

      <TimelinePanel
        year={year}
        scenario={scenario}
        playing={playing}
        onYearChange={setYear}
        onScenarioChange={setScenario}
        onTogglePlaying={() => setPlaying((value) => !value)}
        onReport={() => setReportOpen(true)}
        onReset={() => {
          setYear(2024);
          setLayer("temperature");
          setScenario("medium");
          setPlaying(false);
          setSelectedCity(null);
          setSelectedKnowledge(null);
        }}
      />

      <ReportModal open={reportOpen} state={state} onClose={() => setReportOpen(false)} />
      <KnowledgeQuizModal item={selectedKnowledge} onClose={() => setSelectedKnowledge(null)} />
      <AIChat state={state} />
    </div>
  );
}

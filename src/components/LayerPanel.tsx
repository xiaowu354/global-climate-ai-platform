import {
  Activity,
  BrainCircuit,
  CloudRain,
  Compass,
  Globe2,
  Layers3,
  LineChart,
  Mountain,
  Orbit,
  Sparkles,
  ThermometerSun,
  Waves,
  Wind,
} from "lucide-react";
import type { ClimateLayer } from "../utils/climateModel";
import { LAYER_GROUPS } from "../utils/climateModel";

const iconMap: Partial<Record<ClimateLayer, typeof ThermometerSun>> = {
  temperature: ThermometerSun,
  precipitation: CloudRain,
  zones: Globe2,
  circulation: Orbit,
  prediction: Sparkles,
  latitude: Compass,
  pressureWinds: Wind,
  landSea: Waves,
  terrain: Mountain,
  anomaly: Activity,
  warmingRate: LineChart,
  extremeRisk: ThermometerSun,
  hotspots: Layers3,
  uncertainty: Sparkles,
  factorContribution: BrainCircuit,
  aiZoning: Globe2,
};

interface LayerPanelProps {
  layer: ClimateLayer;
  onLayerChange: (layer: ClimateLayer) => void;
}

export default function LayerPanel({ layer, onLayerChange }: LayerPanelProps) {
  return (
    <aside className="layer-panel glass">
      <div className="panel-title">
        <span className="kicker">CLIMATE LAYERS</span>
        <h2>气候图层控制</h2>
      </div>

      <div className="layer-groups">
        {LAYER_GROUPS.map((group) => (
          <section className="layer-group" key={group.key}>
            <div className="layer-group-title">
              <strong>{group.title}</strong>
              <span>{group.subtitle}</span>
            </div>
            <div className="layer-list">
              {group.layers.map((item) => {
                const Icon = iconMap[item.key] ?? Globe2;
                const active = item.key === layer;
                return (
                  <button
                    className={`layer-button ${active ? "active" : ""}`}
                    key={`${group.key}-${item.key}`}
                    type="button"
                    onClick={() => onLayerChange(item.key)}
                  >
                    <Icon size={17} />
                    <span>
                      <strong>{item.title}</strong>
                      <em>{item.desc}</em>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <div className="layer-note">
        <strong>读图提示</strong>
        <p>先看色标单位，再看纬度、海陆、地形和环流。把“现象在哪里”与“为什么这样分布”连起来，才能形成地理解释链。</p>
      </div>
    </aside>
  );
}

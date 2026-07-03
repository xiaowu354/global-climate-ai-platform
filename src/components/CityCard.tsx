import { MapPin, X } from "lucide-react";
import type { ClimateCity } from "../data/cities";
import { getCityAnomaly } from "../data/cities";
import type { Scenario } from "../utils/climateModel";

interface CityCardProps {
  city: ClimateCity | null;
  year: number;
  scenario: Scenario;
  onClose: () => void;
}

export default function CityCard({ city, year, scenario, onClose }: CityCardProps) {
  if (!city) return null;

  return (
    <aside className="city-card glass">
      <button className="icon-button" type="button" aria-label="关闭城市资料卡" onClick={onClose}>
        <X size={16} />
      </button>
      <span className="kicker"><MapPin size={14} /> CITY CLIMATE HOTSPOT</span>
      <h3>{city.name}</h3>
      <div className="city-data">
        <span>纬度带 <strong>{city.latitudeBand}</strong></span>
        <span>气候类型 <strong>{city.climateType}</strong></span>
        <span>模拟升温 <strong>{getCityAnomaly(city, year, scenario)}℃</strong></span>
      </div>
      <p><b>主要影响因素：</b>{city.factor}</p>
      <p>{city.explanation}</p>
    </aside>
  );
}

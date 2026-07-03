import type { Scenario } from "../utils/climateModel";
import { getTemperatureAnomaly } from "../utils/climateModel";

export interface ClimateCity {
  id: string;
  name: string;
  lat: number;
  lon: number;
  latitudeBand: string;
  climateType: string;
  factor: string;
  explanation: string;
}

export const cities: ClimateCity[] = [
  {
    id: "beijing",
    name: "北京",
    lat: 39.9,
    lon: 116.4,
    latitudeBand: "北温带",
    climateType: "温带季风气候",
    factor: "海陆热力性质差异、季风环流、城市化影响",
    explanation: "夏季受东南季风影响高温多雨，冬季受冬季风影响寒冷干燥，体现季风环流对气候的塑造。",
  },
  {
    id: "london",
    name: "伦敦",
    lat: 51.5,
    lon: -0.1,
    latitudeBand: "北温带中纬度",
    climateType: "温带海洋性气候",
    factor: "西风带、北大西洋暖流、海洋调节",
    explanation: "常年受盛行西风和海洋影响，气温年较差小、降水较均匀，体现海陆位置与大气环流作用。",
  },
  {
    id: "newyork",
    name: "纽约",
    lat: 40.7,
    lon: -74,
    latitudeBand: "北温带",
    climateType: "温带大陆性湿润气候",
    factor: "纬度位置、海陆交界、城市热环境",
    explanation: "位于中纬度东岸，四季分明，沿海位置削弱极端温差，但城市化会增强局地热环境。",
  },
  {
    id: "cairo",
    name: "开罗",
    lat: 30,
    lon: 31.2,
    latitudeBand: "副热带",
    climateType: "热带沙漠气候",
    factor: "副热带高压带、下沉气流、降水稀少",
    explanation: "位于副热带高压控制区，下沉气流抑制降水，干旱少雨特征明显。",
  },
  {
    id: "singapore",
    name: "新加坡",
    lat: 1.35,
    lon: 103.8,
    latitudeBand: "赤道低纬",
    climateType: "热带雨林气候",
    factor: "赤道低压带、太阳辐射强、对流旺盛",
    explanation: "位于赤道附近，终年高温多雨，体现纬度位置和赤道低压带影响。",
  },
  {
    id: "lhasa",
    name: "拉萨",
    lat: 29.65,
    lon: 91.1,
    latitudeBand: "高原中低纬",
    climateType: "高原山地气候",
    factor: "海拔高、空气稀薄、太阳辐射强",
    explanation: "海拔高使气温偏低，空气稀薄使太阳辐射强，体现地形和高程对气候的影响。",
  },
  {
    id: "sydney",
    name: "悉尼",
    lat: -33.9,
    lon: 151.2,
    latitudeBand: "南温带",
    climateType: "亚热带湿润气候",
    factor: "海洋调节、东岸暖流、纬度位置",
    explanation: "位于南半球中低纬东岸，受海洋调节明显，气候温和湿润。",
  },
];

export function getCityAnomaly(city: ClimateCity, year: number, scenario: Scenario) {
  const altitudeBonus = city.id === "lhasa" ? -0.22 : 0;
  const urbanBonus = city.id === "beijing" || city.id === "newyork" ? 0.12 : 0;
  return Number((getTemperatureAnomaly(city.lat, year, scenario) + altitudeBonus + urbanBonus).toFixed(2));
}

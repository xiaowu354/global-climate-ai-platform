import { useCallback, useEffect, useRef, useState } from "react";
import { ZoomIn, ZoomOut } from "lucide-react";
import * as THREE from "three";
import earthTextureUrl from "../assets/nasa-earth-blue-marble.jpg";
import { cities, type ClimateCity } from "../data/cities";
import type { ClimateLayer, ClimateState } from "../utils/climateModel";
import { createClimateOverlayTexture } from "../utils/colorScale";

interface GlobeViewerProps {
  state: ClimateState;
  selectedCityId: string | null;
  onSelectCity: (city: ClimateCity) => void;
}

const LAYER_LEGENDS: Record<ClimateLayer, {
  title: string;
  unit: string;
  note: string;
  items: Array<{ label: string; color: string }>;
}> = {
  temperature: {
    title: "气温等级",
    unit: "冷暖色标",
    note: "蓝紫表示寒冷区，黄橙红表示高温区，颜色越暖代表近地面气温越高。",
    items: [
      { label: "-40", color: "#381896" },
      { label: "-20", color: "#2156d8" },
      { label: "0", color: "#26d2ff" },
      { label: "20", color: "#46e8a6" },
      { label: "30", color: "#ffe24c" },
      { label: "45+", color: "#ff364c" },
    ],
  },
  precipitation: {
    title: "降水强度",
    unit: "雨带雷达",
    note: "蓝色为弱降水，紫红为强降水，黄色核心代表极端强降水或深厚对流。",
    items: [
      { label: "弱", color: "#26acff" },
      { label: "中", color: "#2a66ff" },
      { label: "强", color: "#9752ff" },
      { label: "暴雨", color: "#ff50bc" },
      { label: "极端", color: "#fff03e" },
    ],
  },
  zones: {
    title: "气候带",
    unit: "纬度地带性",
    note: "热带、温带、寒带与干旱区、高原区叠加，体现纬度、海陆和地形影响。",
    items: [
      { label: "热带", color: "#27d782" },
      { label: "温带", color: "#ffcd56" },
      { label: "寒带", color: "#4fb0ff" },
      { label: "干旱", color: "#d29b4e" },
      { label: "高原", color: "#b276ff" },
    ],
  },
  circulation: {
    title: "环流结构",
    unit: "风带与风眼",
    note: "红黄线显示低压上升与副高下沉，青蓝线显示中纬西风，环形结构表示风眼尺度。",
    items: [
      { label: "赤道低压", color: "#ff6a56" },
      { label: "副高", color: "#ffb14e" },
      { label: "西风带", color: "#4bdfff" },
      { label: "风眼", color: "#eafcff" },
    ],
  },
  prediction: {
    title: "未来热风险",
    unit: "AI预测",
    note: "使用更强透明度显示未来高温扩张，高纬地区与大陆内部升温信号更突出。",
    items: [
      { label: "偏冷", color: "#2156d8" },
      { label: "温和", color: "#46e8a6" },
      { label: "偏暖", color: "#ffe24c" },
      { label: "高温", color: "#ff7e34" },
      { label: "极端", color: "#7e004c" },
    ],
  },
  latitude: {
    title: "纬度地带性",
    unit: "纬线解释",
    note: "赤道、回归线和极圈用于解释太阳辐射差异与气温由赤道向两极递减。",
    items: [
      { label: "赤道", color: "#ffe36a" },
      { label: "回归线", color: "#ffb85c" },
      { label: "极圈", color: "#74e7ff" },
    ],
  },
  pressureWinds: {
    title: "气压带风带",
    unit: "三圈环流",
    note: "信风、西风、副热带高压和赤道低压共同控制降水带与干旱带。",
    items: [
      { label: "信风", color: "#fff08a" },
      { label: "副高", color: "#ffb24a" },
      { label: "西风", color: "#8ff4ff" },
      { label: "风眼", color: "#eafcff" },
    ],
  },
  landSea: {
    title: "海陆热力差异",
    unit: "热容量差异",
    note: "陆地升温快、海洋升温慢，沿海地区受海洋调节，内陆温差和干旱风险更大。",
    items: [
      { label: "海洋", color: "#31dfff" },
      { label: "沿海", color: "#48e8a6" },
      { label: "大陆", color: "#ffb84a" },
      { label: "内陆", color: "#ff5f50" },
    ],
  },
  terrain: {
    title: "地形垂直分异",
    unit: "海拔影响",
    note: "高原山地表现为低温、迎风坡降水与雨影效应，形成垂直气候带。",
    items: [
      { label: "低地", color: "#2aceff" },
      { label: "山地", color: "#a66cff" },
      { label: "高原", color: "#ece0ff" },
    ],
  },
  anomaly: {
    title: "气温距平",
    unit: "距平 / ℃",
    note: "相对1991—2020年平均值的偏离程度，用于比较不同地区的升温异常。",
    items: [
      { label: "<0.5", color: "#2355d8" },
      { label: "1.0", color: "#2bdbff" },
      { label: "1.5", color: "#ffe85a" },
      { label: "2.0", color: "#ff6f40" },
      { label: "3+", color: "#7e0056" },
    ],
  },
  warmingRate: {
    title: "升温速率",
    unit: "℃ / 10a",
    note: "表示每10年升温幅度，斜率越大，区域气候适应压力越强。",
    items: [
      { label: "0.1", color: "#2355d8" },
      { label: "0.2", color: "#2bdbff" },
      { label: "0.3", color: "#ffe85a" },
      { label: "0.5", color: "#ff6f40" },
      { label: "0.8+", color: "#7e0056" },
    ],
  },
  extremeRisk: {
    title: "极端高温风险",
    unit: "风险等级",
    note: "副热带大陆、干旱区和城市化强区更容易出现极端高温暴露。",
    items: [
      { label: "低", color: "#235fc3" },
      { label: "中", color: "#3ce8a1" },
      { label: "较高", color: "#ffe24c" },
      { label: "高", color: "#ff5848" },
      { label: "极高", color: "#700058" },
    ],
  },
  hotspots: {
    title: "气候热点区",
    unit: "综合脆弱性",
    note: "热点区由升温幅度、生态脆弱性和人口暴露度共同识别。",
    items: [
      { label: "低", color: "#235fc3" },
      { label: "中", color: "#3ce8a1" },
      { label: "高", color: "#ff5848" },
      { label: "热点", color: "#700058" },
    ],
  },
  uncertainty: {
    title: "预测不确定性",
    unit: "不确定性 / %",
    note: "高山、极地边缘、海陆过渡和资料稀疏区模型误差可能更大。",
    items: [
      { label: "低", color: "#2fbbff" },
      { label: "中", color: "#747eff" },
      { label: "高", color: "#ca50ff" },
    ],
  },
  factorContribution: {
    title: "模型因子贡献度",
    unit: "GeoAI解释",
    note: "不同颜色表示纬度、海拔、距海距离等因子对预测结果的主导区域。",
    items: [
      { label: "纬度", color: "#2adaff" },
      { label: "海拔", color: "#ecdcff" },
      { label: "距海", color: "#31ecad" },
      { label: "趋势", color: "#ffb952" },
    ],
  },
  aiZoning: {
    title: "AI气候区划",
    unit: "聚类识别",
    note: "AI依据热量、水分、环流和历史变化特征识别相似气候响应区域。",
    items: [
      { label: "湿润", color: "#34cdff" },
      { label: "干热", color: "#ff5c4a" },
      { label: "高原", color: "#a46cff" },
      { label: "寒区", color: "#e1f6ff" },
    ],
  },
};

type GeoLabelKind = "country" | "region";

const geoLabels: Array<{ id: string; name: string; lat: number; lon: number; kind: GeoLabelKind }> = [
  { id: "china", name: "中国", lat: 35, lon: 104, kind: "country" },
  { id: "mongolia", name: "蒙古", lat: 46, lon: 103, kind: "country" },
  { id: "russia", name: "俄罗斯", lat: 61, lon: 92, kind: "country" },
  { id: "kazakhstan", name: "哈萨克斯坦", lat: 48, lon: 67, kind: "country" },
  { id: "usa", name: "美国", lat: 39, lon: -98, kind: "country" },
  { id: "canada", name: "加拿大", lat: 57, lon: -106, kind: "country" },
  { id: "mexico", name: "墨西哥", lat: 23, lon: -102, kind: "country" },
  { id: "brazil", name: "巴西", lat: -10, lon: -52, kind: "country" },
  { id: "argentina", name: "阿根廷", lat: -34, lon: -64, kind: "country" },
  { id: "chile", name: "智利", lat: -30, lon: -71, kind: "country" },
  { id: "australia", name: "澳大利亚", lat: -25, lon: 134, kind: "country" },
  { id: "india", name: "印度", lat: 22, lon: 79, kind: "country" },
  { id: "pakistan", name: "巴基斯坦", lat: 30, lon: 70, kind: "country" },
  { id: "iran", name: "伊朗", lat: 32, lon: 53, kind: "country" },
  { id: "saudi-arabia", name: "沙特阿拉伯", lat: 24, lon: 45, kind: "country" },
  { id: "turkey", name: "土耳其", lat: 39, lon: 35, kind: "country" },
  { id: "egypt", name: "埃及", lat: 27, lon: 30, kind: "country" },
  { id: "nigeria", name: "尼日利亚", lat: 9, lon: 8, kind: "country" },
  { id: "dr-congo", name: "刚果民主共和国", lat: -3, lon: 23, kind: "country" },
  { id: "south-africa", name: "南非", lat: -30, lon: 24, kind: "country" },
  { id: "japan", name: "日本", lat: 37, lon: 138, kind: "country" },
  { id: "korea", name: "韩国", lat: 36, lon: 128, kind: "country" },
  { id: "indonesia", name: "印度尼西亚", lat: -2, lon: 118, kind: "country" },
  { id: "uk", name: "英国", lat: 54, lon: -2, kind: "country" },
  { id: "france", name: "法国", lat: 46, lon: 2, kind: "country" },
  { id: "germany", name: "德国", lat: 51, lon: 10, kind: "country" },
  { id: "spain", name: "西班牙", lat: 40, lon: -4, kind: "country" },
  { id: "amazon", name: "亚马孙雨林", lat: -4, lon: -62, kind: "region" },
  { id: "sahara", name: "撒哈拉沙漠", lat: 23, lon: 13, kind: "region" },
  { id: "tibetan-plateau", name: "青藏高原", lat: 32, lon: 88, kind: "region" },
  { id: "north-china", name: "华北平原", lat: 37, lon: 116, kind: "region" },
  { id: "siberia", name: "西伯利亚", lat: 62, lon: 103, kind: "region" },
  { id: "great-plains", name: "北美大平原", lat: 42, lon: -101, kind: "region" },
  { id: "andes", name: "安第斯山脉", lat: -21, lon: -70, kind: "region" },
  { id: "west-europe", name: "西欧", lat: 50, lon: 5, kind: "region" },
  { id: "southeast-asia", name: "东南亚", lat: 8, lon: 107, kind: "region" },
  { id: "east-africa", name: "东非高原", lat: 0, lon: 36, kind: "region" },
  { id: "arabian", name: "阿拉伯半岛", lat: 23, lon: 45, kind: "region" },
  { id: "west-pacific", name: "西太平洋暖池", lat: 6, lon: 145, kind: "region" },
];

interface GlobeRuntime {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  globeGroup: THREE.Group;
  earth: THREE.Mesh<THREE.SphereGeometry, THREE.MeshPhongMaterial>;
  climateOverlay: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  earthTexture: THREE.Texture;
  texture: THREE.CanvasTexture;
  flowGroup: THREE.Group;
  particlesWarm: THREE.Points;
  particlesCold: THREE.Points;
  markers: THREE.Mesh[];
  cityButtons: Map<string, HTMLButtonElement>;
  geoLabels: Map<string, HTMLSpanElement>;
  raycaster: THREE.Raycaster;
  mouse: THREE.Vector2;
  frame: number;
  dragging: boolean;
  moved: boolean;
  lastX: number;
  lastY: number;
}

function latLonToVector3(lat: number, lon: number, radius: number) {
  const phi = THREE.MathUtils.degToRad(lat);
  const theta = THREE.MathUtils.degToRad(lon);
  return new THREE.Vector3(
    radius * Math.cos(phi) * Math.cos(theta),
    radius * Math.sin(phi),
    -radius * Math.cos(phi) * Math.sin(theta),
  );
}

function createGridLines(radius: number) {
  const group = new THREE.Group();
  const material = new THREE.LineBasicMaterial({
    color: 0x8ceeff,
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
  });

  for (let lat = -60; lat <= 60; lat += 30) {
    const points: THREE.Vector3[] = [];
    for (let lon = -180; lon <= 180; lon += 3) {
      points.push(latLonToVector3(lat, lon, radius));
    }
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material));
  }

  for (let lon = -150; lon <= 180; lon += 30) {
    const points: THREE.Vector3[] = [];
    for (let lat = -88; lat <= 88; lat += 3) {
      points.push(latLonToVector3(lat, lon, radius));
    }
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material));
  }

  return group;
}

function createParticleField(count: number, warm: boolean) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const orbit = i % 4;
    const angle = (i / count) * Math.PI * 2 * 4 + orbit * 0.4;
    const radius = 2.08 + Math.sin(i * 1.7) * 0.2 + orbit * 0.035;
    const y = Math.sin(angle * (warm ? 0.6 : 0.8) + orbit) * (warm ? 0.46 : 0.72);
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(angle) * radius * (warm ? 0.86 : 1.04);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: warm ? 0xff6f55 : 0x56e8ff,
    size: warm ? 0.022 : 0.018,
    transparent: true,
    opacity: warm ? 0.8 : 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Points(geometry, material);
}

function createLatitudeRibbon(lat: number, halfWidth: number, radius: number, color: number, opacity: number) {
  const segments = 180;
  const vertices: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i += 1) {
    const lon = -180 + (360 * i) / segments;
    const upper = latLonToVector3(lat + halfWidth, lon, radius);
    const lower = latLonToVector3(lat - halfWidth, lon, radius);
    vertices.push(upper.x, upper.y, upper.z, lower.x, lower.y, lower.z);
    if (i < segments) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  return new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
}

function createTube(points: THREE.Vector3[], color: number, radius: number, opacity: number) {
  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.Mesh(
    new THREE.TubeGeometry(curve, Math.max(24, points.length * 3), radius, 10, false),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
}

function addConeArrow(group: THREE.Group, position: THREE.Vector3, direction: THREE.Vector3, color: number, size = 0.08, opacity = 0.92) {
  const arrow = new THREE.Mesh(
    new THREE.ConeGeometry(size * 0.46, size, 24),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  arrow.position.copy(position);
  arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
  group.add(arrow);
}

function addWindArrow(
  group: THREE.Group,
  lat: number,
  lon: number,
  span: number,
  color: number,
  radius = 1.975,
  tubeRadius = 0.01,
) {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= 12; i += 1) {
    const progress = i / 12;
    const nextLon = lon + span * progress;
    const wave = Math.sin(THREE.MathUtils.degToRad((nextLon + lat) * 2)) * (Math.abs(lat) > 40 ? 4.2 : 2.2);
    points.push(latLonToVector3(lat + wave, nextLon, radius));
  }
  group.add(createTube(points, color, tubeRadius, 0.9));
  addConeArrow(group, points[points.length - 1], points[points.length - 1].clone().sub(points[points.length - 2]), color, 0.085);
}

function addMeridionalCell(
  group: THREE.Group,
  lon: number,
  latStart: number,
  latEnd: number,
  color: number,
  lonWidth = 18,
) {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= 34; i += 1) {
    const progress = i / 34;
    const lat = latStart + (latEnd - latStart) * progress;
    const arcLon = lon + Math.sin(progress * Math.PI) * lonWidth * 0.42;
    const radius = 1.91 + Math.sin(progress * Math.PI) * 0.3;
    points.push(latLonToVector3(lat, arcLon, radius));
  }
  for (let i = 0; i <= 34; i += 1) {
    const progress = i / 34;
    const lat = latEnd - (latEnd - latStart) * progress;
    const arcLon = lon - lonWidth + Math.sin(progress * Math.PI) * lonWidth * 0.24;
    const radius = 1.78 + Math.sin(progress * Math.PI) * 0.12;
    points.push(latLonToVector3(lat, arcLon, radius));
  }
  group.add(createTube(points, color, 0.012, 0.95));
  addConeArrow(group, points[17], points[18].clone().sub(points[16]), color, 0.08);
  addConeArrow(group, points[52], points[53].clone().sub(points[51]), color, 0.072, 0.78);
}

function createLabelSprite(text: string, color = "#f8fdff", background = "rgba(3, 9, 22, 0.78)") {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  canvas.width = 360;
  canvas.height = 108;
  if (!context) return new THREE.Sprite();

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = background;
  context.strokeStyle = "rgba(255, 255, 255, 0.28)";
  context.lineWidth = 2;
  context.beginPath();
  context.roundRect(10, 18, 340, 72, 12);
  context.fill();
  context.stroke();
  context.fillStyle = color;
  context.font = "bold 30px Microsoft YaHei, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, 180, 54);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }),
  );
  sprite.scale.set(0.54, 0.162, 1);
  return sprite;
}

function addFlowLabel(group: THREE.Group, text: string, lat: number, lon: number, color = "#f8fdff") {
  const sprite = createLabelSprite(text, color);
  sprite.position.copy(latLonToVector3(lat, lon, 2.08));
  group.add(sprite);
}

function createFlowLines() {
  const group = new THREE.Group();
  const ribbonGroup = new THREE.Group();
  [
    { lat: 0, width: 6.2, color: 0xff354c, opacity: 0.62 },
    { lat: 30, width: 5.4, color: 0xffd34a, opacity: 0.56 },
    { lat: -30, width: 5.4, color: 0xffd34a, opacity: 0.56 },
    { lat: 55, width: 4.8, color: 0xb247ff, opacity: 0.48 },
    { lat: -55, width: 4.8, color: 0xb247ff, opacity: 0.48 },
    { lat: 72, width: 3.2, color: 0x65e7ff, opacity: 0.34 },
    { lat: -72, width: 3.2, color: 0x65e7ff, opacity: 0.34 },
  ].forEach((band) => {
    ribbonGroup.add(createLatitudeRibbon(band.lat, band.width, 1.606, band.color, band.opacity));
  });
  group.add(ribbonGroup);

  const bands = [
    { lat: 0, color: 0xffedf0, radius: 1.985, tube: 0.012 },
    { lat: 30, color: 0xffe56a, radius: 1.96, tube: 0.012 },
    { lat: -30, color: 0xffe56a, radius: 1.96, tube: 0.012 },
    { lat: 55, color: 0xe56dff, radius: 1.95, tube: 0.011 },
    { lat: -55, color: 0xe56dff, radius: 1.95, tube: 0.011 },
    { lat: 72, color: 0x8ceeff, radius: 1.9, tube: 0.008 },
    { lat: -72, color: 0x8ceeff, radius: 1.9, tube: 0.008 },
  ];

  bands.forEach((band) => {
    const points: THREE.Vector3[] = [];
    for (let lon = -180; lon <= 180; lon += 4) {
      const offset = Math.sin(THREE.MathUtils.degToRad(lon * 2)) * 5;
      points.push(latLonToVector3(band.lat + offset, lon, band.radius));
    }
    group.add(createTube(points, band.color, band.tube, 0.96));
  });

  [
    { lat: 12, step: 32, span: -20, color: 0xffffff },
    { lat: -12, step: 32, span: 20, color: 0xffffff },
    { lat: 32, step: 34, span: 24, color: 0xfff2a0 },
    { lat: -32, step: 34, span: -24, color: 0xfff2a0 },
    { lat: 52, step: 30, span: 26, color: 0x9df7ff },
    { lat: -52, step: 30, span: -26, color: 0x9df7ff },
  ].forEach((band) => {
    for (let lon = -172; lon <= 172; lon += band.step) {
      addWindArrow(group, band.lat, lon, band.span, band.color);
    }
  });

  [88, 126, 164, -158].forEach((lon) => {
    addMeridionalCell(group, lon, 0, 30, 0xffdc55, 20);
    addMeridionalCell(group, lon + 12, 30, 60, 0xff70d5, 18);
    addMeridionalCell(group, lon + 20, 60, 82, 0x71eaff, 15);
    addMeridionalCell(group, lon, 0, -30, 0xffdc55, 20);
    addMeridionalCell(group, lon + 12, -30, -60, 0xff70d5, 18);
    addMeridionalCell(group, lon + 20, -60, -82, 0x71eaff, 15);
  });

  const vortices = [
    { lat: 18, lon: 135, span: 11.8, color: 0x8ff4ff },
    { lat: 34, lon: -54, span: 9.8, color: 0x78ddff },
    { lat: -28, lon: 76, span: 10.8, color: 0x7deeff },
    { lat: -42, lon: -148, span: 8.8, color: 0xffd27a },
  ];

  vortices.forEach((vortex) => {
    const points: THREE.Vector3[] = [];
    for (let i = 0; i <= 150; i += 1) {
      const progress = i / 150;
      const angle = progress * Math.PI * 2.8;
      const span = vortex.span * (1 - progress * 0.7);
      const lat = vortex.lat + Math.sin(angle) * span;
      const lon = vortex.lon + Math.cos(angle) * span * 1.45;
      points.push(latLonToVector3(lat, lon, 1.925));
    }
    group.add(createTube(points, vortex.color, 0.01, 1));
  });

  addFlowLabel(group, "赤道低压带", 2, 112, "#fff7f7");
  addFlowLabel(group, "副热带高压带", 30, 92, "#fff0a8");
  addFlowLabel(group, "中纬西风带", 52, 124, "#f4d8ff");
  addFlowLabel(group, "极地东风带", 72, 108, "#c8fbff");
  addFlowLabel(group, "哈德莱环流", 18, 150, "#fff0a8");
  addFlowLabel(group, "费雷尔环流", 45, 154, "#ffd4ff");

  group.visible = false;
  return group;
}

function disposeObject(object: THREE.Object3D) {
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(material)) material.forEach((item) => item.dispose());
    else material?.dispose();
  });
}

function updateCityHotspots(runtime: GlobeRuntime, mount: HTMLDivElement, selectedCityId: string | null) {
  const rect = mount.getBoundingClientRect();
  runtime.globeGroup.updateMatrixWorld(true);

  cities.forEach((city) => {
    const button = runtime.cityButtons.get(city.id);
    if (!button) return;

    const worldPosition = latLonToVector3(city.lat, city.lon, 1.72).applyMatrix4(runtime.globeGroup.matrixWorld);
    const screenPosition = worldPosition.clone().project(runtime.camera);
    const normal = worldPosition.clone().normalize();
    const toCamera = runtime.camera.position.clone().sub(worldPosition).normalize();
    const visible =
      normal.dot(toCamera) > 0.08
      && screenPosition.z > -1
      && screenPosition.z < 1
      && screenPosition.x > -1.12
      && screenPosition.x < 1.12
      && screenPosition.y > -1.12
      && screenPosition.y < 1.12;

    button.style.left = `${(screenPosition.x * 0.5 + 0.5) * rect.width}px`;
    button.style.top = `${(-screenPosition.y * 0.5 + 0.5) * rect.height}px`;
    button.style.opacity = visible ? (selectedCityId === city.id ? "1" : "0.88") : "0";
    button.style.pointerEvents = visible ? "auto" : "none";
    button.style.transform = `translate(-50%, -50%) scale(${selectedCityId === city.id ? 1.12 : 1})`;
  });
}

function updateGeoLabels(runtime: GlobeRuntime, mount: HTMLDivElement, zoom: number) {
  const rect = mount.getBoundingClientRect();
  runtime.globeGroup.updateMatrixWorld(true);

  geoLabels.forEach((label) => {
    const element = runtime.geoLabels.get(label.id);
    if (!element) return;

    const worldPosition = latLonToVector3(label.lat, label.lon, label.kind === "country" ? 1.705 : 1.735)
      .applyMatrix4(runtime.globeGroup.matrixWorld);
    const screenPosition = worldPosition.clone().project(runtime.camera);
    const normal = worldPosition.clone().normalize();
    const toCamera = runtime.camera.position.clone().sub(worldPosition).normalize();
    const facingCamera = normal.dot(toCamera);
    const inFrame =
      screenPosition.z > -1
      && screenPosition.z < 1
      && screenPosition.x > -0.94
      && screenPosition.x < 0.94
      && screenPosition.y > -0.88
      && screenPosition.y < 0.9;
    const scale = label.kind === "country" ? 1 : 1.06;
    const zoomVisible =
      label.kind === "country"
        ? true
        : zoom >= 1.22;
    const opacity = facingCamera > 0.16 && inFrame && zoomVisible
      ? Math.min(0.92, 0.5 + facingCamera * 0.7)
      : 0;

    element.style.left = `${(screenPosition.x * 0.5 + 0.5) * rect.width}px`;
    element.style.top = `${(-screenPosition.y * 0.5 + 0.5) * rect.height}px`;
    element.style.opacity = `${opacity}`;
    element.style.transform = `translate(-50%, -50%) scale(${scale + (zoom - 1) * 0.18})`;
  });
}

function getLayerCallouts(layer: ClimateLayer) {
  const shared = [
    { label: "赤道低压：上升气流，多雨带", x: 48, y: 47 },
    { label: "副热带高压：下沉气流，干旱带", x: 62, y: 39 },
  ];
  const map: Partial<Record<ClimateLayer, Array<{ label: string; x: number; y: number }>>> = {
    circulation: [
      { label: "赤道低压带：上升气流，多雨带", x: 51, y: 51 },
      { label: "副热带高压带：下沉气流，干旱带", x: 67, y: 42 },
      { label: "中纬西风带：水汽输送与锋面活动", x: 69, y: 28 },
      { label: "三圈环流：哈德莱、费雷尔、极地环流", x: 39, y: 25 },
    ],
    latitude: [
      { label: "赤道：太阳高度角大，热量充足", x: 50, y: 50 },
      { label: "回归线：副热带高压影响显著", x: 34, y: 41 },
      { label: "极圈：太阳辐射弱，寒冷区明显", x: 66, y: 21 },
    ],
    pressureWinds: [
      ...shared,
      { label: "中纬西风：输送水汽与锋面活动", x: 72, y: 31 },
      { label: "信风：由副高吹向赤道低压", x: 38, y: 58 },
      { label: "极地东风：高纬冷空气外流", x: 56, y: 20 },
    ],
    landSea: [
      { label: "大陆：比热容小，升温更快", x: 59, y: 35 },
      { label: "海洋：比热容大，气温变化缓慢", x: 35, y: 58 },
    ],
    terrain: [
      { label: "青藏高原：海拔高，垂直分异明显", x: 58, y: 36 },
      { label: "山地迎风坡多雨，背风坡雨影", x: 37, y: 52 },
    ],
    anomaly: [
      { label: "距平：相对1991-2020年平均值", x: 35, y: 31 },
      { label: "高纬放大：极地升温更明显", x: 63, y: 24 },
    ],
    warmingRate: [
      { label: "℃/10a：表示每10年的升温斜率", x: 36, y: 31 },
      { label: "速率越高，适应压力越大", x: 66, y: 39 },
    ],
    extremeRisk: [
      { label: "极端高温：干热大陆与城市化区叠加", x: 56, y: 41 },
      { label: "背景升温越高，热浪概率越大", x: 35, y: 58 },
    ],
    hotspots: [
      { label: "热点区：升温、脆弱性、暴露度叠加", x: 54, y: 33 },
      { label: "北极边缘和干旱带需重点关注", x: 37, y: 24 },
    ],
    uncertainty: [
      { label: "高山与极地：模型不确定性较高", x: 62, y: 28 },
      { label: "海陆交界：空间异质性强", x: 41, y: 58 },
    ],
    factorContribution: [
      { label: "纬度32%：解释热量大格局", x: 38, y: 32 },
      { label: "海拔24%：解释垂直气候分异", x: 62, y: 40 },
      { label: "距海18%：解释海陆差异", x: 46, y: 61 },
    ],
    aiZoning: [
      { label: "AI区划：按水热组合聚类", x: 48, y: 31 },
      { label: "相似响应区可比较治理策略", x: 64, y: 51 },
    ],
  };
  return map[layer] ?? [];
}

export default function GlobeViewer({ state, selectedCityId, onSelectCity }: GlobeViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const runtimeRef = useRef<GlobeRuntime | null>(null);
  const onSelectRef = useRef(onSelectCity);
  const selectedCityRef = useRef(selectedCityId);
  const zoomRef = useRef(1);
  const [zoomLevel, setZoomLevel] = useState(1);
  const legend = LAYER_LEGENDS[state.layer];
  const callouts = getLayerCallouts(state.layer);

  const applyZoom = useCallback((nextZoom: number) => {
    const zoom = THREE.MathUtils.clamp(Math.round(nextZoom * 100) / 100, 1, 1.48);
    zoomRef.current = zoom;
    setZoomLevel(zoom);

    const runtime = runtimeRef.current;
    if (!runtime) return;
    runtime.globeGroup.scale.setScalar(zoom);
    runtime.camera.position.z = 5.1 - (zoom - 1) * 0.95;
    runtime.camera.updateProjectionMatrix();
  }, []);

  const zoomActionRef = useRef(applyZoom);

  useEffect(() => {
    onSelectRef.current = onSelectCity;
  }, [onSelectCity]);

  useEffect(() => {
    selectedCityRef.current = selectedCityId;
  }, [selectedCityId]);

  useEffect(() => {
    zoomActionRef.current = applyZoom;
  }, [applyZoom]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0, 5.1);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0x87bfff, 0.48));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
    keyLight.position.set(-3.4, 2.6, 5.8);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x49dfff, 1.2);
    rimLight.position.set(4.8, 0.8, -3.4);
    scene.add(rimLight);

    const globeGroup = new THREE.Group();
    globeGroup.rotation.x = 0.6;
    globeGroup.rotation.y = 2.9;
    scene.add(globeGroup);

    const earthTexture = new THREE.TextureLoader().load(earthTextureUrl);
    earthTexture.colorSpace = THREE.SRGBColorSpace;
    earthTexture.anisotropy = 8;

    const texture = new THREE.CanvasTexture(createClimateOverlayTexture(state.layer, state.year, state.scenario));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;

    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(1.58, 128, 64),
      new THREE.MeshPhongMaterial({
        map: earthTexture,
        shininess: 22,
        specular: new THREE.Color(0x6fb7ff),
        emissive: new THREE.Color(0x031225),
        emissiveIntensity: 0.035,
      }),
    );
    globeGroup.add(earth);

    const climateOverlay = new THREE.Mesh(
      new THREE.SphereGeometry(1.592, 128, 64),
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      }),
    );
    globeGroup.add(climateOverlay);
    globeGroup.add(createGridLines(1.595));

    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.75, 96, 48),
      new THREE.MeshBasicMaterial({
        color: 0x55dfff,
        transparent: true,
        opacity: 0.16,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
      }),
    );
    scene.add(atmosphere);

    const outerGlow = new THREE.Mesh(
      new THREE.SphereGeometry(1.95, 96, 48),
      new THREE.MeshBasicMaterial({
        color: 0x1ba4ff,
        transparent: true,
        opacity: 0.045,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
      }),
    );
    scene.add(outerGlow);

    const particlesWarm = createParticleField(420, true);
    const particlesCold = createParticleField(460, false);
    scene.add(particlesWarm, particlesCold);

    const flowGroup = createFlowLines();
    globeGroup.add(flowGroup);

    const markerGroup = new THREE.Group();
    const markers: THREE.Mesh[] = [];
    cities.forEach((city) => {
      const marker = new THREE.Mesh(
        new THREE.SphereGeometry(0.035, 18, 18),
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.96,
          blending: THREE.AdditiveBlending,
        }),
      );
      marker.position.copy(latLonToVector3(city.lat, city.lon, 1.66));
      marker.userData.city = city;

      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(0.072, 18, 18),
        new THREE.MeshBasicMaterial({
          color: 0x66eaff,
          transparent: true,
          opacity: 0.2,
          blending: THREE.AdditiveBlending,
        }),
      );
      halo.position.copy(marker.position);
      halo.userData.city = city;
      markerGroup.add(halo);
      markerGroup.add(marker);
      markers.push(halo);
      markers.push(marker);
    });
    globeGroup.add(markerGroup);

    const cityButtons = new Map<string, HTMLButtonElement>();
    mount.parentElement
      ?.querySelectorAll<HTMLButtonElement>(".city-hotspot")
      .forEach((button) => {
        const cityId = button.dataset.cityId;
        if (cityId) cityButtons.set(cityId, button);
      });
    const labelElements = new Map<string, HTMLSpanElement>();
    mount.parentElement
      ?.querySelectorAll<HTMLSpanElement>(".geo-label")
      .forEach((label) => {
        const labelId = label.dataset.labelId;
        if (labelId) labelElements.set(labelId, label);
      });

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const runtime: GlobeRuntime = {
      renderer,
      scene,
      camera,
      globeGroup,
      earth,
      climateOverlay,
      earthTexture,
      texture,
      flowGroup,
      particlesWarm,
      particlesCold,
      markers,
      cityButtons,
      geoLabels: labelElements,
      raycaster,
      mouse,
      frame: 0,
      dragging: false,
      moved: false,
      lastX: 0,
      lastY: 0,
    };
    runtimeRef.current = runtime;
    applyZoom(zoomRef.current);

    const resize = () => {
      const width = Math.max(1, mount.clientWidth);
      const height = Math.max(1, mount.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(mount);
    resize();

    const dom = renderer.domElement;
    const onPointerDown = (event: PointerEvent) => {
      runtime.dragging = true;
      runtime.moved = false;
      runtime.lastX = event.clientX;
      runtime.lastY = event.clientY;
      dom.setPointerCapture(event.pointerId);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!runtime.dragging) return;
      const dx = event.clientX - runtime.lastX;
      const dy = event.clientY - runtime.lastY;
      runtime.moved = runtime.moved || Math.abs(dx) + Math.abs(dy) > 4;
      runtime.globeGroup.rotation.y += dx * 0.006;
      runtime.globeGroup.rotation.x += dy * 0.004;
      runtime.globeGroup.rotation.x = THREE.MathUtils.clamp(runtime.globeGroup.rotation.x, -0.9, 0.9);
      runtime.lastX = event.clientX;
      runtime.lastY = event.clientY;
    };
    const onPointerUp = (event: PointerEvent) => {
      runtime.dragging = false;
      dom.releasePointerCapture(event.pointerId);
    };
    const onClick = (event: MouseEvent) => {
      if (runtime.moved) return;
      const rect = dom.getBoundingClientRect();
      runtime.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      runtime.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      runtime.raycaster.setFromCamera(runtime.mouse, runtime.camera);
      const hits = runtime.raycaster.intersectObjects(runtime.markers, false);
      if (hits[0]?.object.userData.city) {
        onSelectRef.current(hits[0].object.userData.city as ClimateCity);
      }
    };
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const direction = event.deltaY < 0 ? 1 : -1;
      zoomActionRef.current(zoomRef.current + direction * 0.08);
    };

    dom.addEventListener("pointerdown", onPointerDown);
    dom.addEventListener("pointermove", onPointerMove);
    dom.addEventListener("pointerup", onPointerUp);
    dom.addEventListener("click", onClick);
    dom.addEventListener("wheel", onWheel, { passive: false });

    const animate = () => {
      runtime.frame = window.requestAnimationFrame(animate);
      if (!runtime.dragging) runtime.globeGroup.rotation.y += 0.0017;
      runtime.particlesWarm.rotation.y += 0.0032;
      runtime.particlesWarm.rotation.z += 0.0008;
      runtime.particlesCold.rotation.y -= 0.0024;
      runtime.particlesCold.rotation.x += 0.0007;
      runtime.flowGroup.rotation.y += 0.0018;
      atmosphere.rotation.y -= 0.0009;
      outerGlow.rotation.y += 0.0005;
      const scale = 1 + Math.sin(performance.now() / 580) * 0.22;
      runtime.markers.forEach((marker) => {
        marker.scale.setScalar(marker.userData.city?.id === selectedCityRef.current ? 1.8 : scale);
      });
      updateCityHotspots(runtime, mount, selectedCityRef.current);
      updateGeoLabels(runtime, mount, zoomRef.current);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(runtime.frame);
      dom.removeEventListener("pointerdown", onPointerDown);
      dom.removeEventListener("pointermove", onPointerMove);
      dom.removeEventListener("pointerup", onPointerUp);
      dom.removeEventListener("click", onClick);
      dom.removeEventListener("wheel", onWheel);
      resizeObserver.disconnect();
      runtime.texture.dispose();
      runtime.earthTexture.dispose();
      disposeObject(scene);
      renderer.dispose();
      dom.remove();
      runtimeRef.current = null;
    };
  }, []);

  useEffect(() => {
    const runtime = runtimeRef.current;
    if (!runtime) return;
    const oldTexture = runtime.texture;
    const texture = new THREE.CanvasTexture(createClimateOverlayTexture(state.layer, state.year, state.scenario));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    runtime.texture = texture;
    runtime.climateOverlay.material.map = texture;
    runtime.climateOverlay.material.needsUpdate = true;
    runtime.flowGroup.visible = state.layer === "circulation" || state.layer === "pressureWinds";
    oldTexture.dispose();
  }, [state.layer, state.year, state.scenario]);

  useEffect(() => {
    const runtime = runtimeRef.current;
    if (!runtime) return;
    runtime.markers.forEach((marker) => {
      const material = marker.material as THREE.MeshBasicMaterial;
      const selected = marker.userData.city?.id === selectedCityId;
      material.color.set(selected ? 0xfff1a3 : 0xffffff);
      marker.scale.setScalar(selected ? 1.9 : 1);
    });
  }, [selectedCityId]);

  return (
    <div className={`globe-stage ${zoomLevel > 1.12 ? "is-zoomed" : ""}`}>
      <div ref={mountRef} className="globe-canvas" aria-label="可旋转三维地球气候热力图" />
      <div className="scan-ring" />
      <div className="geo-label-layer" aria-hidden="true">
        {geoLabels.map((label) => (
          <span
            className={`geo-label ${label.kind}`}
            data-label-id={label.id}
            key={label.id}
          >
            {label.name}
          </span>
        ))}
      </div>
      {callouts.length > 0 && (
        <div className="geo-explain-layer" aria-hidden="true">
          {callouts.map((item) => (
            <span
              className={`geo-explain-callout ${state.layer}`}
              key={item.label}
              style={{ left: `${item.x}%`, top: `${item.y}%` }}
            >
              {item.label}
            </span>
          ))}
        </div>
      )}
      <div className="city-hotspots" aria-label="城市气候热点">
        {cities.map((city) => (
          <button
            className={`city-hotspot ${selectedCityId === city.id ? "active" : ""}`}
            type="button"
            key={city.id}
            data-city-id={city.id}
            onClick={() => onSelectCity(city)}
            aria-label={`查看${city.name}气候资料`}
          >
            <i />
            <span>{city.name}</span>
          </button>
        ))}
      </div>
      <div className="globe-overlay top-left">
        <span>GLOBAL HEATMAP</span>
        <strong>{state.year >= 2025 ? "AI预测模式" : "历史回放模式"}</strong>
      </div>
      <div className="globe-zoom-controls" aria-label="地球缩放控制">
        <button type="button" onClick={() => applyZoom(zoomLevel - 0.12)} aria-label="缩小地球">
          <ZoomOut size={15} />
        </button>
        <span>{Math.round(zoomLevel * 100)}%</span>
        <button type="button" onClick={() => applyZoom(zoomLevel + 0.12)} aria-label="放大地球">
          <ZoomIn size={15} />
        </button>
      </div>
      <div className={`globe-legend ${state.layer} ${zoomLevel > 1.12 ? "zoomed" : ""}`}>
        <span>{legend.unit}</span>
        <strong>{legend.title}</strong>
        <div className="legend-ramp" aria-label={legend.title}>
          {legend.items.map((item) => (
            <i key={item.label} style={{ background: item.color }}>
              <em>{item.label}</em>
            </i>
          ))}
        </div>
        <p>{legend.note}</p>
      </div>
      <div className="globe-overlay bottom-right">
        <span>拖动地球旋转 · 点击城市点位</span>
      </div>
    </div>
  );
}

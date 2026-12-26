import * as THREE from "three";

export interface ProceduralTextureSet {
  asphalt: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  buildingGlass: THREE.CanvasTexture;
  buildingConcrete: THREE.CanvasTexture;
  buildingMarket: THREE.CanvasTexture;
  metroSign: THREE.CanvasTexture;
  dlfSign: THREE.CanvasTexture;
  gipSign: THREE.CanvasTexture;
  attaSign: THREE.CanvasTexture;
  highwaySign: THREE.CanvasTexture;
  autoStandSign: THREE.CanvasTexture;
  busBanner: THREE.CanvasTexture;
  chaiSign: THREE.CanvasTexture;
  dhabaSign: THREE.CanvasTexture;
  s62Sign: THREE.CanvasTexture;
  s63Sign: THREE.CanvasTexture;
  elecMetroSign: THREE.CanvasTexture;
}

let cachedTextures: ProceduralTextureSet | null = null;

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

function finalizeRepeat(canvas: HTMLCanvasElement, rx = 1, ry = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeAsphaltTexture(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 256);
  ctx.fillStyle = "#2b303a";
  ctx.fillRect(0, 0, 256, 256);
  // Fine aggregate grain
  for (let i = 0; i < 4200; i++) {
    const shade = 34 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 6})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  // Subtle tire wear streaks
  ctx.fillStyle = "rgba(18,22,28,0.22)";
  ctx.fillRect(46, 0, 24, 256);
  ctx.fillRect(186, 0, 24, 256);
  return finalizeRepeat(c, 1, 6);
}

function makeSidewalkTexture(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 256);
  ctx.fillStyle = "#949aa3";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "#6e747e";
  ctx.lineWidth = 3;
  for (let x = 0; x <= 256; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.08})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  return finalizeRepeat(c, 4, 4);
}

function makeGrassTexture(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 256);
  ctx.fillStyle = "#2d5a34";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3800; i++) {
    const g = 75 + Math.floor(Math.random() * 48);
    ctx.fillStyle = `rgb(${32 + Math.floor(Math.random() * 25)},${g},${32 + Math.floor(Math.random() * 20)})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 4);
  }
  return finalizeRepeat(c, 16, 16);
}

function makeBuildingFacade(
  base: string,
  windowLit: string,
  windowDark: string,
  rows: number,
  cols: number,
  stripeColor?: string
): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 512);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 512);

  if (stripeColor) {
    ctx.fillStyle = stripeColor;
    for (let y = 0; y < 512; y += 512 / rows) {
      ctx.fillRect(0, y, 256, 5);
    }
  }

  const cw = 256 / cols;
  const rh = 512 / rows;
  const padX = Math.max(4, cw * 0.16);
  const padY = Math.max(4, rh * 0.22);

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const lit = Math.random() > 0.56;
      ctx.fillStyle = lit ? windowLit : windowDark;
      ctx.fillRect(col * cw + padX, r * rh + padY, cw - padX * 2, rh - padY * 2);
      // subtle mullion highlight
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.fillRect(col * cw + padX, r * rh + padY, (cw - padX * 2) * 0.35, rh - padY * 2);
    }
  }

  // Ground floor arcade band
  ctx.fillStyle = "rgba(15,23,42,0.72)";
  ctx.fillRect(0, 464, 256, 48);
  ctx.fillStyle = "#fbbf24";
  ctx.fillRect(10, 470, 236, 4);

  return finalizeRepeat(c, 1, 1);
}

function makeSignTexture(title: string, subtitle: string, bg: string, accent: string): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512, 160);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = accent;
  ctx.font = "bold 46px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 256, 66);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "600 24px Arial, sans-serif";
  ctx.fillText(subtitle, 256, 118);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function getProceduralTextures(): ProceduralTextureSet {
  if (cachedTextures) return cachedTextures;
  cachedTextures = {
    asphalt: makeAsphaltTexture(),
    sidewalk: makeSidewalkTexture(),
    grass: makeGrassTexture(),
    buildingGlass: makeBuildingFacade("#1e293b", "#7dd3fc", "#0f172a", 12, 6, "#334155"),
    buildingConcrete: makeBuildingFacade("#b8afa2", "#fde68a", "#2e3440", 10, 5, "#8b8175"),
    buildingMarket: makeBuildingFacade("#d6c2a5", "#fef08a", "#3f2e22", 6, 6, "#b45309"),
    metroSign: makeSignTexture("NOIDA SECTOR 18", "BLUE LINE • METRO STATION", "#0f2964", "#60a5fa"),
    dlfSign: makeSignTexture("DLF MALL OF INDIA", "SECTOR 18 • NOIDA", "#082f49", "#38bdf8"),
    gipSign: makeSignTexture("GREAT INDIA PLACE", "SECTOR 38A • NOIDA", "#4c0519", "#fb7185"),
    attaSign: makeSignTexture("ATTA MARKET", "SECTOR 18 BAZAAR • PROJECT NCR", "#451a03", "#fbbf24"),
    highwaySign: makeSignTexture("↑ SECTOR 18  •  → BOTANICAL", "↓ NOIDA EXPRESSWAY  •  PROJECT NCR", "#14532d", "#f8fafc"),
    autoStandSign: makeSignTexture("AUTO STAND", "SECTOR 18 METRO FEEDER", "#14532d", "#facc15"),
    busBanner: makeSignTexture("ROUTE 18A", "SECTOR 18 → EXPRESSWAY", "#09090b", "#fbbf24"),
    chaiSign: makeSignTexture("SHARMA CHAI & SNACKS", "GARAM CHAI • MAGGI • SAMOSA", "#7c2d12", "#fde047"),
    dhabaSign: makeSignTexture("NCR DHABA 62", "THALI • PARATHA • LASSI", "#7f1d1d", "#fbbf24"),
    s62Sign: makeSignTexture("SECTOR 62 IT PARK", "NOIDA CORPORATE HUB • PROJECT NCR", "#0f172a", "#38bdf8"),
    s63Sign: makeSignTexture("SECTOR 63 TECH ZONE", "H-BLOCK • D-BLOCK • ELECTRONIC CITY", "#1e1b4b", "#a78bfa"),
    elecMetroSign: makeSignTexture("ELECTRONIC CITY", "BLUE LINE • SECTOR 62/63 METRO", "#0f2964", "#60a5fa"),
  };
  return cachedTextures;
}

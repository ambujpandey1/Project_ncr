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
  const [c, ctx] = createCanvas(512, 512);
  ctx.fillStyle = "#2b2f38";
  ctx.fillRect(0, 0, 512, 512);

  // Coarse North-Indian dusty asphalt aggregate grain
  for (let i = 0; i < 14000; i++) {
    const shade = 30 + Math.floor(Math.random() * 34);
    const warm = Math.random() > 0.72 ? 8 : 0;
    ctx.fillStyle = `rgb(${shade + warm},${shade + Math.floor(warm * 0.6)},${shade + 4})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  // Subtle dusty edge shoulders
  const leftDust = ctx.createLinearGradient(0, 0, 72, 0);
  leftDust.addColorStop(0, "rgba(138,118,92,0.42)");
  leftDust.addColorStop(1, "rgba(138,118,92,0)");
  ctx.fillStyle = leftDust;
  ctx.fillRect(0, 0, 72, 512);

  const rightDust = ctx.createLinearGradient(440, 0, 512, 0);
  rightDust.addColorStop(0, "rgba(138,118,92,0)");
  rightDust.addColorStop(1, "rgba(138,118,92,0.42)");
  ctx.fillStyle = rightDust;
  ctx.fillRect(440, 0, 72, 512);

  // Realistic tire wear tracks
  ctx.fillStyle = "rgba(14,16,22,0.28)";
  ctx.fillRect(108, 0, 44, 512);
  ctx.fillRect(360, 0, 44, 512);

  // Hairline road cracks
  ctx.strokeStyle = "rgba(10,12,16,0.45)";
  ctx.lineWidth = 2;
  for (let k = 0; k < 5; k++) {
    let x = 60 + Math.random() * 390;
    let y = Math.random() * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (Math.random() - 0.5) * 28;
      y += 18 + Math.random() * 24;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  return finalizeRepeat(c, 1, 6);
}

function makeSidewalkTexture(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512, 512);
  ctx.fillStyle = "#a39c93";
  ctx.fillRect(0, 0, 512, 512);

  // Interlocking paver bricks (classic Noida footpaths)
  for (let y = 0; y < 512; y += 32) {
    const offset = (y / 32) % 2 === 0 ? 0 : 16;
    for (let x = -16; x < 512; x += 32) {
      const tone = 138 + Math.floor(Math.random() * 28);
      const isAccent = Math.random() > 0.82;
      ctx.fillStyle = isAccent ? `rgb(${tone + 18},${tone - 12},${tone - 22})` : `rgb(${tone},${tone - 4},${tone - 8})`;
      ctx.fillRect(x + offset + 1, y + 1, 30, 30);
    }
  }
  return finalizeRepeat(c, 4, 4);
}

function makeGrassTexture(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512, 512);
  ctx.fillStyle = "#3b5f35";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const g = 78 + Math.floor(Math.random() * 52);
    const r = 46 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${r},${g},${34 + Math.floor(Math.random() * 20)})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 5);
  }
  return finalizeRepeat(c, 16, 16);
}

function makeBuildingFacade(
  kind: "glass" | "concrete" | "market"
): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512, 1024);

  if (kind === "glass") {
    // Modern Noida IT Park curtain-wall glass with sky reflection gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 1024);
    skyGrad.addColorStop(0, "#1d3557");
    skyGrad.addColorStop(0.5, "#17263d");
    skyGrad.addColorStop(1, "#0f172a");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 512, 1024);

    const rows = 16;
    const cols = 8;
    const cw = 512 / cols;
    const rh = 920 / rows;
    for (let r = 0; r < rows; r++) {
      // Spandrel aluminum floor divider
      ctx.fillStyle = "#334155";
      ctx.fillRect(0, r * rh, 512, 9);
      for (let col = 0; col < cols; col++) {
        const lit = Math.random() > 0.54;
        ctx.fillStyle = lit ? "#7dd3fc" : "#0b192e";
        ctx.fillRect(col * cw + 6, r * rh + 12, cw - 12, rh - 16);
        // Diagonal glass reflection sheen
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.beginPath();
        ctx.moveTo(col * cw + 6, r * rh + 12);
        ctx.lineTo(col * cw + cw * 0.52, r * rh + 12);
        ctx.lineTo(col * cw + 6, r * rh + rh - 4);
        ctx.closePath();
        ctx.fill();
      }
    }
    // Corporate glass lobby
    ctx.fillStyle = "#0b1120";
    ctx.fillRect(0, 920, 512, 104);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(16, 932, 480, 6);
    return finalizeRepeat(c, 1, 1);
  }

  // Authentic weathered North-Indian residential plaster or bustling market building
  const isMarket = kind === "market";
  ctx.fillStyle = isMarket ? "#d8bf9b" : "#c7baa8";
  ctx.fillRect(0, 0, 512, 1024);

  // Monsoon grime & plaster aging streaks
  for (let i = 0; i < 65; i++) {
    const gx = Math.random() * 512;
    ctx.fillStyle = `rgba(72,58,42,${0.03 + Math.random() * 0.08})`;
    ctx.fillRect(gx, Math.random() * 400, 6 + Math.random() * 20, 120 + Math.random() * 300);
  }

  const rows = isMarket ? 7 : 12;
  const cols = 6;
  const cw = 512 / cols;
  const rh = 860 / rows;

  for (let r = 0; r < rows; r++) {
    // Painted Indian cornice ledge band
    ctx.fillStyle = isMarket ? "#a16207" : "#8d7f6d";
    ctx.fillRect(0, r * rh, 512, 8);
    for (let col = 0; col < cols; col++) {
      const lit = Math.random() > 0.58;
      // Dark window recess
      ctx.fillStyle = "#2b2520";
      ctx.fillRect(col * cw + 12, r * rh + 16, cw - 24, rh - 28);
      // Inner glass
      ctx.fillStyle = lit ? "#fde68a" : "#3a4552";
      ctx.fillRect(col * cw + 16, r * rh + 20, cw - 32, rh - 36);
      // Window iron grille bars
      ctx.strokeStyle = "#1f2937";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(col * cw + cw / 2, r * rh + 20);
      ctx.lineTo(col * cw + cw / 2, r * rh + rh - 16);
      ctx.stroke();

      // Occasional split-AC outdoor condenser box
      if (Math.random() > 0.72) {
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(col * cw + 18, r * rh + rh - 18, 26, 14);
        ctx.fillStyle = "#334155";
        ctx.beginPath();
        ctx.arc(col * cw + 26, r * rh + rh - 11, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Ground-floor rolling shutter shops & colorful Indian commercial signboards
  const shopColors = ["#dc2626", "#1d4ed8", "#15803d", "#b45309", "#7e22ce"];
  const shopNames = isMarket
    ? ["MEDICAL", "CHAI", "MOBILES", "BAKERY", "TAILOR", "CYBER"]
    : ["DAIRY", "PHARMACY", "GROCERY", "SALON", "CAFE", "ATM"];

  for (let s = 0; s < 6; s++) {
    const sx = s * cw;
    // Shop fascia signboard
    ctx.fillStyle = shopColors[s % shopColors.length];
    ctx.fillRect(sx + 4, 864, cw - 8, 34);
    ctx.fillStyle = "#fef9c3";
    ctx.font = "bold 14px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(shopNames[s % shopNames.length], sx + cw / 2, 886);

    // Corrugated steel rolling shutter or open lit shopfront
    if (s % 2 === 0) {
      ctx.fillStyle = "#64748b";
      ctx.fillRect(sx + 8, 902, cw - 16, 118);
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 2;
      for (let sy = 910; sy < 1018; sy += 9) {
        ctx.beginPath();
        ctx.moveTo(sx + 8, sy);
        ctx.lineTo(sx + cw - 8, sy);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = "#1e1b18";
      ctx.fillRect(sx + 8, 902, cw - 16, 118);
      ctx.fillStyle = "#fde68a";
      ctx.fillRect(sx + 14, 912, cw - 28, 12);
    }
  }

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
    buildingGlass: makeBuildingFacade("glass"),
    buildingConcrete: makeBuildingFacade("concrete"),
    buildingMarket: makeBuildingFacade("market"),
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

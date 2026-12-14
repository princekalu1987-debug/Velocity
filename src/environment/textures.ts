import * as THREE from 'three';

function createSeededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  options: {
    srgb?: boolean;
    repeatX?: number;
    repeatY?: number;
    anisotropy?: number;
  } = {},
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(options.repeatX ?? 1, options.repeatY ?? 1);
  tex.anisotropy = options.anisotropy ?? 16;
  tex.colorSpace = options.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface RoadTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export function createAsphaltRoadTextures(maxAnisotropy = 16): RoadTextureSet {
  const w = 1024;
  const h = 1024;
  const [albedoCanvas, aCtx] = makeCanvas(w, h);
  const [roughCanvas, rCtx] = makeCanvas(w, h);
  const [bumpCanvas, bCtx] = makeCanvas(w, h);
  const rand = createSeededRandom(4021);

  // Base asphalt dark slate charcoal
  aCtx.fillStyle = '#242830';
  aCtx.fillRect(0, 0, w, h);

  // Base roughness: matte aggregate ~0.82 (210/255)
  rCtx.fillStyle = 'rgb(212, 212, 212)';
  rCtx.fillRect(0, 0, w, h);

  bCtx.fillStyle = 'rgb(128, 128, 128)';
  bCtx.fillRect(0, 0, w, h);

  // Aggregate mineral speckles
  for (let i = 0; i < 42000; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const sz = 1 + rand() * 2.1;
    const v = Math.floor(26 + rand() * 34);
    aCtx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    aCtx.fillRect(x, y, sz, sz);

    const bv = Math.floor(96 + rand() * 68);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, sz, sz);
  }

  // Subtle longitudinal tire-wear tracks in the 3 lanes
  // Asphalt width = 13.5m; lanes centered at -4, 0, +4 => normalized U:
  // u = (x + 6.75) / 13.5 => left ~0.2037, center ~0.5, right ~0.7963
  const laneUs = [0.2037, 0.5, 0.7963];
  for (const laneU of laneUs) {
    const wheelOffsets = [-0.055, 0.055];
    for (const wo of wheelOffsets) {
      const cx = (laneU + wo) * w;
      const gradA = aCtx.createLinearGradient(cx - 28, 0, cx + 28, 0);
      gradA.addColorStop(0, 'rgba(18, 21, 26, 0)');
      gradA.addColorStop(0.5, 'rgba(18, 21, 26, 0.34)');
      gradA.addColorStop(1, 'rgba(18, 21, 26, 0)');
      aCtx.fillStyle = gradA;
      aCtx.fillRect(cx - 28, 0, 56, h);

      // Polished slightly glossier tire path (lower roughness -> darker in roughnessMap)
      const gradR = rCtx.createLinearGradient(cx - 26, 0, cx + 26, 0);
      gradR.addColorStop(0, 'rgba(130, 130, 130, 0)');
      gradR.addColorStop(0.5, 'rgba(130, 130, 130, 0.45)');
      gradR.addColorStop(1, 'rgba(130, 130, 130, 0)');
      rCtx.fillStyle = gradR;
      rCtx.fillRect(cx - 26, 0, 52, h);
    }
  }

  // Subtle tar expansion seams & micro-cracks
  aCtx.strokeStyle = 'rgba(12, 14, 18, 0.55)';
  aCtx.lineWidth = 1.6;
  for (let s = 0; s < 14; s++) {
    const startY = rand() * h;
    aCtx.beginPath();
    let px = rand() * w;
    let py = startY;
    aCtx.moveTo(px, py);
    for (let seg = 0; seg < 6; seg++) {
      px += (rand() - 0.5) * 90;
      py += (rand() - 0.5) * 45;
      aCtx.lineTo(px, py);
    }
    aCtx.stroke();
  }

  // Crisp outer solid white edge lines at x = ±6.0m => U = 0.0556 and U = 0.9444
  const leftEdgeX = Math.round(0.0556 * w);
  const rightEdgeX = Math.round(0.9444 * w);
  const edgeWidth = 12;

  aCtx.fillStyle = '#e8ecf2';
  aCtx.fillRect(leftEdgeX - edgeWidth / 2, 0, edgeWidth, h);
  aCtx.fillRect(rightEdgeX - edgeWidth / 2, 0, edgeWidth, h);

  // Subtle painted surface smoothness for markings
  rCtx.fillStyle = 'rgb(140, 140, 140)';
  rCtx.fillRect(leftEdgeX - edgeWidth / 2, 0, edgeWidth, h);
  rCtx.fillRect(rightEdgeX - edgeWidth / 2, 0, edgeWidth, h);

  // Dashed lane divider lines at x = -2.0m and x = +2.0m => U = 0.35185 and U = 0.64815
  const dividerUs = [0.35185, 0.64815];
  const dashCount = 4; // per tile
  const tileStep = h / dashCount;
  const dashLen = tileStep * 0.44;
  const dashW = 13;

  for (const divU of dividerUs) {
    const cx = Math.round(divU * w);
    for (let d = 0; d < dashCount; d++) {
      const dy = d * tileStep + tileStep * 0.14;
      aCtx.fillStyle = '#eef2f6';
      aCtx.fillRect(cx - dashW / 2, dy, dashW, dashLen);

      rCtx.fillStyle = 'rgb(135, 135, 135)';
      rCtx.fillRect(cx - dashW / 2, dy, dashW, dashLen);

      bCtx.fillStyle = 'rgb(148, 148, 148)';
      bCtx.fillRect(cx - dashW / 2, dy, dashW, dashLen);
    }
  }

  // Slight gutter darkening along very outer edges
  const leftGutter = aCtx.createLinearGradient(0, 0, 48, 0);
  leftGutter.addColorStop(0, 'rgba(12, 14, 18, 0.55)');
  leftGutter.addColorStop(1, 'rgba(12, 14, 18, 0)');
  aCtx.fillStyle = leftGutter;
  aCtx.fillRect(0, 0, 48, h);

  const rightGutter = aCtx.createLinearGradient(w - 48, 0, w, 0);
  rightGutter.addColorStop(0, 'rgba(12, 14, 18, 0)');
  rightGutter.addColorStop(1, 'rgba(12, 14, 18, 0.55)');
  aCtx.fillStyle = rightGutter;
  aCtx.fillRect(w - 48, 0, 48, h);

  return {
    map: configureTexture(albedoCanvas, { srgb: true, repeatX: 1, repeatY: 14, anisotropy: maxAnisotropy }),
    roughnessMap: configureTexture(roughCanvas, { srgb: false, repeatX: 1, repeatY: 14, anisotropy: maxAnisotropy }),
    bumpMap: configureTexture(bumpCanvas, { srgb: false, repeatX: 1, repeatY: 14, anisotropy: maxAnisotropy }),
  };
}

export interface ConcreteTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export function createSidewalkPaverTextures(maxAnisotropy = 16): ConcreteTextureSet {
  const sz = 512;
  const [albedoCanvas, aCtx] = makeCanvas(sz, sz);
  const [roughCanvas, rCtx] = makeCanvas(sz, sz);
  const [bumpCanvas, bCtx] = makeCanvas(sz, sz);
  const rand = createSeededRandom(7123);

  aCtx.fillStyle = '#8b9199';
  aCtx.fillRect(0, 0, sz, sz);
  rCtx.fillStyle = 'rgb(215, 215, 215)';
  rCtx.fillRect(0, 0, sz, sz);
  bCtx.fillStyle = 'rgb(136, 136, 136)';
  bCtx.fillRect(0, 0, sz, sz);

  const cols = 4;
  const rows = 4;
  const cw = sz / cols;
  const ch = sz / rows;

  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const shade = Math.floor(134 + (rand() - 0.5) * 18);
      aCtx.fillStyle = `rgb(${shade}, ${shade + 3}, ${shade + 7})`;
      aCtx.fillRect(gx * cw + 2, gy * ch + 2, cw - 4, ch - 4);

      const rShade = Math.floor(195 + rand() * 35);
      rCtx.fillStyle = `rgb(${rShade}, ${rShade}, ${rShade})`;
      rCtx.fillRect(gx * cw + 2, gy * ch + 2, cw - 4, ch - 4);
    }
  }

  // Fine concrete grain
  for (let i = 0; i < 16000; i++) {
    const x = rand() * sz;
    const y = rand() * sz;
    const delta = rand() > 0.5 ? 16 : -16;
    const v = 135 + delta;
    aCtx.fillStyle = `rgba(${v},${v},${v},0.22)`;
    aCtx.fillRect(x, y, 1.5, 1.5);
  }

  // Crisp paver joint seams
  aCtx.strokeStyle = 'rgba(58, 63, 70, 0.72)';
  aCtx.lineWidth = 3;
  bCtx.strokeStyle = 'rgb(64, 64, 64)';
  bCtx.lineWidth = 4;
  for (let i = 0; i <= cols; i++) {
    const p = i * cw;
    aCtx.beginPath();
    aCtx.moveTo(p, 0);
    aCtx.lineTo(p, sz);
    aCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(p, 0);
    bCtx.lineTo(p, sz);
    bCtx.stroke();
  }
  for (let j = 0; j <= rows; j++) {
    const p = j * ch;
    aCtx.beginPath();
    aCtx.moveTo(0, p);
    aCtx.lineTo(sz, p);
    aCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, p);
    bCtx.lineTo(sz, p);
    bCtx.stroke();
  }

  return {
    map: configureTexture(albedoCanvas, { srgb: true, repeatX: 2, repeatY: 60, anisotropy: maxAnisotropy }),
    roughnessMap: configureTexture(roughCanvas, { srgb: false, repeatX: 2, repeatY: 60, anisotropy: maxAnisotropy }),
    bumpMap: configureTexture(bumpCanvas, { srgb: false, repeatX: 2, repeatY: 60, anisotropy: maxAnisotropy }),
  };
}

export interface FacadeTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
}

export type FacadeStyle = 'curtainGlass' | 'precastGrid' | 'limestoneBronze' | 'darkExoFrame';

export function createBuildingFacadeTextures(
  style: FacadeStyle,
  seed: number,
  maxAnisotropy = 12,
): FacadeTextureSet {
  const w = 512;
  const h = 1024;
  const [albedoCanvas, aCtx] = makeCanvas(w, h);
  const [roughCanvas, rCtx] = makeCanvas(w, h);
  const [emissiveCanvas, eCtx] = makeCanvas(w, h);
  const rand = createSeededRandom(seed);

  const palettes: Record<
    FacadeStyle,
    {
      frame: string;
      spandrel: string;
      glassBase: [number, number, number];
      glassHighlight: [number, number, number];
      frameRough: number;
      glassRough: number;
      litChance: number;
      warmTint: string;
      coolTint: string;
    }
  > = {
    curtainGlass: {
      frame: '#1d2530',
      spandrel: '#2b3949',
      glassBase: [38, 66, 92],
      glassHighlight: [86, 128, 162],
      frameRough: 110,
      glassRough: 24,
      litChance: 0.24,
      warmTint: '#ffd89b',
      coolTint: '#bde0fe',
    },
    precastGrid: {
      frame: '#7f868f',
      spandrel: '#646b74',
      glassBase: [30, 44, 58],
      glassHighlight: [66, 92, 114],
      frameRough: 215,
      glassRough: 30,
      litChance: 0.2,
      warmTint: '#ffe1a8',
      coolTint: '#d8ecff',
    },
    limestoneBronze: {
      frame: '#a3998b',
      spandrel: '#4b433c',
      glassBase: [34, 48, 56],
      glassHighlight: [72, 95, 108],
      frameRough: 190,
      glassRough: 28,
      litChance: 0.28,
      warmTint: '#ffcf86',
      coolTint: '#e2ecf5',
    },
    darkExoFrame: {
      frame: '#1a1e24',
      spandrel: '#242b35',
      glassBase: [28, 50, 72],
      glassHighlight: [74, 112, 142],
      frameRough: 82,
      glassRough: 20,
      litChance: 0.3,
      warmTint: '#ffd289',
      coolTint: '#a9d6ff',
    },
  };

  const p = palettes[style];

  // Base structural frame
  aCtx.fillStyle = p.frame;
  aCtx.fillRect(0, 0, w, h);

  rCtx.fillStyle = `rgb(${p.frameRough},${p.frameRough},${p.frameRough})`;
  rCtx.fillRect(0, 0, w, h);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  const cols = style === 'precastGrid' ? 8 : 10;
  const rows = 24;
  const cellW = w / cols;
  const cellH = h / rows;

  const padX = style === 'curtainGlass' ? 4 : style === 'darkExoFrame' ? 5 : 8;
  const padTop = style === 'curtainGlass' ? 7 : 10;
  const padBottom = style === 'curtainGlass' ? 4 : 7;

  for (let row = 0; row < rows; row++) {
    // Horizontal spandrel slab band
    aCtx.fillStyle = p.spandrel;
    aCtx.fillRect(0, row * cellH, w, padTop);

    // Occasional mechanical louver floor
    const isMechFloor = row === 8 || row === 17;

    for (let col = 0; col < cols; col++) {
      const wx = col * cellW + padX;
      const wy = row * cellH + padTop;
      const ww = cellW - padX * 2;
      const wh = cellH - padTop - padBottom;

      if (isMechFloor) {
        aCtx.fillStyle = '#2c323b';
        aCtx.fillRect(wx, wy, ww, wh);
        aCtx.fillStyle = '#191d22';
        for (let l = 2; l < wh; l += 4) {
          aCtx.fillRect(wx, wy + l, ww, 1.5);
        }
        continue;
      }

      // Sky reflection gradient on window glass
      const grad = aCtx.createLinearGradient(wx, wy, wx + ww, wy + wh);
      const jitter = (rand() - 0.5) * 18;
      const [r1, g1, b1] = p.glassBase;
      const [r2, g2, b2] = p.glassHighlight;
      grad.addColorStop(
        0,
        `rgb(${Math.max(10, r2 + jitter)}, ${Math.max(10, g2 + jitter)}, ${Math.max(10, b2 + jitter)})`,
      );
      grad.addColorStop(
        1,
        `rgb(${Math.max(8, r1 + jitter)}, ${Math.max(8, g1 + jitter)}, ${Math.max(8, b1 + jitter)})`,
      );
      aCtx.fillStyle = grad;
      aCtx.fillRect(wx, wy, ww, wh);

      // Glossy glass roughness
      rCtx.fillStyle = `rgb(${p.glassRough},${p.glassRough},${p.glassRough})`;
      rCtx.fillRect(wx, wy, ww, wh);

      // Subtle interior blinds on half the windows
      if (rand() < 0.45) {
        const blindH = wh * (0.25 + rand() * 0.45);
        aCtx.fillStyle = 'rgba(20, 26, 34, 0.35)';
        aCtx.fillRect(wx, wy, ww, blindH);
      }

      // Subtle warm/cool interior lighting
      if (rand() < p.litChance) {
        const tint = rand() < 0.65 ? p.warmTint : p.coolTint;
        const alpha = 0.25 + rand() * 0.45;
        eCtx.fillStyle = tint;
        eCtx.globalAlpha = alpha;
        eCtx.fillRect(wx + 1, wy + 1, ww - 2, wh - 2);
        eCtx.globalAlpha = 1;
      }
    }
  }

  return {
    map: configureTexture(albedoCanvas, { srgb: true, repeatX: 1, repeatY: 1, anisotropy: maxAnisotropy }),
    roughnessMap: configureTexture(roughCanvas, { srgb: false, repeatX: 1, repeatY: 1, anisotropy: maxAnisotropy }),
    emissiveMap: configureTexture(emissiveCanvas, { srgb: true, repeatX: 1, repeatY: 1, anisotropy: maxAnisotropy }),
  };
}

export function createBallastTexture(maxAnisotropy = 12): THREE.CanvasTexture {
  const sz = 256;
  const [canvas, ctx] = makeCanvas(sz, sz);
  const rand = createSeededRandom(919);

  ctx.fillStyle = '#4e5258';
  ctx.fillRect(0, 0, sz, sz);

  for (let i = 0; i < 9000; i++) {
    const x = rand() * sz;
    const y = rand() * sz;
    const v = Math.floor(54 + rand() * 58);
    ctx.fillStyle = `rgb(${v}, ${v + 1}, ${v + 3})`;
    ctx.fillRect(x, y, 2 + rand() * 3, 2 + rand() * 2);
  }

  return configureTexture(canvas, { srgb: true, repeatX: 2, repeatY: 48, anisotropy: maxAnisotropy });
}

export function createHighwaySignTexture(
  title: string,
  subtitle: string,
  maxAnisotropy = 16,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 256);

  // Highway green-blue metallic signboard
  ctx.fillStyle = '#0d4a3a';
  ctx.fillRect(0, 0, 1024, 256);

  // Outer reflective white border
  ctx.strokeStyle = '#eef4f1';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 996, 228);

  // Text
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 66px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 512, 114);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(subtitle, 512, 174);

  // Downward lane arrows
  ctx.fillStyle = '#f8fafc';
  for (const ax of [190, 512, 834]) {
    ctx.fillRect(ax - 6, 192, 12, 22);
    ctx.beginPath();
    ctx.moveTo(ax - 18, 212);
    ctx.lineTo(ax + 18, 212);
    ctx.lineTo(ax, 234);
    ctx.closePath();
    ctx.fill();
  }

  return configureTexture(canvas, { srgb: true, repeatX: 1, repeatY: 1, anisotropy: maxAnisotropy });
}

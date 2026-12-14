import * as THREE from 'three';
import { DEFAULT_APPEARANCE, type CharacterAppearance } from './types';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  return [canvas, ctx];
}

function toTexture(
  canvas: HTMLCanvasElement,
  srgb = true,
  anisotropy = 16,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export interface CharacterTextureBank {
  faceMap: THREE.CanvasTexture;
  skinMap: THREE.CanvasTexture;
  cropTopMap: THREE.CanvasTexture;
  cropTopEmissive: THREE.CanvasTexture;
  jacketMap: THREE.CanvasTexture;
  jacketEmissive: THREE.CanvasTexture;
  cargoMap: THREE.CanvasTexture;
  cargoEmissive: THREE.CanvasTexture;
  sneakerMap: THREE.CanvasTexture;
  sneakerEmissive: THREE.CanvasTexture;
  braidMap: THREE.CanvasTexture;
  braidBump: THREE.CanvasTexture;
  gloveMap: THREE.CanvasTexture;
  gloveEmissive: THREE.CanvasTexture;
  dispose: () => void;
}


export function createCharacterTextures(
  maxAnisotropy = 16,
  appearance: CharacterAppearance = DEFAULT_APPEARANCE,
): CharacterTextureBank {
  // 1. Face Albedo (mapped around cylinder/sphere head UV: U=0.5 is front face +Z!)
  const [faceCanvas, fCtx] = makeCanvas(1024, 512);
  const skinGrad = fCtx.createLinearGradient(0, 0, 0, 512);
  skinGrad.addColorStop(0, appearance.skinBase);
  skinGrad.addColorStop(0.55, appearance.skinBase);
  skinGrad.addColorStop(1, appearance.skinShadow);
  fCtx.fillStyle = skinGrad;
  fCtx.fillRect(0, 0, 1024, 512);

  // Warm cheek blush & subtle nose bridge highlight centered at U=0.5 (x=512)
  const addBlush = (cx: number, cy: number, r: number, color: string) => {
    const g = fCtx.createRadialGradient(cx, cy, 4, cx, cy, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(168, 100, 63, 0)');
    fCtx.fillStyle = g;
    fCtx.beginPath();
    fCtx.arc(cx, cy, r, 0, Math.PI * 2);
    fCtx.fill();
  };
  addBlush(442, 306, 46, 'rgba(202, 92, 68, 0.34)');
  addBlush(582, 306, 46, 'rgba(202, 92, 68, 0.34)');
  addBlush(512, 260, 34, 'rgba(224, 152, 108, 0.22)');

  // Subtle sunlit freckles across cheeks & nose bridge
  fCtx.fillStyle = 'rgba(72, 34, 18, 0.42)';
  const frecklePts = [
    [452, 294], [466, 288], [478, 298], [460, 304], [488, 290],
    [572, 294], [558, 288], [546, 298], [564, 304], [536, 290],
    [504, 282], [516, 284], [510, 276],
  ];
  for (const [fx, fy] of frecklePts) {
    fCtx.beginPath();
    fCtx.arc(fx, fy, 2.2, 0, Math.PI * 2);
    fCtx.fill();
  }

  // Signature twin white athletic cheek stripes under each eye
  if (appearance.hasCheekStripes) {
    fCtx.fillStyle = '#f8fafc';
    for (const side of [-1, 1]) {
      const baseX = 512 + side * 66;
      fCtx.save();
      fCtx.translate(baseX, 304);
      fCtx.rotate(side * -0.14);
      fCtx.fillRect(-19, -5, 38, 4.5);
      fCtx.fillRect(-15, 4, 30, 4.2);
      fCtx.restore();
    }
  }

  // Sculpted dark expressive arched eyebrows
  fCtx.strokeStyle = '#1b110c';
  fCtx.lineCap = 'round';
  fCtx.lineWidth = 9;
  for (const side of [-1, 1]) {
    fCtx.beginPath();
    fCtx.moveTo(512 + side * 24, 212);
    fCtx.quadraticCurveTo(512 + side * 58, 194, 512 + side * 92, 214);
    fCtx.stroke();
  }

  // Soft winged upper eyelash shadow & warm eye socket shading
  fCtx.fillStyle = 'rgba(22, 12, 9, 0.42)';
  for (const side of [-1, 1]) {
    fCtx.beginPath();
    fCtx.ellipse(512 + side * 56, 250, 30, 18, 0, 0, Math.PI * 2);
    fCtx.fill();
  }

  // Soft lips contour (upper + lower warm rose-brown lips)
  fCtx.fillStyle = '#6f3227';
  fCtx.beginPath();
  fCtx.moveTo(476, 366);
  fCtx.quadraticCurveTo(496, 355, 512, 362);
  fCtx.quadraticCurveTo(528, 355, 548, 366);
  fCtx.quadraticCurveTo(512, 374, 476, 366);
  fCtx.fill();

  fCtx.fillStyle = '#8b4336';
  fCtx.beginPath();
  fCtx.moveTo(478, 367);
  fCtx.quadraticCurveTo(512, 388, 546, 367);
  fCtx.quadraticCurveTo(512, 376, 478, 367);
  fCtx.fill();

  // Sculpted hairline baby-hair curls along forehead
  fCtx.fillStyle = appearance.hairColor;
  fCtx.fillRect(0, 0, 1024, 128);
  for (let hx = 340; hx <= 684; hx += 28) {
    fCtx.beginPath();
    fCtx.arc(hx, 128, 18, 0, Math.PI);
    fCtx.fill();
  }

  // 2. Smooth Body Skin Map
  const [skinCanvas, sCtx] = makeCanvas(256, 256);
  const bodySkinGrad = sCtx.createLinearGradient(0, 0, 0, 256);
  bodySkinGrad.addColorStop(0, appearance.skinBase);
  bodySkinGrad.addColorStop(1, appearance.skinShadow);
  sCtx.fillStyle = bodySkinGrad;
  sCtx.fillRect(0, 0, 256, 256);

  // 3. Crop Top Albedo + Emissive Glowing 'V'
  const [cropCanvas, cCtx] = makeCanvas(512, 512);
  const [cropEmCanvas, ceCtx] = makeCanvas(512, 512);
  cCtx.fillStyle = '#14161f';
  cCtx.fillRect(0, 0, 512, 512);
  ceCtx.fillStyle = '#000000';
  ceCtx.fillRect(0, 0, 512, 512);

  // Subtle ribbed athletic hem & seams
  cCtx.fillStyle = '#252938';
  cCtx.fillRect(0, 468, 512, 44);
  cCtx.strokeStyle = appearance.accentGlow;
  cCtx.lineWidth = 4;
  cCtx.beginPath();
  cCtx.moveTo(0, 470);
  cCtx.lineTo(512, 470);
  cCtx.stroke();

  const drawVLogo = (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, strokeW: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = strokeW;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - size, cy - size * 0.72);
    ctx.lineTo(cx, cy + size * 0.78);
    ctx.lineTo(cx + size, cy - size * 0.72);
    ctx.stroke();
  };

  drawVLogo(cCtx, 256, 255, 58, 16, appearance.shoeAccent);
  drawVLogo(cCtx, 256, 255, 58, 8, '#ffffff');
  drawVLogo(ceCtx, 256, 255, 58, 16, appearance.accentGlow);
  drawVLogo(ceCtx, 256, 255, 58, 7, '#ffffff');

  // 4. Varsity Jacket Fabric + Emissive Back V Emblem
  const [jacketCanvas, jCtx] = makeCanvas(512, 512);
  const [jacketEmCanvas, jeCtx] = makeCanvas(512, 512);
  jCtx.fillStyle = appearance.jacketPrimary;
  jCtx.fillRect(0, 0, 512, 512);
  jeCtx.fillStyle = '#000000';
  jeCtx.fillRect(0, 0, 512, 512);

  jCtx.fillStyle = appearance.jacketSecondary;
  jCtx.fillRect(0, 0, 512, 132);
  jCtx.fillStyle = appearance.accentGlow;
  jCtx.fillRect(0, 126, 512, 18);

  jCtx.fillStyle = appearance.jacketSecondary;
  jCtx.fillRect(0, 448, 512, 64);
  jCtx.fillStyle = appearance.jacketPrimary;
  jCtx.fillRect(0, 472, 512, 14);

  drawVLogo(jCtx, 256, 286, 62, 15, appearance.jacketSecondary);
  drawVLogo(jeCtx, 256, 286, 62, 10, appearance.accentGlow);

  // 5. Tactical Cargo Joggers Albedo + Glowing Piping
  const [cargoCanvas, pCtx] = makeCanvas(512, 512);
  const [cargoEmCanvas, peCtx] = makeCanvas(512, 512);
  pCtx.fillStyle = appearance.pantsBase;
  pCtx.fillRect(0, 0, 512, 512);
  peCtx.fillStyle = '#000000';
  peCtx.fillRect(0, 0, 512, 512);

  pCtx.strokeStyle = 'rgba(255,255,255,0.03)';
  pCtx.lineWidth = 1;
  for (let i = -512; i < 1024; i += 8) {
    pCtx.beginPath();
    pCtx.moveTo(i, 0);
    pCtx.lineTo(i + 512, 512);
    pCtx.stroke();
  }

  for (const sx of [128, 384]) {
    pCtx.fillStyle = '#282b38';
    pCtx.fillRect(sx - 44, 150, 88, 128);
    pCtx.strokeStyle = appearance.accentGlow;
    pCtx.lineWidth = 6;
    pCtx.strokeRect(sx - 44, 150, 88, 128);

    pCtx.fillStyle = appearance.shoeAccent;
    pCtx.fillRect(sx - 5, 40, 10, 430);
    peCtx.fillStyle = appearance.accentGlow;
    peCtx.fillRect(sx - 5, 40, 10, 430);
  }

  pCtx.fillStyle = '#12131a';
  pCtx.fillRect(0, 456, 512, 56);

  // 6. High-Top Sneakers Texture
  const [shoeCanvas, shCtx] = makeCanvas(512, 512);
  const [shoeEmCanvas, sheCtx] = makeCanvas(512, 512);
  shCtx.fillStyle = '#171923';
  shCtx.fillRect(0, 0, 512, 512);
  sheCtx.fillStyle = '#000000';
  sheCtx.fillRect(0, 0, 512, 512);

  shCtx.fillStyle = appearance.jacketSecondary;
  shCtx.fillRect(36, 300, 440, 46);
  shCtx.fillStyle = appearance.jacketPrimary;
  shCtx.fillRect(0, 210, 512, 52);

  shCtx.fillStyle = '#e2e8f0';
  for (let ly = 130; ly < 290; ly += 32) {
    shCtx.fillRect(204, ly, 104, 12);
  }
  drawVLogo(shCtx, 256, 86, 28, 8, appearance.shoeAccent);
  drawVLogo(sheCtx, 256, 86, 28, 7, appearance.accentGlow);

  shCtx.fillStyle = appearance.shoeAccent;
  shCtx.fillRect(0, 408, 512, 104);
  sheCtx.fillStyle = appearance.accentGlow;
  sheCtx.fillRect(0, 412, 512, 96);

  // 7. Box Braids Hair Texture & Bump
  const [braidCanvas, bCtx] = makeCanvas(256, 256);
  const [braidBumpCanvas, bbCtx] = makeCanvas(256, 256);
  bCtx.fillStyle = appearance.hairColor;
  bCtx.fillRect(0, 0, 256, 256);
  bbCtx.fillStyle = '#606060';
  bbCtx.fillRect(0, 0, 256, 256);

  for (let col = 0; col < 8; col++) {
    const x = col * 32;
    const isHighlight = col === 2 || col === 5;
    for (let row = 0; row < 16; row++) {
      const y = row * 16;
      bCtx.fillStyle = isHighlight
        ? row % 2 === 0
          ? appearance.hairHighlight
          : '#2e1a28'
        : row % 2 === 0
          ? '#2b1b17'
          : appearance.hairColor;
      bCtx.beginPath();
      bCtx.ellipse(x + 16, y + 8, 12, 7, row % 2 === 0 ? 0.35 : -0.35, 0, Math.PI * 2);
      bCtx.fill();

      bbCtx.fillStyle = row % 2 === 0 ? '#dadada' : '#969696';
      bbCtx.beginPath();
      bbCtx.ellipse(x + 16, y + 8, 12, 7, row % 2 === 0 ? 0.35 : -0.35, 0, Math.PI * 2);
      bbCtx.fill();
    }
  }

  // 8. Fingerless Tactical Glove Texture
  const [gloveCanvas, gCtx] = makeCanvas(256, 256);
  const [gloveEmCanvas, geCtx] = makeCanvas(256, 256);
  gCtx.fillStyle = '#15171e';
  gCtx.fillRect(0, 0, 256, 256);
  geCtx.fillStyle = '#000000';
  geCtx.fillRect(0, 0, 256, 256);
  gCtx.fillStyle = '#2d313d';
  gCtx.fillRect(16, 170, 224, 48);
  drawVLogo(gCtx, 128, 112, 36, 9, appearance.shoeAccent);
  drawVLogo(geCtx, 128, 112, 36, 8, appearance.accentGlow);

  const faceMap = toTexture(faceCanvas, true, maxAnisotropy);
  const skinMap = toTexture(skinCanvas, true, maxAnisotropy);
  const cropTopMap = toTexture(cropCanvas, true, maxAnisotropy);
  const cropTopEmissive = toTexture(cropEmCanvas, true, maxAnisotropy);
  const jacketMap = toTexture(jacketCanvas, true, maxAnisotropy);
  const jacketEmissive = toTexture(jacketEmCanvas, true, maxAnisotropy);
  const cargoMap = toTexture(cargoCanvas, true, maxAnisotropy);
  const cargoEmissive = toTexture(cargoEmCanvas, true, maxAnisotropy);
  const sneakerMap = toTexture(shoeCanvas, true, maxAnisotropy);
  const sneakerEmissive = toTexture(shoeEmCanvas, true, maxAnisotropy);
  const braidMap = toTexture(braidCanvas, true, maxAnisotropy, 2, 3);
  const braidBump = toTexture(braidBumpCanvas, false, maxAnisotropy, 2, 3);
  const gloveMap = toTexture(gloveCanvas, true, maxAnisotropy);
  const gloveEmissive = toTexture(gloveEmCanvas, true, maxAnisotropy);

  const allTextures = [
    faceMap,
    skinMap,
    cropTopMap,
    cropTopEmissive,
    jacketMap,
    jacketEmissive,
    cargoMap,
    cargoEmissive,
    sneakerMap,
    sneakerEmissive,
    braidMap,
    braidBump,
    gloveMap,
    gloveEmissive,
  ];

  return {
    faceMap,
    skinMap,
    cropTopMap,
    cropTopEmissive,
    jacketMap,
    jacketEmissive,
    cargoMap,
    cargoEmissive,
    sneakerMap,
    sneakerEmissive,
    braidMap,
    braidBump,
    gloveMap,
    gloveEmissive,
    dispose: () => {
      allTextures.forEach((t) => t.dispose());
    },
  };
}

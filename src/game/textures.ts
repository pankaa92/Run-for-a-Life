import * as THREE from 'three';

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface ProceduralTextures {
  stoneRoad: THREE.CanvasTexture;
  templeWall: THREE.CanvasTexture;
  mossStone: THREE.CanvasTexture;
  woodPlank: THREE.CanvasTexture;
  waterfall: THREE.CanvasTexture;
  jungleGround: THREE.CanvasTexture;
  goldCoin: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  bark: THREE.CanvasTexture;
  // PBR & Atmospheric textures
  proceduralNoise: THREE.CanvasTexture;
  stoneNormal: THREE.CanvasTexture;
  wallNormal: THREE.CanvasTexture;
  stoneRoughness: THREE.CanvasTexture;
  stoneAO: THREE.CanvasTexture;
  nightSkyEnv: THREE.CanvasTexture;
  steamSprite: THREE.CanvasTexture;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(maxAniso, 4);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  } else {
    tex.colorSpace = THREE.NoColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function buildNormalFromHeight(
  height: Float32Array,
  size: number,
  strength: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  const sample = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return height[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const u = sample(x, y - 1);
      const b = sample(x, y + 1);
      let nx = (l - r) * strength;
      let ny = (u - b) * strength;
      let nz = 1.0;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;
      const idx = (y * size + x) * 4;
      d[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

export function createProceduralTextures(maxAniso: number): ProceduralTextures {
  const rand = seededRand(4219);

  // 1. Stone Road Texture (256x256 for fast startup & crisp GPU mipmapping)
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 256;
  roadCanvas.height = 256;
  const rctx = roadCanvas.getContext('2d')!;
  rctx.fillStyle = '#3b3d38';
  rctx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const cols = 3;
  const cellW = 256 / cols;
  const cellH = 256 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shade = 62 + Math.floor(rand() * 20);
      const warm = Math.floor(rand() * 10);
      rctx.fillStyle = `rgb(${shade + warm}, ${shade + 4}, ${shade - 4})`;
      rctx.fillRect(c * cellW + 2, r * cellH + 2, cellW - 4, cellH - 4);

      for (let i = 0; i < 16; i++) {
        const sx = c * cellW + 3 + rand() * (cellW - 6);
        const sy = r * cellH + 3 + rand() * (cellH - 6);
        const sz = 1 + rand() * 3;
        rctx.fillStyle = rand() > 0.5 ? 'rgba(255,245,220,0.06)' : 'rgba(12,16,14,0.16)';
        rctx.fillRect(sx, sy, sz, sz);
      }
    }
  }

  for (let i = 0; i < 70; i++) {
    const mx = rand() * 256;
    const my = rand() * 256;
    const edgeBias = mx < 22 || mx > 234 || Math.abs(mx % cellW) < 5;
    if (edgeBias || rand() > 0.72) {
      rctx.fillStyle = `rgba(${40 + Math.floor(rand() * 35)}, ${85 + Math.floor(rand() * 45)}, ${38 + Math.floor(rand() * 20)}, ${0.22 + rand() * 0.25})`;
      rctx.beginPath();
      rctx.arc(mx, my, 2 + rand() * 5, 0, Math.PI * 2);
      rctx.fill();
    }
  }

  rctx.fillStyle = 'rgba(214, 168, 72, 0.28)';
  rctx.fillRect(cellW - 1.5, 0, 3, 256);
  rctx.fillRect(cellW * 2 - 1.5, 0, 3, 256);

  const stoneRoad = configureTexture(roadCanvas, maxAniso, 1, 3, true);

  // 2. Carved Temple Wall Texture (256x256)
  const wallCanvas = document.createElement('canvas');
  wallCanvas.width = 256;
  wallCanvas.height = 256;
  const wctx = wallCanvas.getContext('2d')!;
  wctx.fillStyle = '#36332d';
  wctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 8; y++) {
    const offset = (y % 2) * 32;
    for (let x = -1; x < 5; x++) {
      const bx = x * 64 + offset;
      const by = y * 32;
      const v = 54 + Math.floor(rand() * 22);
      wctx.fillStyle = `rgb(${v + 8}, ${v + 3}, ${v - 5})`;
      wctx.fillRect(bx + 2, by + 2, 60, 28);

      if (rand() > 0.5) {
        wctx.strokeStyle = 'rgba(20,18,14,0.35)';
        wctx.lineWidth = 1.5;
        wctx.strokeRect(bx + 7, by + 6, 50, 20);
      }
    }
  }
  for (let i = 0; i < 36; i++) {
    wctx.fillStyle = 'rgba(26, 48, 28, 0.2)';
    wctx.fillRect(rand() * 256, rand() * 256, 2 + rand() * 7, 12 + rand() * 40);
  }
  const templeWall = configureTexture(wallCanvas, maxAniso, 2, 2, true);

  // 3. Mossy Ruin Stone (128x128)
  const mossCanvas = document.createElement('canvas');
  mossCanvas.width = 128;
  mossCanvas.height = 128;
  const mctx = mossCanvas.getContext('2d')!;
  mctx.fillStyle = '#474640';
  mctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 160; i++) {
    const x = rand() * 128;
    const y = rand() * 128;
    const isMoss = rand() > 0.58;
    mctx.fillStyle = isMoss
      ? `rgba(48, 92, 44, ${0.25 + rand() * 0.35})`
      : `rgba(28, 28, 26, ${0.15 + rand() * 0.25})`;
    mctx.beginPath();
    mctx.arc(x, y, 1.5 + rand() * 4.5, 0, Math.PI * 2);
    mctx.fill();
  }
  const mossStone = configureTexture(mossCanvas, maxAniso, 1, 1, true);

  // 4. Wood Plank Texture (128x128)
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 128;
  woodCanvas.height = 128;
  const wdctx = woodCanvas.getContext('2d')!;
  wdctx.fillStyle = '#5c3c22';
  wdctx.fillRect(0, 0, 128, 128);
  for (let p = 0; p < 4; p++) {
    const py = p * 32;
    const tone = 75 + Math.floor(rand() * 24);
    wdctx.fillStyle = `rgb(${tone + 18}, ${tone - 12}, ${tone - 36})`;
    wdctx.fillRect(0, py + 1, 128, 30);
    wdctx.strokeStyle = 'rgba(30, 16, 8, 0.32)';
    wdctx.lineWidth = 1;
    for (let g = 0; g < 6; g++) {
      wdctx.beginPath();
      const gy = py + 4 + g * 4;
      wdctx.moveTo(0, gy);
      wdctx.lineTo(128, gy + (rand() - 0.5) * 3);
      wdctx.stroke();
    }
  }
  const woodPlank = configureTexture(woodCanvas, maxAniso, 1, 2, true);

  // 5. Waterfall Texture (128x128)
  const wfCanvas = document.createElement('canvas');
  wfCanvas.width = 128;
  wfCanvas.height = 128;
  const wfctx = wfCanvas.getContext('2d')!;
  const grad = wfctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, '#0ea5e9');
  grad.addColorStop(0.5, '#38bdf8');
  grad.addColorStop(1, '#0284c7');
  wfctx.fillStyle = grad;
  wfctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 80; i++) {
    wfctx.fillStyle = `rgba(224, 247, 255, ${0.18 + rand() * 0.45})`;
    wfctx.fillRect(rand() * 128, rand() * 128, 1 + rand() * 3, 10 + rand() * 28);
  }
  const waterfall = configureTexture(wfCanvas, maxAniso, 1, 2, true);

  // 6. Jungle Ground Floor Texture (128x128)
  const jgCanvas = document.createElement('canvas');
  jgCanvas.width = 128;
  jgCanvas.height = 128;
  const jctx = jgCanvas.getContext('2d')!;
  jctx.fillStyle = '#182b1c';
  jctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 140; i++) {
    jctx.fillStyle = rand() > 0.5 ? 'rgba(34, 68, 38, 0.35)' : 'rgba(14, 22, 16, 0.35)';
    jctx.beginPath();
    jctx.arc(rand() * 128, rand() * 128, 2 + rand() * 5, 0, Math.PI * 2);
    jctx.fill();
  }
  const jungleGround = configureTexture(jgCanvas, maxAniso, 6, 6, true);

  // 7. Gold Coin Face Texture (64x64)
  const coinCanvas = document.createElement('canvas');
  coinCanvas.width = 64;
  coinCanvas.height = 64;
  const cctx = coinCanvas.getContext('2d')!;
  cctx.fillStyle = '#f59e0b';
  cctx.fillRect(0, 0, 64, 64);
  cctx.strokeStyle = '#fef3c7';
  cctx.lineWidth = 3;
  cctx.beginPath();
  cctx.arc(32, 32, 24, 0, Math.PI * 2);
  cctx.stroke();
  cctx.fillStyle = '#b45309';
  cctx.fillRect(27, 20, 10, 24);
  cctx.fillRect(20, 27, 24, 10);
  const goldCoin = configureTexture(coinCanvas, maxAniso, 1, 1, true);

  // 8. Radial Contact Shadow Texture (64x64)
  const csCanvas = document.createElement('canvas');
  csCanvas.width = 64;
  csCanvas.height = 64;
  const csCtx = csCanvas.getContext('2d')!;
  const csGrad = csCtx.createRadialGradient(32, 32, 3, 32, 32, 30);
  csGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  csGrad.addColorStop(0.6, 'rgba(0, 0, 0, 0.25)');
  csGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  csCtx.fillStyle = csGrad;
  csCtx.fillRect(0, 0, 64, 64);
  const contactShadow = new THREE.CanvasTexture(csCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;

  // 9. Soft Glow Sprite Texture (64x64)
  const glCanvas = document.createElement('canvas');
  glCanvas.width = 64;
  glCanvas.height = 64;
  const glCtx = glCanvas.getContext('2d')!;
  const glGrad = glCtx.createRadialGradient(32, 32, 1, 32, 32, 31);
  glGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  glGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.45)');
  glGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  glCtx.fillStyle = glGrad;
  glCtx.fillRect(0, 0, 64, 64);
  const glowSprite = new THREE.CanvasTexture(glCanvas);
  glowSprite.colorSpace = THREE.SRGBColorSpace;
  glowSprite.needsUpdate = true;

  // 10. Tree Bark Texture (128x128)
  const bkCanvas = document.createElement('canvas');
  bkCanvas.width = 128;
  bkCanvas.height = 128;
  const bctx = bkCanvas.getContext('2d')!;
  bctx.fillStyle = '#3b2b1e';
  bctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 45; i++) {
    bctx.fillStyle = rand() > 0.5 ? 'rgba(22, 15, 10, 0.4)' : 'rgba(72, 54, 38, 0.35)';
    bctx.fillRect(rand() * 128, 0, 1.5 + rand() * 4, 128);
  }
  const bark = configureTexture(bkCanvas, maxAniso, 1, 2, true);

  // 11. Procedural fBm Value Noise (128x128, linear)
  const nSize = 128;
  const noiseField = new Float32Array(nSize * nSize);
  const lattice = new Float32Array(16 * 16);
  for (let i = 0; i < lattice.length; i++) lattice[i] = rand();

  const sampleLattice = (gx: number, gy: number, period: number) => {
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const fx = gx - x0;
    const fy = gy - y0;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const wrap = (v: number) => ((v % period) + period) % period;
    const i00 = lattice[(wrap(y0) % 16) * 16 + (wrap(x0) % 16)];
    const i10 = lattice[(wrap(y0) % 16) * 16 + (wrap(x0 + 1) % 16)];
    const i01 = lattice[(wrap(y0 + 1) % 16) * 16 + (wrap(x0) % 16)];
    const i11 = lattice[(wrap(y0 + 1) % 16) * 16 + (wrap(x0 + 1) % 16)];
    const a = i00 + (i10 - i00) * sx;
    const b = i01 + (i11 - i01) * sx;
    return a + (b - a) * sy;
  };

  const noiseCanvas = document.createElement('canvas');
  noiseCanvas.width = nSize;
  noiseCanvas.height = nSize;
  const nctx = noiseCanvas.getContext('2d')!;
  const nImg = nctx.createImageData(nSize, nSize);
  for (let y = 0; y < nSize; y++) {
    for (let x = 0; x < nSize; x++) {
      const u = x / nSize;
      const v = y / nSize;
      const fbm =
        sampleLattice(u * 4, v * 4, 4) * 0.52 +
        sampleLattice(u * 8, v * 8, 8) * 0.3 +
        sampleLattice(u * 16, v * 16, 16) * 0.18;
      noiseField[y * nSize + x] = fbm;
      const g = Math.max(0, Math.min(255, Math.round(fbm * 255)));
      const idx = (y * nSize + x) * 4;
      nImg.data[idx] = g;
      nImg.data[idx + 1] = g;
      nImg.data[idx + 2] = g;
      nImg.data[idx + 3] = 255;
    }
  }
  nctx.putImageData(nImg, 0, 0);
  const proceduralNoise = configureTexture(noiseCanvas, maxAniso, 1, 3, false);

  // 12. Stone Road Height -> Normal, Roughness & AO maps (128x128, linear)
  const stoneHeight = new Float32Array(nSize * nSize);
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = nSize;
  roughCanvas.height = nSize;
  const rgCtx = roughCanvas.getContext('2d')!;
  const rgImg = rgCtx.createImageData(nSize, nSize);

  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = nSize;
  aoCanvas.height = nSize;
  const aoCtx = aoCanvas.getContext('2d')!;
  const aoImg = aoCtx.createImageData(nSize, nSize);

  const cellWC = nSize / 3;
  const cellHC = nSize / 8;
  for (let y = 0; y < nSize; y++) {
    for (let x = 0; x < nSize; x++) {
      const lx = x % cellWC;
      const ly = y % cellHC;
      const edgeX = Math.min(lx, cellWC - lx);
      const edgeY = Math.min(ly, cellHC - ly);
      const seam = Math.min(1, Math.min(edgeX, edgeY) / 2.6);
      const noise = noiseField[y * nSize + x];
      const h = seam * (0.68 + noise * 0.32);
      stoneHeight[y * nSize + x] = h;

      // Wet puddle patches have much lower roughness than dry stone edges
      const puddleMask = noise > 0.56 ? (noise - 0.56) * 2.2 : 0;
      const roughVal = Math.max(0.14, Math.min(0.95, 0.84 - puddleMask * 0.6 + (1 - seam) * 0.14));
      const aoVal = Math.max(0.28, Math.min(1.0, 0.42 + seam * 0.5 + noise * 0.1));

      const idx = (y * nSize + x) * 4;
      const rByte = Math.round(roughVal * 255);
      rgImg.data[idx] = rByte;
      rgImg.data[idx + 1] = rByte;
      rgImg.data[idx + 2] = rByte;
      rgImg.data[idx + 3] = 255;

      const aByte = Math.round(aoVal * 255);
      aoImg.data[idx] = aByte;
      aoImg.data[idx + 1] = aByte;
      aoImg.data[idx + 2] = aByte;
      aoImg.data[idx + 3] = 255;
    }
  }
  rgCtx.putImageData(rgImg, 0, 0);
  aoCtx.putImageData(aoImg, 0, 0);

  const stoneNormal = configureTexture(
    buildNormalFromHeight(stoneHeight, nSize, 3.8),
    maxAniso,
    1,
    3,
    false
  );
  const stoneRoughness = configureTexture(roughCanvas, maxAniso, 1, 3, false);
  const stoneAO = configureTexture(aoCanvas, maxAniso, 1, 3, false);

  // 13. Carved Temple Wall Normal Map (128x128, linear)
  const wallHeight = new Float32Array(nSize * nSize);
  for (let y = 0; y < nSize; y++) {
    const row = Math.floor(y / 16);
    const offset = (row % 2) * 16;
    for (let x = 0; x < nSize; x++) {
      const lx = (x + offset) % 32;
      const ly = y % 16;
      const edge = Math.min(Math.min(lx, 32 - lx), Math.min(ly, 16 - ly));
      const seam = Math.min(1, edge / 2.2);
      const inset = lx > 5 && lx < 27 && ly > 4 && ly < 12 ? 0.86 : 1.0;
      wallHeight[y * nSize + x] = seam * inset * (0.72 + noiseField[y * nSize + x] * 0.28);
    }
  }
  const wallNormal = configureTexture(
    buildNormalFromHeight(wallHeight, nSize, 4.2),
    maxAniso,
    2,
    2,
    false
  );

  // 14. Night HDRI Equirectangular Canvas (256x128) for PMREM Night Environment
  const nightCanvas = document.createElement('canvas');
  nightCanvas.width = 256;
  nightCanvas.height = 128;
  const nyCtx = nightCanvas.getContext('2d')!;
  const skyGrad = nyCtx.createLinearGradient(0, 0, 0, 128);
  skyGrad.addColorStop(0.0, '#040a18');
  skyGrad.addColorStop(0.32, '#0c1f3a');
  skyGrad.addColorStop(0.5, '#193548');
  skyGrad.addColorStop(0.62, '#1f2622');
  skyGrad.addColorStop(1.0, '#070a0d');
  nyCtx.fillStyle = skyGrad;
  nyCtx.fillRect(0, 0, 256, 128);

  // Bright cool moon disc for crisp wet reflections
  const moonGrad = nyCtx.createRadialGradient(178, 28, 2, 178, 28, 28);
  moonGrad.addColorStop(0, 'rgba(224, 244, 255, 1)');
  moonGrad.addColorStop(0.3, 'rgba(125, 211, 252, 0.55)');
  moonGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
  nyCtx.fillStyle = moonGrad;
  nyCtx.fillRect(145, 0, 65, 65);

  // Warm torch horizon bounce glow
  const torchGrad = nyCtx.createRadialGradient(64, 62, 4, 64, 62, 42);
  torchGrad.addColorStop(0, 'rgba(251, 146, 60, 0.72)');
  torchGrad.addColorStop(0.5, 'rgba(217, 119, 6, 0.28)');
  torchGrad.addColorStop(1, 'rgba(217, 119, 6, 0)');
  nyCtx.fillStyle = torchGrad;
  nyCtx.fillRect(18, 18, 92, 92);

  // Subtle crisp stars
  for (let i = 0; i < 48; i++) {
    nyCtx.fillStyle = `rgba(226, 238, 255, ${0.35 + rand() * 0.6})`;
    nyCtx.fillRect(rand() * 256, rand() * 52, 1.2, 1.2);
  }
  const nightSkyEnv = new THREE.CanvasTexture(nightCanvas);
  nightSkyEnv.mapping = THREE.EquirectangularReflectionMapping;
  nightSkyEnv.colorSpace = THREE.SRGBColorSpace;
  nightSkyEnv.needsUpdate = true;

  // 15. Soft Volumetric Steam Sprite (64x64)
  const stCanvas = document.createElement('canvas');
  stCanvas.width = 64;
  stCanvas.height = 64;
  const stCtx = stCanvas.getContext('2d')!;
  const stGrad = stCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  stGrad.addColorStop(0, 'rgba(210, 232, 240, 0.62)');
  stGrad.addColorStop(0.45, 'rgba(175, 206, 222, 0.26)');
  stGrad.addColorStop(1, 'rgba(150, 190, 210, 0)');
  stCtx.fillStyle = stGrad;
  stCtx.fillRect(0, 0, 64, 64);
  const steamSprite = new THREE.CanvasTexture(stCanvas);
  steamSprite.colorSpace = THREE.SRGBColorSpace;
  steamSprite.needsUpdate = true;

  return {
    stoneRoad,
    templeWall,
    mossStone,
    woodPlank,
    waterfall,
    jungleGround,
    goldCoin,
    contactShadow,
    glowSprite,
    bark,
    proceduralNoise,
    stoneNormal,
    wallNormal,
    stoneRoughness,
    stoneAO,
    nightSkyEnv,
    steamSprite,
  };
}

export function disposeProceduralTextures(textures: ProceduralTextures): void {
  Object.values(textures).forEach((tex) => tex.dispose());
}

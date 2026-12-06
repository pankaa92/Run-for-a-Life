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
  tex.anisotropy = maxAniso;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAniso: number): ProceduralTextures {
  const rand = seededRand(4219);

  // 1. Stone Road Texture (carved temple flagstones with moss seams)
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 512;
  roadCanvas.height = 512;
  const rctx = roadCanvas.getContext('2d')!;
  rctx.fillStyle = '#3b3d38';
  rctx.fillRect(0, 0, 512, 512);

  // Subtle carved lane channels & flagstone grid
  const rows = 8;
  const cols = 3;
  const cellW = 512 / cols;
  const cellH = 512 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shade = 62 + Math.floor(rand() * 20);
      const warm = Math.floor(rand() * 10);
      rctx.fillStyle = `rgb(${shade + warm}, ${shade + 4}, ${shade - 4})`;
      rctx.fillRect(c * cellW + 4, r * cellH + 4, cellW - 8, cellH - 8);

      // Stone speckle
      for (let i = 0; i < 45; i++) {
        const sx = c * cellW + 6 + rand() * (cellW - 12);
        const sy = r * cellH + 6 + rand() * (cellH - 12);
        const sz = 2 + rand() * 5;
        rctx.fillStyle = rand() > 0.5 ? 'rgba(255,245,220,0.06)' : 'rgba(12,16,14,0.16)';
        rctx.fillRect(sx, sy, sz, sz);
      }
    }
  }

  // Moss accents in mortar seams & edges
  for (let i = 0; i < 160; i++) {
    const mx = rand() * 512;
    const my = rand() * 512;
    const edgeBias = mx < 45 || mx > 467 || Math.abs((mx % cellW) - 0) < 10;
    if (edgeBias || rand() > 0.72) {
      rctx.fillStyle = `rgba(${40 + Math.floor(rand() * 35)}, ${85 + Math.floor(rand() * 45)}, ${38 + Math.floor(rand() * 20)}, ${0.22 + rand() * 0.25})`;
      rctx.beginPath();
      rctx.arc(mx, my, 4 + rand() * 9, 0, Math.PI * 2);
      rctx.fill();
    }
  }

  // Subtle gold inlay lines along lane dividers
  rctx.fillStyle = 'rgba(214, 168, 72, 0.28)';
  rctx.fillRect(cellW - 3, 0, 6, 512);
  rctx.fillRect(cellW * 2 - 3, 0, 6, 512);

  const stoneRoad = configureTexture(roadCanvas, maxAniso, 1, 3, true);

  // 2. Carved Temple Wall Texture
  const wallCanvas = document.createElement('canvas');
  wallCanvas.width = 512;
  wallCanvas.height = 512;
  const wctx = wallCanvas.getContext('2d')!;
  wctx.fillStyle = '#36332d';
  wctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 8; y++) {
    const offset = (y % 2) * 64;
    for (let x = -1; x < 5; x++) {
      const bx = x * 128 + offset;
      const by = y * 64;
      const v = 54 + Math.floor(rand() * 22);
      wctx.fillStyle = `rgb(${v + 8}, ${v + 3}, ${v - 5})`;
      wctx.fillRect(bx + 3, by + 3, 122, 58);

      // Carved geometric temple relief
      if (rand() > 0.5) {
        wctx.strokeStyle = 'rgba(20,18,14,0.35)';
        wctx.lineWidth = 2;
        wctx.strokeRect(bx + 14, by + 12, 100, 40);
      }
    }
  }
  // Weathering streaks
  for (let i = 0; i < 60; i++) {
    wctx.fillStyle = 'rgba(26, 48, 28, 0.2)';
    wctx.fillRect(rand() * 512, rand() * 512, 4 + rand() * 14, 24 + rand() * 80);
  }
  const templeWall = configureTexture(wallCanvas, maxAniso, 2, 2, true);

  // 3. Mossy Ruin Stone
  const mossCanvas = document.createElement('canvas');
  mossCanvas.width = 256;
  mossCanvas.height = 256;
  const mctx = mossCanvas.getContext('2d')!;
  mctx.fillStyle = '#474640';
  mctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const isMoss = rand() > 0.58;
    mctx.fillStyle = isMoss
      ? `rgba(48, 92, 44, ${0.25 + rand() * 0.35})`
      : `rgba(28, 28, 26, ${0.15 + rand() * 0.25})`;
    mctx.beginPath();
    mctx.arc(x, y, 2 + rand() * 8, 0, Math.PI * 2);
    mctx.fill();
  }
  const mossStone = configureTexture(mossCanvas, maxAniso, 1, 1, true);

  // 4. Wood Plank Texture (bridges & barriers)
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 256;
  woodCanvas.height = 256;
  const wdctx = woodCanvas.getContext('2d')!;
  wdctx.fillStyle = '#5c3c22';
  wdctx.fillRect(0, 0, 256, 256);
  for (let p = 0; p < 4; p++) {
    const py = p * 64;
    const tone = 75 + Math.floor(rand() * 24);
    wdctx.fillStyle = `rgb(${tone + 18}, ${tone - 12}, ${tone - 36})`;
    wdctx.fillRect(0, py + 2, 256, 60);
    // Grain lines
    wdctx.strokeStyle = 'rgba(30, 16, 8, 0.32)';
    wdctx.lineWidth = 1.5;
    for (let g = 0; g < 8; g++) {
      wdctx.beginPath();
      const gy = py + 8 + g * 6.5;
      wdctx.moveTo(0, gy);
      wdctx.bezierCurveTo(85, gy + (rand() - 0.5) * 6, 170, gy + (rand() - 0.5) * 6, 256, gy);
      wdctx.stroke();
    }
  }
  const woodPlank = configureTexture(woodCanvas, maxAniso, 1, 2, true);

  // 5. Waterfall Texture (vertical foam streaks)
  const wfCanvas = document.createElement('canvas');
  wfCanvas.width = 256;
  wfCanvas.height = 256;
  const wfctx = wfCanvas.getContext('2d')!;
  const grad = wfctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#0ea5e9');
  grad.addColorStop(0.5, '#38bdf8');
  grad.addColorStop(1, '#0284c7');
  wfctx.fillStyle = grad;
  wfctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 180; i++) {
    const sx = rand() * 256;
    const sy = rand() * 256;
    wfctx.fillStyle = `rgba(224, 247, 255, ${0.18 + rand() * 0.45})`;
    wfctx.fillRect(sx, sy, 2 + rand() * 6, 18 + rand() * 54);
  }
  const waterfall = configureTexture(wfCanvas, maxAniso, 1, 2, true);

  // 6. Jungle Ground Floor Texture
  const jgCanvas = document.createElement('canvas');
  jgCanvas.width = 256;
  jgCanvas.height = 256;
  const jctx = jgCanvas.getContext('2d')!;
  jctx.fillStyle = '#182b1c';
  jctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) {
    jctx.fillStyle = rand() > 0.5 ? 'rgba(34, 68, 38, 0.35)' : 'rgba(14, 22, 16, 0.35)';
    jctx.beginPath();
    jctx.arc(rand() * 256, rand() * 256, 3 + rand() * 10, 0, Math.PI * 2);
    jctx.fill();
  }
  const jungleGround = configureTexture(jgCanvas, maxAniso, 6, 6, true);

  // 7. Gold Coin Face Texture
  const coinCanvas = document.createElement('canvas');
  coinCanvas.width = 128;
  coinCanvas.height = 128;
  const cctx = coinCanvas.getContext('2d')!;
  cctx.fillStyle = '#f59e0b';
  cctx.fillRect(0, 0, 128, 128);
  cctx.strokeStyle = '#fef3c7';
  cctx.lineWidth = 6;
  cctx.beginPath();
  cctx.arc(64, 64, 48, 0, Math.PI * 2);
  cctx.stroke();
  cctx.fillStyle = '#b45309';
  cctx.fillRect(54, 40, 20, 48);
  cctx.fillRect(40, 54, 48, 20);
  const goldCoin = configureTexture(coinCanvas, maxAniso, 1, 1, true);

  // 8. Radial Contact Shadow Texture
  const csCanvas = document.createElement('canvas');
  csCanvas.width = 128;
  csCanvas.height = 128;
  const csCtx = csCanvas.getContext('2d')!;
  const csGrad = csCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  csGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  csGrad.addColorStop(0.6, 'rgba(0, 0, 0, 0.25)');
  csGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  csCtx.fillStyle = csGrad;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(csCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;

  // 9. Soft Glow Sprite Texture
  const glCanvas = document.createElement('canvas');
  glCanvas.width = 128;
  glCanvas.height = 128;
  const glCtx = glCanvas.getContext('2d')!;
  const glGrad = glCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
  glGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  glGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.45)');
  glGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  glCtx.fillStyle = glGrad;
  glCtx.fillRect(0, 0, 128, 128);
  const glowSprite = new THREE.CanvasTexture(glCanvas);
  glowSprite.colorSpace = THREE.SRGBColorSpace;
  glowSprite.needsUpdate = true;

  // 10. Tree Bark Texture
  const bkCanvas = document.createElement('canvas');
  bkCanvas.width = 256;
  bkCanvas.height = 256;
  const bctx = bkCanvas.getContext('2d')!;
  bctx.fillStyle = '#3b2b1e';
  bctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    bctx.fillStyle = rand() > 0.5 ? 'rgba(22, 15, 10, 0.4)' : 'rgba(72, 54, 38, 0.35)';
    bctx.fillRect(rand() * 256, 0, 3 + rand() * 8, 256);
  }
  const bark = configureTexture(bkCanvas, maxAniso, 1, 2, true);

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
  };
}

export function disposeProceduralTextures(textures: ProceduralTextures): void {
  Object.values(textures).forEach((tex) => tex.dispose());
}

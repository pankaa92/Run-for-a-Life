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
  tex.anisotropy = Math.min(maxAniso, 4);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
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

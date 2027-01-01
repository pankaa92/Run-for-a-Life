import * as THREE from 'three';
import { GraphicsSettings } from '../types/game';
import { ProceduralTextures } from './textures';

export interface MaterialLibrary {
  stoneRoad: THREE.MeshStandardMaterial;
  tunnelRoad: THREE.MeshStandardMaterial;
  templeWall: THREE.MeshStandardMaterial;
  mossStone: THREE.MeshStandardMaterial;
  darkStone: THREE.MeshStandardMaterial;
  woodPlank: THREE.MeshStandardMaterial;
  rope: THREE.MeshStandardMaterial;
  bark: THREE.MeshStandardMaterial;
  foliageDark: THREE.MeshStandardMaterial;
  foliageLight: THREE.MeshStandardMaterial;
  waterfall: THREE.MeshStandardMaterial;
  riverWater: THREE.MeshStandardMaterial;
  jungleFloor: THREE.MeshStandardMaterial;
  goldCoin: THREE.MeshPhysicalMaterial;
  emeraldGem: THREE.MeshPhysicalMaterial;
  emberFlame: THREE.MeshStandardMaterial;
  bronzeMetal: THREE.MeshStandardMaterial;
  bladeSteel: THREE.MeshStandardMaterial;
  warningRune: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  magmaRiver: THREE.MeshStandardMaterial;
  ziplineCable: THREE.MeshStandardMaterial;
  scorchedStone: THREE.MeshStandardMaterial;
  wetStone: THREE.MeshStandardMaterial;
  railIron: THREE.MeshStandardMaterial;
}

export function createMaterialLibrary(
  textures: ProceduralTextures,
  _isSoftwareGl: boolean
): MaterialLibrary {
  return {
    stoneRoad: new THREE.MeshStandardMaterial({
      map: textures.stoneRoad,
      normalMap: textures.stoneNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: textures.stoneRoughness,
      aoMap: textures.stoneAO,
      aoMapIntensity: 0.65,
      bumpMap: textures.proceduralNoise,
      bumpScale: 0.04,
      roughness: 0.88,
      metalness: 0.06,
    }),
    tunnelRoad: new THREE.MeshStandardMaterial({
      map: textures.stoneRoad,
      normalMap: textures.stoneNormal,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughnessMap: textures.stoneRoughness,
      aoMap: textures.stoneAO,
      aoMapIntensity: 0.75,
      color: 0x7b827d,
      roughness: 0.72,
      metalness: 0.12,
    }),
    templeWall: new THREE.MeshStandardMaterial({
      map: textures.templeWall,
      normalMap: textures.wallNormal,
      normalScale: new THREE.Vector2(0.9, 0.9),
      bumpMap: textures.proceduralNoise,
      bumpScale: 0.045,
      roughness: 0.9,
      metalness: 0.04,
    }),
    mossStone: new THREE.MeshStandardMaterial({
      map: textures.mossStone,
      normalMap: textures.wallNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      bumpMap: textures.proceduralNoise,
      bumpScale: 0.05,
      roughness: 0.92,
      metalness: 0.02,
    }),
    darkStone: new THREE.MeshStandardMaterial({
      map: textures.mossStone,
      normalMap: textures.wallNormal,
      normalScale: new THREE.Vector2(0.6, 0.6),
      color: 0x262928,
      roughness: 0.88,
      metalness: 0.08,
    }),
    woodPlank: new THREE.MeshStandardMaterial({
      map: textures.woodPlank,
      bumpMap: textures.proceduralNoise,
      bumpScale: 0.03,
      roughness: 0.86,
      metalness: 0.03,
    }),
    rope: new THREE.MeshStandardMaterial({
      color: 0x8b6b43,
      roughness: 0.95,
      metalness: 0.0,
    }),
    bark: new THREE.MeshStandardMaterial({
      map: textures.bark,
      bumpMap: textures.proceduralNoise,
      bumpScale: 0.04,
      roughness: 0.94,
      metalness: 0.0,
    }),
    foliageDark: new THREE.MeshStandardMaterial({
      color: 0x1b4326,
      roughness: 0.78,
      metalness: 0.02,
    }),
    foliageLight: new THREE.MeshStandardMaterial({
      color: 0x2f6b36,
      roughness: 0.72,
      metalness: 0.02,
    }),
    waterfall: new THREE.MeshStandardMaterial({
      map: textures.waterfall,
      color: 0xbae6fd,
      emissive: 0x0369a1,
      emissiveIntensity: 0.35,
      roughness: 0.18,
      metalness: 0.1,
      transparent: true,
      opacity: 0.84,
    }),
    riverWater: new THREE.MeshStandardMaterial({
      color: 0x0c4a6e,
      roughness: 0.15,
      metalness: 0.35,
    }),
    jungleFloor: new THREE.MeshStandardMaterial({
      map: textures.jungleGround,
      bumpMap: textures.proceduralNoise,
      bumpScale: 0.035,
      roughness: 0.95,
      metalness: 0.0,
    }),
    goldCoin: new THREE.MeshPhysicalMaterial({
      map: textures.goldCoin,
      color: 0xfbbf24,
      emissive: 0x78350f,
      emissiveIntensity: 0.35,
      metalness: 0.92,
      roughness: 0.18,
      clearcoat: 0.6,
    }),
    emeraldGem: new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.85,
      metalness: 0.18,
      roughness: 0.08,
      transparent: true,
      opacity: 0.88,
      ior: 1.65,
      clearcoat: 1.0,
      sheen: 0.35,
      sheenColor: new THREE.Color(0x6ee7b7),
    }),
    emberFlame: new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 1.9,
      roughness: 0.3,
      metalness: 0.0,
      transparent: true,
      opacity: 0.9,
    }),
    bronzeMetal: new THREE.MeshStandardMaterial({
      color: 0x7c5832,
      metalness: 0.82,
      roughness: 0.32,
    }),
    bladeSteel: new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.92,
      roughness: 0.2,
    }),
    warningRune: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 1.1,
      roughness: 0.4,
      metalness: 0.3,
    }),
    contactShadow: new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    }),
    magmaRiver: new THREE.MeshStandardMaterial({
      color: 0x9a3412,
      emissive: 0xea580c,
      emissiveIntensity: 1.35,
      roughness: 0.4,
      metalness: 0.1,
    }),
    ziplineCable: new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.88,
      roughness: 0.22,
    }),
    scorchedStone: new THREE.MeshStandardMaterial({
      map: textures.templeWall,
      normalMap: textures.wallNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      color: 0x3b2c28,
      roughness: 0.92,
      metalness: 0.06,
    }),
    wetStone: new THREE.MeshStandardMaterial({
      map: textures.stoneRoad,
      normalMap: textures.stoneNormal,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughnessMap: textures.stoneRoughness,
      color: 0x93c5fd,
      roughness: 0.18,
      metalness: 0.26,
    }),
    railIron: new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.9,
      roughness: 0.28,
    }),
  };
}

export function applyGraphicsToMaterials(
  materials: MaterialLibrary,
  textures: ProceduralTextures,
  g: GraphicsSettings
): void {
  const normalScale = g.normalMaps ? 0.9 : 0;
  const wallNormalScale = g.normalMaps ? 0.95 : 0;
  const bumpScale = g.proceduralNoise ? 0.05 : 0;
  const wet = g.wetReflections;
  const sss = g.subsurfaceScattering;
  const bloomBoost = g.bloom ? 1.0 + g.bloomStrength * 0.75 : 1.0;

  // Toggle Normal Maps
  const normalMats = [
    { mat: materials.stoneRoad, map: textures.stoneNormal, s: normalScale },
    { mat: materials.tunnelRoad, map: textures.stoneNormal, s: normalScale * 0.85 },
    { mat: materials.wetStone, map: textures.stoneNormal, s: normalScale * 0.75 },
    { mat: materials.templeWall, map: textures.wallNormal, s: wallNormalScale },
    { mat: materials.mossStone, map: textures.wallNormal, s: wallNormalScale * 0.75 },
    { mat: materials.darkStone, map: textures.wallNormal, s: wallNormalScale * 0.7 },
    { mat: materials.scorchedStone, map: textures.wallNormal, s: wallNormalScale * 0.9 },
  ];
  for (const item of normalMats) {
    const nextMap = g.normalMaps ? item.map : null;
    if (item.mat.normalMap !== nextMap) {
      item.mat.normalMap = nextMap;
      item.mat.needsUpdate = true;
    }
    item.mat.normalScale.set(item.s, item.s);
  }

  // Toggle Procedural Noise bump maps
  const noiseMats = [
    { mat: materials.stoneRoad, s: bumpScale },
    { mat: materials.templeWall, s: bumpScale * 0.9 },
    { mat: materials.mossStone, s: bumpScale * 1.1 },
    { mat: materials.woodPlank, s: bumpScale * 0.65 },
    { mat: materials.bark, s: bumpScale * 0.85 },
    { mat: materials.jungleFloor, s: bumpScale * 0.75 },
  ];
  for (const item of noiseMats) {
    const nextBump = g.proceduralNoise ? textures.proceduralNoise : null;
    if (item.mat.bumpMap !== nextBump) {
      item.mat.bumpMap = nextBump;
      item.mat.needsUpdate = true;
    }
    item.mat.bumpScale = item.s;
  }

  // Toggle Roughness Map + Wet Reflections
  const roughMats = [
    { mat: materials.stoneRoad, dry: 0.88, wet: 0.34, dryM: 0.06, wetM: 0.32 },
    { mat: materials.tunnelRoad, dry: 0.72, wet: 0.28, dryM: 0.12, wetM: 0.38 },
    { mat: materials.wetStone, dry: 0.24, wet: 0.09, dryM: 0.22, wetM: 0.45 },
  ];
  for (const item of roughMats) {
    const nextMap = g.roughnessMap ? textures.stoneRoughness : null;
    if (item.mat.roughnessMap !== nextMap) {
      item.mat.roughnessMap = nextMap;
      item.mat.needsUpdate = true;
    }
    item.mat.roughness = wet ? item.wet : item.dry;
    item.mat.metalness = wet ? item.wetM : item.dryM;
    item.mat.envMapIntensity = wet ? 1.65 : g.hdri || g.nightHdri ? 1.05 : 0.0;
  }

  // Toggle Ambient Occlusion Map
  const aoMats = [materials.stoneRoad, materials.tunnelRoad];
  for (const mat of aoMats) {
    const nextAo = g.ambientOcclusion ? textures.stoneAO : null;
    if (mat.aoMap !== nextAo) {
      mat.aoMap = nextAo;
      mat.needsUpdate = true;
    }
    mat.aoMapIntensity = g.ambientOcclusion ? (wet ? 0.92 : 0.68) : 0;
  }

  // Wet Sheen on temple walls & wood
  materials.templeWall.roughness = wet ? 0.44 : 0.9;
  materials.templeWall.metalness = wet ? 0.22 : 0.04;
  materials.woodPlank.roughness = wet ? 0.38 : 0.86;
  materials.darkStone.roughness = wet ? 0.32 : 0.88;

  // Subsurface Scattering approximation on foliage, jade gems, and waterfalls
  materials.foliageLight.emissive.setHex(sss ? 0x1a5e28 : 0x000000);
  materials.foliageLight.emissiveIntensity = sss ? 0.42 : 0;
  materials.foliageDark.emissive.setHex(sss ? 0x0d3616 : 0x000000);
  materials.foliageDark.emissiveIntensity = sss ? 0.26 : 0;
  materials.emeraldGem.emissiveIntensity = (sss ? 1.2 : 0.8) * bloomBoost;
  materials.emeraldGem.sheen = sss ? 0.85 : 0.2;
  materials.emeraldGem.thickness = sss ? 1.2 : 0.0;
  materials.waterfall.emissiveIntensity = (sss ? 0.68 : 0.35) * bloomBoost;

  // Emissive Bloom intensity scaling
  materials.emberFlame.emissiveIntensity = 1.85 * bloomBoost;
  materials.warningRune.emissiveIntensity = 1.05 * bloomBoost;
  materials.magmaRiver.emissiveIntensity = 1.3 * bloomBoost;
  materials.goldCoin.emissiveIntensity = (wet ? 0.48 : 0.32) * bloomBoost;

  // Environment reflection strength across key metals/props
  const envBoost = g.hdri || g.nightHdri ? (wet ? 1.55 : 1.0) : 0.0;
  materials.goldCoin.envMapIntensity = envBoost;
  materials.bronzeMetal.envMapIntensity = envBoost;
  materials.bladeSteel.envMapIntensity = envBoost;
  materials.railIron.envMapIntensity = envBoost;
  materials.templeWall.envMapIntensity = envBoost;
  materials.mossStone.envMapIntensity = envBoost;
  materials.darkStone.envMapIntensity = envBoost;
  materials.riverWater.envMapIntensity = wet ? 1.85 : envBoost;
}

export function disposeMaterialLibrary(materials: MaterialLibrary): void {
  Object.values(materials).forEach((mat) => mat.dispose());
}


import * as THREE from 'three';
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
  isSoftwareGl: boolean
): MaterialLibrary {
  return {
    stoneRoad: new THREE.MeshStandardMaterial({
      map: textures.stoneRoad,
      roughness: 0.85,
      metalness: 0.05,
    }),
    tunnelRoad: new THREE.MeshStandardMaterial({
      map: textures.stoneRoad,
      color: 0x7b827d,
      roughness: 0.72,
      metalness: 0.1,
    }),
    templeWall: new THREE.MeshStandardMaterial({
      map: textures.templeWall,
      roughness: 0.9,
      metalness: 0.04,
    }),
    mossStone: new THREE.MeshStandardMaterial({
      map: textures.mossStone,
      roughness: 0.92,
      metalness: 0.02,
    }),
    darkStone: new THREE.MeshStandardMaterial({
      map: textures.mossStone,
      color: 0x262928,
      roughness: 0.88,
      metalness: 0.08,
    }),
    woodPlank: new THREE.MeshStandardMaterial({
      map: textures.woodPlank,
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
      emissiveIntensity: 0.65,
      metalness: 0.15,
      roughness: 0.08,
      transmission: isSoftwareGl ? 0 : 0.65,
      transparent: true,
      opacity: isSoftwareGl ? 0.85 : 1.0,
      ior: 1.65,
      clearcoat: 1.0,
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
      color: 0x3b2c28,
      roughness: 0.92,
      metalness: 0.06,
    }),
    wetStone: new THREE.MeshStandardMaterial({
      map: textures.stoneRoad,
      color: 0x93c5fd,
      roughness: 0.18,
      metalness: 0.22,
    }),
    railIron: new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.9,
      roughness: 0.28,
    }),
  };
}

export function disposeMaterialLibrary(materials: MaterialLibrary): void {
  Object.values(materials).forEach((mat) => mat.dispose());
}

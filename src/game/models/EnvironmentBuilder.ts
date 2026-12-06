import * as THREE from 'three';
import {
  BiomeType,
  ObstacleType,
  PowerUpType,
  SpecialSectionType,
} from '../../types/game';
import {
  CHUNK_LENGTH,
  LANE_POSITIONS,
  LANE_WIDTH,
  POWERUP_METADATA,
  TRACK_WIDTH,
} from '../constants';
import { MaterialLibrary } from '../materials';

export interface ObstacleInstance {
  id: number;
  type: ObstacleType;
  mesh: THREE.Group;
  lane: number; // 0, 1, 2 or -1 for full width
  worldZ: number;
  halfWidth: number;
  minY: number;
  maxY: number;
  halfDepth: number;
  lethal: boolean;
  isPit: boolean;
  pitLane?: number;
  hitProcessed: boolean;
  nearMissAwarded: boolean;
  oscPhase: number;
  oscSpeed: number;
  moveSpeedZ: number;
  dropProgress?: number; // For FALLING_PILLAR
  flameMesh?: THREE.Mesh;
  boulderMesh?: THREE.Mesh;
  bladeMesh?: THREE.Group;
  axePivot?: THREE.Group;
  wallMesh?: THREE.Mesh;
  fallingMesh?: THREE.Group;
}

export interface CollectibleInstance {
  kind: 'COIN' | 'GEM' | 'POWERUP';
  powerUpType?: PowerUpType;
  mesh: THREE.Group;
  worldX: number;
  worldY: number;
  worldZ: number;
  collected: boolean;
  magnetized: boolean;
}

export interface TrackChunk {
  group: THREE.Group;
  zStart: number;
  biome: BiomeType;
  special: SpecialSectionType;
  turnZ?: number;
  turnCompleted?: boolean;
  isSlippery?: boolean;
  collapsingPlanks: THREE.Mesh[];
  obstacles: ObstacleInstance[];
  collectibles: CollectibleInstance[];
  waterfalls: THREE.Mesh[];
  torches: THREE.Mesh[];
}

interface SharedGeometries {
  stoneFloor: THREE.BoxGeometry;
  laneFloor: THREE.BoxGeometry;
  stoneCurb: THREE.BoxGeometry;
  bridgeDeck: THREE.BoxGeometry;
  bridgeRailPost: THREE.BoxGeometry;
  bridgeRope: THREE.CylinderGeometry;
  ziplineCable: THREE.CylinderGeometry;
  ziplineTower: THREE.BoxGeometry;
  ziplineHazardCage: THREE.OctahedronGeometry;
  railLine: THREE.BoxGeometry;
  railTie: THREE.BoxGeometry;
  mineBeam: THREE.BoxGeometry;
  pillarBody: THREE.CylinderGeometry;
  pillarCap: THREE.BoxGeometry;
  verticalPillar: THREE.CylinderGeometry;
  woodLog: THREE.CylinderGeometry;
  woodPost: THREE.BoxGeometry;
  spikedLogBody: THREE.CylinderGeometry;
  spikeCone: THREE.ConeGeometry;
  boulderSphere: THREE.IcosahedronGeometry;
  grateBox: THREE.BoxGeometry;
  flameCone: THREE.ConeGeometry;
  fireJet: THREE.CylinderGeometry;
  statueBody: THREE.BoxGeometry;
  statueHead: THREE.DodecahedronGeometry;
  bladeBeam: THREE.BoxGeometry;
  bladeDisc: THREE.CylinderGeometry;
  sawWheel: THREE.CylinderGeometry;
  axeRod: THREE.CylinderGeometry;
  axeHead: THREE.BoxGeometry;
  movingWall: THREE.BoxGeometry;
  archPillar: THREE.BoxGeometry;
  archBeam: THREE.BoxGeometry;
  archWarning: THREE.BoxGeometry;
  tunnelArch: THREE.BoxGeometry;
  tunnelWall: THREE.BoxGeometry;
  tunnelRoof: THREE.BoxGeometry;
  treeTrunk: THREE.CylinderGeometry;
  treeCanopy1: THREE.ConeGeometry;
  treeCanopy2: THREE.ConeGeometry;
  waterfallPlane: THREE.PlaneGeometry;
  cliffWall: THREE.BoxGeometry;
  gorgeFloor: THREE.PlaneGeometry;
  coinDisc: THREE.CylinderGeometry;
  coinRim: THREE.TorusGeometry;
  gemGeo: THREE.OctahedronGeometry;
  powerUpCore: THREE.OctahedronGeometry;
  powerUpRing: THREE.TorusGeometry;
  torchPost: THREE.CylinderGeometry;
  torchFlame: THREE.ConeGeometry;
}

export class EnvironmentBuilder {
  private readonly materials: MaterialLibrary;
  private readonly geo: SharedGeometries;
  private readonly obstaclePool: Map<ObstacleType, THREE.Group[]> = new Map();
  private readonly coinPool: THREE.Group[] = [];
  private readonly gemPool: THREE.Group[] = [];
  private readonly powerUpPools: Map<PowerUpType, THREE.Group[]> = new Map();
  private readonly powerUpMaterials: Map<PowerUpType, THREE.MeshStandardMaterial> = new Map();

  private nextObstacleId = 1;
  private chunkCounter = 0;

  constructor(materials: MaterialLibrary) {
    this.materials = materials;

    this.geo = {
      stoneFloor: new THREE.BoxGeometry(TRACK_WIDTH, 0.8, CHUNK_LENGTH),
      laneFloor: new THREE.BoxGeometry(LANE_WIDTH - 0.14, 0.8, CHUNK_LENGTH * 0.5),
      stoneCurb: new THREE.BoxGeometry(0.65, 0.65, CHUNK_LENGTH),
      bridgeDeck: new THREE.BoxGeometry(TRACK_WIDTH - 0.6, 0.36, 1.35),
      bridgeRailPost: new THREE.BoxGeometry(0.24, 1.35, 0.24),
      bridgeRope: new THREE.CylinderGeometry(0.05, 0.05, CHUNK_LENGTH, 6),
      ziplineCable: new THREE.CylinderGeometry(0.045, 0.045, CHUNK_LENGTH, 6),
      ziplineTower: new THREE.BoxGeometry(0.55, 5.2, 0.55),
      ziplineHazardCage: new THREE.OctahedronGeometry(0.75, 0),
      railLine: new THREE.BoxGeometry(0.11, 0.12, CHUNK_LENGTH),
      railTie: new THREE.BoxGeometry(1.4, 0.09, 0.32),
      mineBeam: new THREE.BoxGeometry(TRACK_WIDTH + 1.8, 0.5, 0.5),
      pillarBody: new THREE.CylinderGeometry(0.46, 0.52, 2.25, 10),
      pillarCap: new THREE.BoxGeometry(1.12, 0.28, 1.12),
      verticalPillar: new THREE.CylinderGeometry(0.52, 0.58, 3.2, 10),
      woodLog: new THREE.CylinderGeometry(0.24, 0.24, 2.2, 8),
      woodPost: new THREE.BoxGeometry(0.22, 1.1, 0.22),
      spikedLogBody: new THREE.CylinderGeometry(0.52, 0.52, 2.2, 10),
      spikeCone: new THREE.ConeGeometry(0.14, 0.42, 6),
      boulderSphere: new THREE.IcosahedronGeometry(1.05, 1),
      grateBox: new THREE.BoxGeometry(1.9, 0.16, 1.9),
      flameCone: new THREE.ConeGeometry(0.65, 2.1, 8),
      fireJet: new THREE.CylinderGeometry(0.22, 0.45, 2.4, 8),
      statueBody: new THREE.BoxGeometry(1.15, 2.1, 1.15),
      statueHead: new THREE.DodecahedronGeometry(0.62, 0),
      bladeBeam: new THREE.BoxGeometry(TRACK_WIDTH + 0.6, 0.32, 0.32),
      bladeDisc: new THREE.CylinderGeometry(0.85, 0.85, 0.22, 14),
      sawWheel: new THREE.CylinderGeometry(1.1, 1.1, 0.18, 16),
      axeRod: new THREE.CylinderGeometry(0.08, 0.08, 3.3, 8),
      axeHead: new THREE.BoxGeometry(1.45, 0.95, 0.24),
      movingWall: new THREE.BoxGeometry(2.35, 2.5, 0.9),
      archPillar: new THREE.BoxGeometry(0.55, 2.75, 0.55),
      archBeam: new THREE.BoxGeometry(TRACK_WIDTH + 0.4, 1.15, 0.85),
      archWarning: new THREE.BoxGeometry(TRACK_WIDTH - 0.8, 0.16, 0.9),
      tunnelArch: new THREE.BoxGeometry(1.0, 5.4, 1.4),
      tunnelWall: new THREE.BoxGeometry(1.4, 5.6, CHUNK_LENGTH),
      tunnelRoof: new THREE.BoxGeometry(TRACK_WIDTH + 3.2, 1.2, CHUNK_LENGTH),
      treeTrunk: new THREE.CylinderGeometry(0.32, 0.58, 7.5, 8),
      treeCanopy1: new THREE.ConeGeometry(2.9, 3.8, 7),
      treeCanopy2: new THREE.ConeGeometry(2.2, 3.0, 7),
      waterfallPlane: new THREE.PlaneGeometry(7.5, 22),
      cliffWall: new THREE.BoxGeometry(4.5, 24, CHUNK_LENGTH),
      gorgeFloor: new THREE.PlaneGeometry(85, CHUNK_LENGTH),
      coinDisc: new THREE.CylinderGeometry(0.38, 0.38, 0.08, 14),
      coinRim: new THREE.TorusGeometry(0.38, 0.045, 6, 16),
      gemGeo: new THREE.OctahedronGeometry(0.42, 0),
      powerUpCore: new THREE.OctahedronGeometry(0.46, 0),
      powerUpRing: new THREE.TorusGeometry(0.72, 0.055, 8, 22),
      torchPost: new THREE.CylinderGeometry(0.1, 0.14, 1.8, 7),
      torchFlame: new THREE.ConeGeometry(0.22, 0.55, 7),
    };

    this.geo.bridgeRope.rotateX(Math.PI / 2);
    this.geo.ziplineCable.rotateX(Math.PI / 2);
    this.geo.pillarBody.rotateZ(Math.PI / 2);
    this.geo.woodLog.rotateZ(Math.PI / 2);
    this.geo.spikedLogBody.rotateZ(Math.PI / 2);
    this.geo.fireJet.rotateZ(Math.PI / 2);
    this.geo.bladeDisc.rotateX(Math.PI / 2);
    this.geo.sawWheel.rotateZ(Math.PI / 2);
    this.geo.coinDisc.rotateX(Math.PI / 2);
    this.geo.gorgeFloor.rotateX(-Math.PI / 2);

    (Object.keys(POWERUP_METADATA) as PowerUpType[]).forEach((type) => {
      const meta = POWERUP_METADATA[type];
      this.powerUpMaterials.set(
        type,
        new THREE.MeshStandardMaterial({
          color: meta.accentHex,
          emissive: meta.accentHex,
          emissiveIntensity: 1.4,
          roughness: 0.2,
          metalness: 0.4,
        })
      );
      this.powerUpPools.set(type, []);
    });
  }

  public getNextBiome(isSafeStart: boolean): BiomeType {
    if (isSafeStart) return 'JUNGLE_TEMPLE';
    const cycle = Math.floor(this.chunkCounter / 3) % 5;
    switch (cycle) {
      case 0:
        return 'JUNGLE_TEMPLE';
      case 1:
        return 'WATERFALL_CLIFFS';
      case 2:
        return 'LAVA_KINGDOM';
      case 3:
        return 'DARK_TEMPLE';
      default:
        return 'UNDERGROUND_MINE';
    }
  }

  public createChunk(zStart: number, difficulty: number, safeMode: boolean): TrackChunk {
    const idx = this.chunkCounter++;
    const biome = this.getNextBiome(idx < 2 || safeMode);
    const group = new THREE.Group();
    group.position.set(0, 0, zStart);

    // Determine special traversal sections
    let special: SpecialSectionType = 'NONE';
    if (!safeMode && idx >= 4) {
      if (biome === 'UNDERGROUND_MINE' && idx % 3 === 1) {
        special = 'MINECART';
      } else if (biome === 'WATERFALL_CLIFFS' && idx % 3 === 1) {
        special = 'ZIPLINE';
      } else if ((biome === 'JUNGLE_TEMPLE' || biome === 'DARK_TEMPLE') && idx % 6 === 5) {
        special = Math.random() > 0.5 ? 'TURN_LEFT' : 'TURN_RIGHT';
      }
    }

    const chunk: TrackChunk = {
      group,
      zStart,
      biome,
      special,
      isSlippery: biome === 'WATERFALL_CLIFFS' && special === 'NONE',
      collapsingPlanks: [],
      obstacles: [],
      collectibles: [],
      waterfalls: [],
      torches: [],
    };

    if (special === 'TURN_LEFT' || special === 'TURN_RIGHT') {
      chunk.turnZ = zStart - CHUNK_LENGTH * 0.55;
      chunk.turnCompleted = false;
      this.buildTurnJunction(chunk);
      this.populateCollectibles(chunk, true, false, 0);
      return chunk;
    }

    const hasPit =
      !safeMode &&
      special !== 'ZIPLINE' &&
      idx >= 3 &&
      biome !== 'LAVA_KINGDOM' &&
      Math.random() < 0.45;

    const isCollapsingBridge =
      hasPit && (biome === 'JUNGLE_TEMPLE' || biome === 'WATERFALL_CLIFFS') && Math.random() < 0.5;

    const pitCenterLocalZ = -CHUNK_LENGTH * 0.5;
    const pitHalfDepth = biome === 'WATERFALL_CLIFFS' ? 2.45 : 2.15;

    this.buildChunkArchitecture(
      chunk,
      hasPit,
      isCollapsingBridge,
      pitCenterLocalZ,
      pitHalfDepth
    );

    if (!safeMode && idx >= 2) {
      this.populateObstacles(chunk, difficulty, hasPit, pitCenterLocalZ, pitHalfDepth);
    }

    this.populateCollectibles(chunk, safeMode, hasPit, pitCenterLocalZ);

    return chunk;
  }

  private buildTurnJunction(chunk: TrackChunk): void {
    const { group, special, biome } = chunk;
    const deckMat =
      biome === 'DARK_TEMPLE' ? this.materials.tunnelRoad : this.materials.stoneRoad;

    // Entry runway to center of turn
    const entryLen = CHUNK_LENGTH * 0.72;
    const entryDeck = new THREE.Mesh(
      new THREE.BoxGeometry(TRACK_WIDTH, 0.8, entryLen),
      deckMat
    );
    entryDeck.position.set(0, -0.4, -entryLen / 2);
    entryDeck.receiveShadow = true;
    group.add(entryDeck);

    // 90-degree branching arm to Left (-X) or Right (+X)
    const dir = special === 'TURN_LEFT' ? -1 : 1;
    const branchArm = new THREE.Mesh(
      new THREE.BoxGeometry(22, 0.8, TRACK_WIDTH),
      deckMat
    );
    branchArm.position.set(dir * 11, -0.4, -CHUNK_LENGTH * 0.55);
    branchArm.receiveShadow = true;
    group.add(branchArm);

    // Glowing directional arrow chevron sign straight ahead warning of sharp turn!
    const signPost = new THREE.Mesh(this.geo.tunnelArch, this.materials.darkStone);
    signPost.scale.set(1.2, 0.65, 0.5);
    signPost.position.set(0, 1.6, -CHUNK_LENGTH * 0.74);
    group.add(signPost);

    const chevron = new THREE.Mesh(this.geo.archWarning, this.materials.warningRune);
    chevron.scale.set(0.55, 2.2, 0.6);
    chevron.position.set(dir * 0.6, 2.2, -CHUNK_LENGTH * 0.71);
    chevron.rotation.z = dir * 0.45;
    group.add(chevron);

    // Gorge floor below
    const gorgeMesh = new THREE.Mesh(
      this.geo.gorgeFloor,
      biome === 'DARK_TEMPLE' ? this.materials.jungleFloor : this.materials.riverWater
    );
    gorgeMesh.position.set(0, -10.5, -CHUNK_LENGTH / 2);
    group.add(gorgeMesh);

    this.addFlankTrees(group, 8, 2);
  }

  private buildChunkArchitecture(
    chunk: TrackChunk,
    hasPit: boolean,
    isCollapsingBridge: boolean,
    pitCenterLocalZ: number,
    pitHalfDepth: number
  ): void {
    const { group, biome, special } = chunk;

    const gorgeMat =
      biome === 'LAVA_KINGDOM'
        ? this.materials.magmaRiver
        : biome === 'WATERFALL_CLIFFS'
          ? this.materials.riverWater
          : this.materials.jungleFloor;

    const gorgeMesh = new THREE.Mesh(this.geo.gorgeFloor, gorgeMat);
    gorgeMesh.position.set(0, -10.5, -CHUNK_LENGTH / 2);
    group.add(gorgeMesh);

    // 1. Zipline Section (Waterfall Cliffs)
    if (special === 'ZIPLINE') {
      for (let lane = 0; lane < 3; lane++) {
        const cable = new THREE.Mesh(this.geo.ziplineCable, this.materials.ziplineCable);
        cable.position.set(LANE_POSITIONS[lane], 4.65, -CHUNK_LENGTH / 2);
        group.add(cable);
      }

      [-TRACK_WIDTH / 2 - 0.3, TRACK_WIDTH / 2 + 0.3].forEach((tx) => {
        const entryTower = new THREE.Mesh(this.geo.ziplineTower, this.materials.scorchedStone);
        entryTower.position.set(tx, 2.5, -0.5);
        group.add(entryTower);

        const exitTower = new THREE.Mesh(this.geo.ziplineTower, this.materials.scorchedStone);
        exitTower.position.set(tx, 2.5, -CHUNK_LENGTH + 0.5);
        group.add(exitTower);
      });

      const entryCrossbar = new THREE.Mesh(this.geo.bladeBeam, this.materials.bronzeMetal);
      entryCrossbar.position.set(0, 4.75, -0.5);
      group.add(entryCrossbar);

      const exitCrossbar = new THREE.Mesh(this.geo.bladeBeam, this.materials.bronzeMetal);
      exitCrossbar.position.set(0, 4.75, -CHUNK_LENGTH + 0.5);
      group.add(exitCrossbar);

      const launchPad = new THREE.Mesh(
        new THREE.BoxGeometry(TRACK_WIDTH, 0.8, 2.2),
        this.materials.wetStone
      );
      launchPad.position.set(0, -0.4, -1.1);
      group.add(launchPad);

      const landPad = new THREE.Mesh(
        new THREE.BoxGeometry(TRACK_WIDTH, 0.8, 2.4),
        this.materials.wetStone
      );
      landPad.position.set(0, -0.4, -CHUNK_LENGTH + 1.2);
      group.add(landPad);

      this.addWaterfalls(group, chunk);
      return;
    }

    // 2. Underground Mine + Railway Tracks
    if (biome === 'UNDERGROUND_MINE') {
      const floor = new THREE.Mesh(this.geo.stoneFloor, this.materials.darkStone);
      floor.position.set(0, -0.4, -CHUNK_LENGTH / 2);
      floor.receiveShadow = true;
      group.add(floor);

      // 3-lane railway tracks & wooden sleepers
      for (let l = 0; l < 3; l++) {
        const lx = LANE_POSITIONS[l];
        [-0.55, 0.55].forEach((offset) => {
          const rail = new THREE.Mesh(this.geo.railLine, this.materials.railIron);
          rail.position.set(lx + offset, 0.06, -CHUNK_LENGTH / 2);
          group.add(rail);
        });
        for (let t = 0; t < 12; t++) {
          const tie = new THREE.Mesh(this.geo.railTie, this.materials.woodPlank);
          tie.position.set(lx, 0.02, -t * 2 - 1);
          group.add(tie);
        }
      }

      // Timber mine tunnel ribs & glowing lanterns
      [-TRACK_WIDTH / 2 - 0.7, TRACK_WIDTH / 2 + 0.7].forEach((wx) => {
        const wall = new THREE.Mesh(this.geo.tunnelWall, this.materials.scorchedStone);
        wall.position.set(wx, 2.7, -CHUNK_LENGTH / 2);
        group.add(wall);
      });
      const roof = new THREE.Mesh(this.geo.tunnelRoof, this.materials.darkStone);
      roof.position.set(0, 5.9, -CHUNK_LENGTH / 2);
      group.add(roof);

      for (let b = 0; b < 3; b++) {
        const bz = -b * 8 - 4;
        const beam = new THREE.Mesh(this.geo.mineBeam, this.materials.bark);
        beam.position.set(0, 5.0, bz);
        group.add(beam);

        [-TRACK_WIDTH / 2 + 0.2, TRACK_WIDTH / 2 - 0.2].forEach((tx) => {
          const flame = new THREE.Mesh(this.geo.torchFlame, this.materials.emberFlame);
          flame.position.set(tx, 2.5, bz);
          group.add(flame);
          chunk.torches.push(flame);
        });
      }
      return;
    }

    // 3. Lava Kingdom (Molten collapsed lanes & scorched obsidian)
    if (biome === 'LAVA_KINGDOM') {
      const frontFloor = new THREE.Mesh(
        new THREE.BoxGeometry(TRACK_WIDTH, 0.8, CHUNK_LENGTH * 0.5),
        this.materials.scorchedStone
      );
      frontFloor.position.set(0, -0.4, -CHUNK_LENGTH * 0.25);
      frontFloor.receiveShadow = true;
      group.add(frontFloor);

      const collapsedLane = Math.floor(Math.random() * 3);
      for (let l = 0; l < 3; l++) {
        if (l === collapsedLane) {
          const pitMarker = new THREE.Group();
          pitMarker.position.set(LANE_POSITIONS[l], 0, -CHUNK_LENGTH * 0.75);
          group.add(pitMarker);
          chunk.obstacles.push({
            id: this.nextObstacleId++,
            type: 'COLLAPSED_LANE',
            mesh: pitMarker,
            lane: l,
            worldZ: chunk.zStart - CHUNK_LENGTH * 0.75,
            halfWidth: LANE_WIDTH * 0.42,
            minY: -10,
            maxY: 0.15,
            halfDepth: CHUNK_LENGTH * 0.23,
            lethal: true,
            isPit: true,
            pitLane: l,
            hitProcessed: false,
            nearMissAwarded: true,
            oscPhase: 0,
            oscSpeed: 0,
            moveSpeedZ: 0,
          });
          continue;
        }
        const laneDeck = new THREE.Mesh(this.geo.laneFloor, this.materials.scorchedStone);
        laneDeck.position.set(LANE_POSITIONS[l], -0.4, -CHUNK_LENGTH * 0.75);
        laneDeck.receiveShadow = true;
        group.add(laneDeck);
      }

      [-TRACK_WIDTH / 2 - 0.35, TRACK_WIDTH / 2 + 0.35].forEach((cx) => {
        const post = new THREE.Mesh(this.geo.torchPost, this.materials.darkStone);
        post.position.set(cx, 0.9, -6);
        group.add(post);
        const flame = new THREE.Mesh(this.geo.torchFlame, this.materials.emberFlame);
        flame.position.set(cx, 2.0, -6);
        group.add(flame);
        chunk.torches.push(flame);
      });
      return;
    }

    // 4. Waterfall Cliffs (Wooden bridge / slippery wet stone viaducts)
    if (biome === 'WATERFALL_CLIFFS') {
      if (isCollapsingBridge || hasPit) {
        const numPlanks = 14;
        const spacing = CHUNK_LENGTH / numPlanks;
        for (let i = 0; i < numPlanks; i++) {
          const localZ = -i * spacing - spacing * 0.5;
          const inGap = Math.abs(localZ - pitCenterLocalZ) < pitHalfDepth;
          if (inGap && !isCollapsingBridge) continue;

          const plank = new THREE.Mesh(this.geo.bridgeDeck, this.materials.woodPlank);
          plank.position.set(0, -0.18, localZ);
          plank.receiveShadow = true;
          plank.castShadow = true;
          group.add(plank);

          if (inGap && isCollapsingBridge) {
            chunk.collapsingPlanks.push(plank);
          }
        }

        [-TRACK_WIDTH / 2 + 0.15, TRACK_WIDTH / 2 - 0.15].forEach((rx) => {
          const ropeTop = new THREE.Mesh(this.geo.bridgeRope, this.materials.rope);
          ropeTop.position.set(rx, 1.05, -CHUNK_LENGTH / 2);
          group.add(ropeTop);
          for (let p = 0; p < 4; p++) {
            const post = new THREE.Mesh(this.geo.bridgeRailPost, this.materials.bark);
            post.position.set(rx, 0.55, -p * 6 - 3);
            group.add(post);
          }
        });
      } else {
        const floor = new THREE.Mesh(this.geo.stoneFloor, this.materials.wetStone);
        floor.position.set(0, -0.4, -CHUNK_LENGTH / 2);
        floor.receiveShadow = true;
        group.add(floor);
      }
      this.addWaterfalls(group, chunk);
      return;
    }

    // 5. Dark Temple & Ancient Jungle Temple
    const deckMat =
      biome === 'DARK_TEMPLE' ? this.materials.tunnelRoad : this.materials.stoneRoad;

    if (hasPit) {
      const frontLen = Math.abs(pitCenterLocalZ) - pitHalfDepth;
      const backLen = CHUNK_LENGTH - (Math.abs(pitCenterLocalZ) + pitHalfDepth);

      const frontDeck = new THREE.Mesh(
        new THREE.BoxGeometry(TRACK_WIDTH, 0.8, frontLen),
        deckMat
      );
      frontDeck.position.set(0, -0.4, -frontLen / 2);
      frontDeck.receiveShadow = true;
      group.add(frontDeck);

      const backDeck = new THREE.Mesh(
        new THREE.BoxGeometry(TRACK_WIDTH, 0.8, backLen),
        deckMat
      );
      backDeck.position.set(0, -0.4, -CHUNK_LENGTH + backLen / 2);
      backDeck.receiveShadow = true;
      group.add(backDeck);
    } else {
      const floor = new THREE.Mesh(this.geo.stoneFloor, deckMat);
      floor.position.set(0, -0.4, -CHUNK_LENGTH / 2);
      floor.receiveShadow = true;
      group.add(floor);
    }

    [-TRACK_WIDTH / 2 - 0.32, TRACK_WIDTH / 2 + 0.32].forEach((cx) => {
      const curb = new THREE.Mesh(this.geo.stoneCurb, this.materials.mossStone);
      curb.position.set(cx, 0.25, -CHUNK_LENGTH / 2);
      curb.receiveShadow = true;
      curb.castShadow = true;
      group.add(curb);
    });

    if (biome === 'DARK_TEMPLE') {
      [-TRACK_WIDTH / 2 - 0.7, TRACK_WIDTH / 2 + 0.7].forEach((wx) => {
        const wall = new THREE.Mesh(this.geo.tunnelWall, this.materials.templeWall);
        wall.position.set(wx, 2.7, -CHUNK_LENGTH / 2);
        wall.receiveShadow = true;
        group.add(wall);
      });
      const roof = new THREE.Mesh(this.geo.tunnelRoof, this.materials.darkStone);
      roof.position.set(0, 5.9, -CHUNK_LENGTH / 2);
      group.add(roof);

      for (let t = 0; t < 2; t++) {
        const tz = -t * 12 - 6;
        [-TRACK_WIDTH / 2 + 0.15, TRACK_WIDTH / 2 - 0.15].forEach((tx) => {
          const post = new THREE.Mesh(this.geo.torchPost, this.materials.bronzeMetal);
          post.position.set(tx, 1.35, tz);
          group.add(post);

          const flame = new THREE.Mesh(this.geo.torchFlame, this.materials.emberFlame);
          flame.position.set(tx, 2.45, tz);
          group.add(flame);
          chunk.torches.push(flame);
        });
      }
    } else {
      // JUNGLE_TEMPLE
      [-TRACK_WIDTH / 2 - 0.55, TRACK_WIDTH / 2 + 0.55].forEach((px) => {
        for (let i = 0; i < 2; i++) {
          const pz = -i * 12 - 5;
          const col = new THREE.Mesh(this.geo.tunnelArch, this.materials.templeWall);
          col.scale.set(0.75, 0.72, 0.75);
          col.position.set(px, 1.9, pz);
          col.castShadow = true;
          group.add(col);

          if (i === 0) {
            const torch = new THREE.Mesh(this.geo.torchFlame, this.materials.emberFlame);
            torch.position.set(px, 4.05, pz);
            group.add(torch);
            chunk.torches.push(torch);
          }
        }
      });
      this.addFlankTrees(group, 7.2, 4);
    }
  }

  private addWaterfalls(group: THREE.Group, chunk: TrackChunk): void {
    [-13.5, 13.5].forEach((cx) => {
      const cliff = new THREE.Mesh(this.geo.cliffWall, this.materials.darkStone);
      cliff.position.set(cx, 4.0, -CHUNK_LENGTH / 2);
      group.add(cliff);
    });
    [-9.8, 9.8].forEach((wx, idx) => {
      const wf = new THREE.Mesh(this.geo.waterfallPlane, this.materials.waterfall);
      wf.position.set(wx, 3.0, -CHUNK_LENGTH / 2);
      wf.rotation.y = idx === 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(wf);
      chunk.waterfalls.push(wf);
    });
    this.addFlankTrees(group, 6.2, 2);
  }

  private addFlankTrees(group: THREE.Group, minOffsetX: number, countPerSide: number): void {
    [-1, 1].forEach((side) => {
      for (let i = 0; i < countPerSide; i++) {
        const tx = side * (minOffsetX + Math.random() * 6.5);
        const tz = -Math.random() * CHUNK_LENGTH;
        const tree = new THREE.Group();
        tree.position.set(tx, -1.8, tz);
        tree.scale.setScalar(0.8 + Math.random() * 0.5);

        const trunk = new THREE.Mesh(this.geo.treeTrunk, this.materials.bark);
        trunk.position.y = 3.75;
        tree.add(trunk);

        const c1 = new THREE.Mesh(this.geo.treeCanopy1, this.materials.foliageDark);
        c1.position.y = 6.8;
        tree.add(c1);

        const c2 = new THREE.Mesh(this.geo.treeCanopy2, this.materials.foliageLight);
        c2.position.y = 8.4;
        tree.add(c2);

        group.add(tree);
      }
    });
  }

  private populateObstacles(
    chunk: TrackChunk,
    difficulty: number,
    hasPit: boolean,
    pitCenterLocalZ: number,
    pitHalfDepth: number
  ): void {
    if (chunk.special === 'ZIPLINE') {
      for (const lz of [-8, -16]) {
        const lane = Math.floor(Math.random() * 3);
        const obs = this.acquireObstacle('ZIPLINE_HAZARD', lane, chunk.zStart + lz, lz);
        chunk.group.add(obs.mesh);
        chunk.obstacles.push(obs);
        if (difficulty > 0.25) {
          const lane2 = (lane + 1) % 3;
          const obs2 = this.acquireObstacle('ZIPLINE_HAZARD', lane2, chunk.zStart + lz, lz);
          chunk.group.add(obs2.mesh);
          chunk.obstacles.push(obs2);
        }
      }
      return;
    }

    if (chunk.special === 'MINECART') {
      // Minecart rail barriers + low timber beams to duck inside the cart!
      const lane = Math.floor(Math.random() * 3);
      const obs1 = this.acquireObstacle('MINECART_BARRIER', lane, chunk.zStart - 7, -7);
      chunk.group.add(obs1.mesh);
      chunk.obstacles.push(obs1);

      const arch = this.acquireObstacle('LOW_ARCH', 1, chunk.zStart - 17, -17);
      chunk.group.add(arch.mesh);
      chunk.obstacles.push(arch);
      return;
    }

    if (chunk.biome === 'LAVA_KINGDOM') {
      const obsType: ObstacleType =
        Math.random() > 0.45 ? 'FIRE_STATUE' : 'FALLING_PILLAR';
      const lane = Math.floor(Math.random() * 3);
      const obs = this.acquireObstacle(obsType, lane, chunk.zStart - 6, -6);
      chunk.group.add(obs.mesh);
      chunk.obstacles.push(obs);
      return;
    }

    if (hasPit) {
      const pitType: ObstacleType =
        chunk.collapsingPlanks.length > 0
          ? 'COLLAPSING_BRIDGE'
          : chunk.biome === 'WATERFALL_CLIFFS'
            ? 'BROKEN_BRIDGE'
            : 'DEEP_HOLE';
      const pitMarker = new THREE.Group();
      pitMarker.position.set(0, 0, pitCenterLocalZ);
      chunk.group.add(pitMarker);

      chunk.obstacles.push({
        id: this.nextObstacleId++,
        type: pitType,
        mesh: pitMarker,
        lane: -1,
        worldZ: chunk.zStart + pitCenterLocalZ,
        halfWidth: TRACK_WIDTH * 0.5,
        minY: -10,
        maxY: 0.15,
        halfDepth: pitHalfDepth - 0.35,
        lethal: true,
        isPit: true,
        hitProcessed: false,
        nearMissAwarded: true,
        oscPhase: 0,
        oscSpeed: 0,
        moveSpeedZ: 0,
      });
    }

    // Over-Under Combo Trap
    if (!hasPit && Math.random() < 0.25 + difficulty * 0.18) {
      const lane = Math.floor(Math.random() * 3);
      const jumpObs = this.acquireObstacle(
        Math.random() > 0.5 ? 'FALLEN_PILLAR' : 'SPINNING_SPIKES',
        lane,
        chunk.zStart - 6,
        -6
      );
      chunk.group.add(jumpObs.mesh);
      chunk.obstacles.push(jumpObs);

      const slideObs = this.acquireObstacle('LOW_ARCH', 1, chunk.zStart - 16, -16);
      chunk.group.add(slideObs.mesh);
      chunk.obstacles.push(slideObs);
      return;
    }

    const slots = hasPit ? [-4.2] : [-6.5, -17.5];
    for (const localZ of slots) {
      if (Math.random() > 0.78 + difficulty * 0.18) continue;

      const lane = Math.floor(Math.random() * 3);
      const type = this.pickObstacleType(chunk.biome, difficulty);
      const obs = this.acquireObstacle(type, lane, chunk.zStart + localZ, localZ);
      chunk.group.add(obs.mesh);
      chunk.obstacles.push(obs);

      if (
        difficulty > 0.22 &&
        Math.random() < 0.42 &&
        type !== 'MOVING_BLADE' &&
        type !== 'SWINGING_AXE' &&
        type !== 'MOVING_WALL' &&
        type !== 'LOW_ARCH' &&
        type !== 'SAW_WHEEL' &&
        type !== 'FIRE_STATUE'
      ) {
        const secondLane = (lane + 1 + Math.floor(Math.random() * 2)) % 3;
        const secondType: ObstacleType =
          Math.random() > 0.5 ? 'WOODEN_BARRIER' : 'SPINNING_SPIKES';
        const obs2 = this.acquireObstacle(
          secondType,
          secondLane,
          chunk.zStart + localZ,
          localZ
        );
        chunk.group.add(obs2.mesh);
        chunk.obstacles.push(obs2);
      }
    }
  }

  private pickObstacleType(biome: BiomeType, difficulty: number): ObstacleType {
    if (biome === 'DARK_TEMPLE') {
      const pool: ObstacleType[] = [
        'SWINGING_AXE',
        'MOVING_WALL',
        'SAW_WHEEL',
        'SPINNING_SPIKES',
        'LOW_ARCH',
      ];
      return pool[Math.floor(Math.random() * pool.length)];
    }
    if (biome === 'UNDERGROUND_MINE') {
      const pool: ObstacleType[] = [
        'MINECART_BARRIER',
        'FALLING_PILLAR',
        'ROLLING_BOULDER',
        'LOW_ARCH',
      ];
      return pool[Math.floor(Math.random() * pool.length)];
    }
    const pool: ObstacleType[] = [
      'FALLEN_PILLAR',
      'WOODEN_BARRIER',
      'LOW_ARCH',
      'SPIKED_LOG',
      'HANGING_CAGE',
    ];
    if (biome !== 'WATERFALL_CLIFFS') {
      pool.push('FIRE_TRAP', 'FIRE_STATUE');
    }
    if (difficulty > 0.12) {
      pool.push('ROLLING_BOULDER', 'FALLING_PILLAR');
    }
    if (difficulty > 0.22) {
      pool.push('MOVING_BLADE', 'SWINGING_AXE');
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  private acquireObstacle(
    type: ObstacleType,
    lane: number,
    worldZ: number,
    localZ: number
  ): ObstacleInstance {
    const pool = this.obstaclePool.get(type);
    let mesh = pool?.pop();
    if (!mesh) {
      mesh = this.buildObstacleMesh(type);
    }

    const isFullWidth =
      type === 'LOW_ARCH' ||
      type === 'MOVING_BLADE' ||
      type === 'SAW_WHEEL' ||
      type === 'SWINGING_AXE' ||
      type === 'MOVING_WALL';
    const xPos = isFullWidth ? 0 : LANE_POSITIONS[lane];
    mesh.position.set(xPos, 0, localZ);
    mesh.visible = true;

    let halfWidth = 0.92;
    let minY = 0;
    let maxY = 1.15;
    let halfDepth = 0.55;
    let moveSpeedZ = 0;
    let oscSpeed = 0;

    switch (type) {
      case 'FALLEN_PILLAR':
      case 'MINECART_BARRIER':
        maxY = 1.05;
        halfDepth = 0.55;
        break;
      case 'WOODEN_BARRIER':
        maxY = 1.02;
        halfDepth = 0.35;
        break;
      case 'SPIKED_LOG':
      case 'SPINNING_SPIKES':
        maxY = 1.16;
        halfDepth = 0.58;
        moveSpeedZ = type === 'SPIKED_LOG' ? 3.6 : 0;
        break;
      case 'LOW_ARCH':
        halfWidth = TRACK_WIDTH * 0.48;
        minY = 0.95;
        maxY = 3.2;
        halfDepth = 0.55;
        break;
      case 'HANGING_CAGE':
        halfWidth = 0.9;
        minY = 0.95;
        maxY = 3.0;
        halfDepth = 0.65;
        break;
      case 'FALLING_PILLAR':
        halfWidth = 0.85;
        minY = 0;
        maxY = 2.9;
        halfDepth = 0.6;
        break;
      case 'FIRE_TRAP':
        maxY = 1.45;
        halfDepth = 0.78;
        break;
      case 'FIRE_STATUE':
        halfWidth = 1.1;
        minY = 0.3;
        maxY = 1.65;
        halfDepth = 0.65;
        break;
      case 'ROLLING_BOULDER':
        maxY = 1.85;
        halfDepth = 0.95;
        moveSpeedZ = 7.4;
        break;
      case 'MOVING_BLADE':
        halfWidth = 0.95;
        minY = 0.05;
        maxY = 1.85;
        halfDepth = 0.35;
        oscSpeed = 2.5;
        break;
      case 'SAW_WHEEL':
        halfWidth = 0.45;
        minY = 0.0;
        maxY = 1.35;
        halfDepth = 0.95;
        oscSpeed = 2.8;
        break;
      case 'SWINGING_AXE':
        halfWidth = 0.85;
        minY = 0.25;
        maxY = 2.1;
        halfDepth = 0.4;
        oscSpeed = 2.4;
        break;
      case 'MOVING_WALL':
        halfWidth = 1.15;
        minY = 0;
        maxY = 2.5;
        halfDepth = 0.5;
        oscSpeed = 2.0;
        break;
      case 'ZIPLINE_HAZARD':
        halfWidth = 0.85;
        minY = 1.75;
        maxY = 4.2;
        halfDepth = 0.65;
        break;
      default:
        break;
    }

    const flameMesh = mesh.userData.flameMesh as THREE.Mesh | undefined;
    const boulderMesh = mesh.userData.boulderMesh as THREE.Mesh | undefined;
    const bladeMesh = mesh.userData.bladeMesh as THREE.Group | undefined;
    const axePivot = mesh.userData.axePivot as THREE.Group | undefined;
    const wallMesh = mesh.userData.wallMesh as THREE.Mesh | undefined;
    const fallingMesh = mesh.userData.fallingMesh as THREE.Group | undefined;

    if (fallingMesh) {
      fallingMesh.position.y = 7.5; // Starts high above before dropping!
    }

    return {
      id: this.nextObstacleId++,
      type,
      mesh,
      lane: isFullWidth ? -1 : lane,
      worldZ,
      halfWidth,
      minY,
      maxY,
      halfDepth,
      lethal: true,
      isPit: false,
      hitProcessed: false,
      nearMissAwarded: false,
      oscPhase: Math.random() * Math.PI * 2,
      oscSpeed,
      moveSpeedZ,
      dropProgress: 0,
      flameMesh,
      boulderMesh,
      bladeMesh,
      axePivot,
      wallMesh,
      fallingMesh,
    };
  }

  private buildObstacleMesh(type: ObstacleType): THREE.Group {
    const g = new THREE.Group();

    if (type === 'FALLEN_PILLAR' || type === 'MINECART_BARRIER') {
      const mat = type === 'MINECART_BARRIER' ? this.materials.woodPlank : this.materials.templeWall;
      const body = new THREE.Mesh(this.geo.pillarBody, mat);
      body.position.set(0, 0.5, 0);
      body.castShadow = true;
      g.add(body);

      [-1.08, 1.08].forEach((x) => {
        const cap = new THREE.Mesh(
          this.geo.pillarCap,
          type === 'MINECART_BARRIER' ? this.materials.warningRune : this.materials.mossStone
        );
        cap.position.set(x, 0.52, 0);
        g.add(cap);
      });
    } else if (type === 'WOODEN_BARRIER') {
      [-0.95, 0.95].forEach((x) => {
        const post = new THREE.Mesh(this.geo.woodPost, this.materials.bark);
        post.position.set(x, 0.55, 0);
        g.add(post);
      });
      [0.45, 0.85].forEach((y) => {
        const rail = new THREE.Mesh(this.geo.woodLog, this.materials.woodPlank);
        rail.position.set(0, y, 0);
        g.add(rail);
      });
    } else if (type === 'SPIKED_LOG' || type === 'SPINNING_SPIKES') {
      const logGroup = new THREE.Group();
      logGroup.position.set(0, 0.56, 0);
      const logBody = new THREE.Mesh(
        this.geo.spikedLogBody,
        type === 'SPINNING_SPIKES' ? this.materials.railIron : this.materials.bark
      );
      logBody.castShadow = true;
      logGroup.add(logBody);

      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        [-0.65, 0, 0.65].forEach((sx) => {
          const spike = new THREE.Mesh(this.geo.spikeCone, this.materials.bladeSteel);
          spike.position.set(sx, Math.cos(angle) * 0.55, Math.sin(angle) * 0.55);
          spike.rotation.x = angle;
          logGroup.add(spike);
        });
      }
      g.add(logGroup);
      g.userData.boulderMesh = logGroup as unknown as THREE.Mesh;
    } else if (type === 'FALLING_PILLAR') {
      const targetRing = new THREE.Mesh(
        this.geo.grateBox,
        this.materials.warningRune
      );
      targetRing.scale.set(0.65, 0.4, 0.65);
      targetRing.position.set(0, 0.04, 0);
      g.add(targetRing);

      const fallGroup = new THREE.Group();
      fallGroup.position.set(0, 7.5, 0);
      const col = new THREE.Mesh(this.geo.verticalPillar, this.materials.scorchedStone);
      col.position.set(0, 1.6, 0);
      col.castShadow = true;
      fallGroup.add(col);
      g.add(fallGroup);
      g.userData.fallingMesh = fallGroup;
    } else if (type === 'LOW_ARCH') {
      [-TRACK_WIDTH / 2 + 0.15, TRACK_WIDTH / 2 - 0.15].forEach((x) => {
        const p = new THREE.Mesh(this.geo.archPillar, this.materials.templeWall);
        p.position.set(x, 1.375, 0);
        g.add(p);
      });
      const beam = new THREE.Mesh(this.geo.archBeam, this.materials.mossStone);
      beam.position.set(0, 1.85, 0);
      g.add(beam);

      const rune = new THREE.Mesh(this.geo.archWarning, this.materials.warningRune);
      rune.position.set(0, 1.24, 0);
      g.add(rune);
    } else if (type === 'HANGING_CAGE') {
      const rope = new THREE.Mesh(this.geo.woodPost, this.materials.rope);
      rope.scale.set(0.4, 2.5, 0.4);
      rope.position.set(0, 3.8, 0);
      g.add(rope);

      const cage = new THREE.Mesh(this.geo.ziplineHazardCage, this.materials.bronzeMetal);
      cage.scale.set(1.25, 1.25, 1.25);
      cage.position.set(0, 1.85, 0);
      g.add(cage);
    } else if (type === 'FIRE_TRAP') {
      const grate = new THREE.Mesh(this.geo.grateBox, this.materials.bronzeMetal);
      grate.position.set(0, 0.08, 0);
      g.add(grate);

      const flame = new THREE.Mesh(this.geo.flameCone, this.materials.emberFlame);
      flame.position.set(0, 1.05, 0);
      g.add(flame);
      g.userData.flameMesh = flame;
    } else if (type === 'FIRE_STATUE') {
      const base = new THREE.Mesh(this.geo.statueBody, this.materials.scorchedStone);
      base.position.set(0, 1.05, 0);
      g.add(base);

      const idolHead = new THREE.Mesh(this.geo.statueHead, this.materials.bronzeMetal);
      idolHead.position.set(0, 2.35, 0);
      g.add(idolHead);

      const jet = new THREE.Mesh(this.geo.fireJet, this.materials.emberFlame);
      jet.position.set(0, 1.15, 0.65);
      jet.rotation.y = Math.PI / 2;
      g.add(jet);
      g.userData.flameMesh = jet;
    } else if (type === 'ROLLING_BOULDER') {
      const boulder = new THREE.Mesh(this.geo.boulderSphere, this.materials.mossStone);
      boulder.position.set(0, 1.02, 0);
      boulder.castShadow = true;
      g.add(boulder);
      g.userData.boulderMesh = boulder;
    } else if (type === 'MOVING_BLADE') {
      const rail = new THREE.Mesh(this.geo.bladeBeam, this.materials.darkStone);
      rail.position.set(0, 2.75, 0);
      g.add(rail);

      const bladeGroup = new THREE.Group();
      bladeGroup.position.set(0, 1.05, 0);
      const disc = new THREE.Mesh(this.geo.bladeDisc, this.materials.bladeSteel);
      bladeGroup.add(disc);
      g.add(bladeGroup);
      g.userData.bladeMesh = bladeGroup;
    } else if (type === 'SWINGING_AXE') {
      const beam = new THREE.Mesh(this.geo.bladeBeam, this.materials.darkStone);
      beam.position.set(0, 4.1, 0);
      g.add(beam);

      const pivot = new THREE.Group();
      pivot.position.set(0, 4.0, 0);
      const rod = new THREE.Mesh(this.geo.axeRod, this.materials.bronzeMetal);
      rod.position.set(0, -1.65, 0);
      pivot.add(rod);

      const head = new THREE.Mesh(this.geo.axeHead, this.materials.bladeSteel);
      head.position.set(0, -3.1, 0);
      head.castShadow = true;
      pivot.add(head);

      g.add(pivot);
      g.userData.axePivot = pivot;
    } else if (type === 'MOVING_WALL') {
      const wall = new THREE.Mesh(this.geo.movingWall, this.materials.templeWall);
      wall.position.set(0, 1.25, 0);
      wall.castShadow = true;
      g.add(wall);
      g.userData.wallMesh = wall;
    } else if (type === 'SAW_WHEEL') {
      const sawGroup = new THREE.Group();
      sawGroup.position.set(0, 0.55, 0);
      const wheel = new THREE.Mesh(this.geo.sawWheel, this.materials.bladeSteel);
      sawGroup.add(wheel);
      g.add(sawGroup);
      g.userData.bladeMesh = sawGroup;
    } else if (type === 'ZIPLINE_HAZARD') {
      const hanger = new THREE.Mesh(this.geo.woodPost, this.materials.bronzeMetal);
      hanger.scale.set(0.5, 1.5, 0.5);
      hanger.position.set(0, 3.85, 0);
      g.add(hanger);

      const cage = new THREE.Mesh(this.geo.ziplineHazardCage, this.materials.emberFlame);
      cage.position.set(0, 2.85, 0);
      g.add(cage);
      g.userData.flameMesh = cage;
    }

    return g;
  }

  private populateCollectibles(
    chunk: TrackChunk,
    safeMode: boolean,
    hasPit: boolean,
    pitCenterLocalZ: number
  ): void {
    const lane = Math.floor(Math.random() * 3);
    const laneX = LANE_POSITIONS[lane];

    if (chunk.special === 'ZIPLINE') {
      for (let i = 0; i < 6; i++) {
        const lz = -3.5 - i * 3.2;
        const safeLane =
          chunk.obstacles.find((o) => Math.abs(o.mesh.position.z - lz) < 2.2)?.lane === lane
            ? (lane + 1) % 3
            : lane;
        if (i === 3) {
          this.spawnGem(chunk, LANE_POSITIONS[safeLane], 2.8, lz);
        } else {
          this.spawnCoin(chunk, LANE_POSITIONS[safeLane], 2.8, lz);
        }
      }
      return;
    }

    if (hasPit) {
      for (let i = -2; i <= 2; i++) {
        const localZ = pitCenterLocalZ + i * 1.4;
        const arcY = 0.8 + (1 - (i * i) / 6.2) * 1.45;
        this.spawnCoin(chunk, laneX, arcY, localZ);
      }
      return;
    }

    const count = 4;
    for (let i = 0; i < count; i++) {
      const localZ = -4 - i * 2.2;
      const blocked = chunk.obstacles.some(
        (o) =>
          (o.lane === lane || o.lane === -1) &&
          Math.abs(o.mesh.position.z - localZ) < 1.8 &&
          o.type !== 'LOW_ARCH'
      );
      const y = blocked ? 1.85 : 0.72;
      this.spawnCoin(chunk, laneX, y, localZ);
    }

    if (safeMode) return;

    if (Math.random() < 0.42) {
      const gemLane = (lane + 1) % 3;
      this.spawnGem(chunk, LANE_POSITIONS[gemLane], 0.85, -14.5);
    }

    if (Math.random() < 0.28) {
      const puLane = (lane + 2) % 3;
      const types: PowerUpType[] = [
        'MAGNET',
        'SHIELD',
        'SPEED',
        'SUPER_JUMP',
        'GEM_MULTIPLIER',
      ];
      const puType = types[Math.floor(Math.random() * types.length)];
      this.spawnPowerUp(chunk, puType, LANE_POSITIONS[puLane], 1.0, -19.5);
    }
  }

  private spawnCoin(chunk: TrackChunk, x: number, y: number, localZ: number): void {
    let mesh = this.coinPool.pop();
    if (!mesh) {
      mesh = new THREE.Group();
      const disc = new THREE.Mesh(this.geo.coinDisc, this.materials.goldCoin);
      const rim = new THREE.Mesh(this.geo.coinRim, this.materials.goldCoin);
      mesh.add(disc, rim);
    }
    mesh.position.set(x, y, localZ);
    mesh.visible = true;
    chunk.group.add(mesh);

    chunk.collectibles.push({
      kind: 'COIN',
      mesh,
      worldX: x,
      worldY: y,
      worldZ: chunk.zStart + localZ,
      collected: false,
      magnetized: false,
    });
  }

  private spawnGem(chunk: TrackChunk, x: number, y: number, localZ: number): void {
    let mesh = this.gemPool.pop();
    if (!mesh) {
      mesh = new THREE.Group();
      const gem = new THREE.Mesh(this.geo.gemGeo, this.materials.emeraldGem);
      gem.scale.set(0.95, 1.35, 0.95);
      mesh.add(gem);
    }
    mesh.position.set(x, y, localZ);
    mesh.visible = true;
    chunk.group.add(mesh);

    chunk.collectibles.push({
      kind: 'GEM',
      mesh,
      worldX: x,
      worldY: y,
      worldZ: chunk.zStart + localZ,
      collected: false,
      magnetized: false,
    });
  }

  private spawnPowerUp(
    chunk: TrackChunk,
    type: PowerUpType,
    x: number,
    y: number,
    localZ: number
  ): void {
    const pool = this.powerUpPools.get(type)!;
    let mesh = pool.pop();
    if (!mesh) {
      mesh = new THREE.Group();
      const mat = this.powerUpMaterials.get(type)!;
      const core = new THREE.Mesh(this.geo.powerUpCore, mat);
      const ring = new THREE.Mesh(this.geo.powerUpRing, mat);
      mesh.add(core, ring);
    }
    mesh.position.set(x, y, localZ);
    mesh.visible = true;
    chunk.group.add(mesh);

    chunk.collectibles.push({
      kind: 'POWERUP',
      powerUpType: type,
      mesh,
      worldX: x,
      worldY: y,
      worldZ: chunk.zStart + localZ,
      collected: false,
      magnetized: false,
    });
  }

  public recycleChunk(chunk: TrackChunk): void {
    for (const obs of chunk.obstacles) {
      if (!obs.isPit) {
        obs.mesh.visible = false;
        chunk.group.remove(obs.mesh);
        if (!this.obstaclePool.has(obs.type)) {
          this.obstaclePool.set(obs.type, []);
        }
        this.obstaclePool.get(obs.type)!.push(obs.mesh);
      }
    }

    for (const col of chunk.collectibles) {
      col.mesh.visible = false;
      chunk.group.remove(col.mesh);
      if (col.kind === 'COIN') {
        this.coinPool.push(col.mesh);
      } else if (col.kind === 'GEM') {
        this.gemPool.push(col.mesh);
      } else if (col.powerUpType) {
        this.powerUpPools.get(col.powerUpType)?.push(col.mesh);
      }
    }

    chunk.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        const isShared = Object.values(this.geo).includes(m.geometry as never);
        if (!isShared) {
          m.geometry.dispose();
        }
      }
    });
  }

  public resetSequence(): void {
    this.chunkCounter = 0;
  }

  public dispose(): void {
    Object.values(this.geo).forEach((g) => g.dispose());
    this.powerUpMaterials.forEach((m) => m.dispose());
  }
}

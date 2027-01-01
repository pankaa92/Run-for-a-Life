import * as THREE from 'three';
import {
  ActivePowerUp,
  BiomeType,
  CharacterId,
  GamePhase,
  GameSettings,
  GraphicsSettings,
  HudSnapshot,
  PowerUpType,
  SpecialSectionType,
  UpgradeLevels,
} from '../types/game';
import { AudioEngine } from './audio';
import {
  BASE_SPEED,
  BIOME_CONFIG,
  CHARACTERS,
  CHUNKS_AHEAD,
  CHUNKS_BEHIND,
  CHUNK_LENGTH,
  GRAVITY,
  JUMP_VELOCITY,
  LANE_POSITIONS,
  LANE_SWITCH_SPEED,
  MAX_SPEED,
  PLAYER_COLLISION_RADIUS,
  PLAYER_SLIDE_HEIGHT,
  PLAYER_STAND_HEIGHT,
  POWERUP_METADATA,
  POWER_METER_COINS_REQUIRED,
  SLIDE_DURATION,
  SPEED_ACCEL_PER_SEC,
  SUPER_JUMP_VELOCITY,
  getUpgradedDuration,
} from './constants';
import {
  applyGraphicsToMaterials,
  createMaterialLibrary,
  disposeMaterialLibrary,
  MaterialLibrary,
} from './materials';
import { EffectsManager } from './graphics/EffectsManager';
import { EnvironmentBuilder, ObstacleInstance, TrackChunk } from './models/EnvironmentBuilder';
import { PlayerCharacter } from './models/PlayerCharacter';
import { TempleMonster } from './models/TempleMonster';
import {
  createProceduralTextures,
  disposeProceduralTextures,
  ProceduralTextures,
} from './textures';

interface BurstParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onGameOver: (snapshot: HudSnapshot) => void;
  onLoadProgress?: (percent: number, stage: string) => void;
  onReady: () => void;
  onWebGLError: (reason: string) => void;
}

const _camTargetPos = new THREE.Vector3();
const _camLookAt = new THREE.Vector3();
const _targetBgColor = new THREE.Color();
const _targetFogColor = new THREE.Color();

function yieldFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class GameEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: EngineCallbacks;
  public readonly audio: AudioEngine;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private dirLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private effects!: EffectsManager;
  private isSoftwareGl = false;

  private textures!: ProceduralTextures;
  private materials!: MaterialLibrary;
  private envBuilder!: EnvironmentBuilder;
  private player!: PlayerCharacter;
  private monster!: TempleMonster;

  private chunks: TrackChunk[] = [];
  private nextChunkZ = 12;

  private particleGeo!: THREE.OctahedronGeometry;
  private particlePool: THREE.Mesh[] = [];
  private activeParticles: BurstParticle[] = [];

  private frameId = 0;
  private clock = new THREE.Clock();
  private phase: GamePhase = 'MENU';
  private settings: GameSettings;
  private graphicsSettings: GraphicsSettings;
  private characterId: CharacterId;
  private upgrades: UpgradeLevels;
  private disposed = false;

  // Player Physics State
  private targetLane = 1;
  private playerX = 0;
  private playerY = 0;
  private playerZ = 0;
  private vy = 0;
  private isGrounded = true;
  private onZipline = false;
  private inMinecart = false;
  private activeSpecialTracker: SpecialSectionType = 'NONE';
  private slideTimer = 0;
  private jumpBufferTimer = 0;
  private slideBufferTimer = 0;
  private speed = BASE_SPEED;
  private distance = 0;
  private score = 0;
  private coins = 0;
  private gems = 0;
  private powerMeterCoins = 0;
  private monsterThreat = 0.24;
  private invulnTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private cameraTurnYaw = 0;
  private gameOverTimer = 0;
  private deathMode: 'COLLISION' | 'PIT' = 'COLLISION';
  private deathReason = '';
  private revivesUsed = 0;

  // Run telemetry for Missions & Near-Misses
  private nearMissCount = 0;
  private nearMissBanner: string | null = null;
  private nearMissBannerTimer = 0;
  private skillsUsedInRun = 0;
  private specialSectionsInRun = 0;

  private activePowerUps: Map<PowerUpType, { remaining: number; duration: number }> = new Map();
  private hudEmitTimer = 0;

  constructor(
    container: HTMLElement,
    settings: GameSettings,
    graphicsSettings: GraphicsSettings,
    characterId: CharacterId,
    upgrades: UpgradeLevels,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.settings = settings;
    this.graphicsSettings = { ...graphicsSettings };
    this.characterId = characterId;
    this.upgrades = upgrades;
    this.callbacks = callbacks;
    this.audio = new AudioEngine();
    this.audio.applySettings(settings);

    void this.initAsync();
  }

  private async initAsync(): Promise<void> {
    this.callbacks.onLoadProgress?.(12, 'Initializing 3D renderer...');

    const testCanvas = document.createElement('canvas');
    const probe = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!probe) {
      this.callbacks.onWebGLError(
        'WebGL is unavailable in this browser or hardware acceleration is disabled.'
      );
      return;
    }
    probe.getExtension('WEBGL_lose_context')?.loseContext();

    this.isSoftwareGl = detectSoftwareWebGL();

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      this.callbacks.onWebGLError('Unable to initialize WebGL renderer.');
      return;
    }

    if (this.disposed) return;

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
    this.container.appendChild(canvas);

    this.scene = new THREE.Scene();
    const initialBiome = BIOME_CONFIG.JUNGLE_TEMPLE;
    this.scene.background = new THREE.Color(initialBiome.skyHex);
    this.scene.fog = new THREE.FogExp2(initialBiome.fogHex, initialBiome.fogDensity);

    this.camera = new THREE.PerspectiveCamera(
      62,
      Math.max(1, this.container.clientWidth) / Math.max(1, this.container.clientHeight),
      0.1,
      155
    );

    this.callbacks.onLoadProgress?.(28, 'Setting up temple lighting...');
    await yieldFrame();
    if (this.disposed) return;

    this.hemiLight = new THREE.HemisphereLight(0x8be9d0, 0x1a2618, 0.85);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xffdfb3, 2.15);
    this.dirLight.position.set(14, 24, 12);
    this.dirLight.castShadow = !this.isSoftwareGl;
    this.dirLight.shadow.mapSize.width = 1024;
    this.dirLight.shadow.mapSize.height = 1024;
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 75;
    const d = 18;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.02;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 0.72);
    this.rimLight.position.set(-10, 10, -18);
    this.scene.add(this.rimLight);

    this.callbacks.onLoadProgress?.(50, 'Crafting stone & jungle textures...');
    await yieldFrame();
    if (this.disposed) return;

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.materials = createMaterialLibrary(this.textures, this.isSoftwareGl);
    this.effects = new EffectsManager(
      this.scene,
      this.renderer,
      this.camera,
      this.textures,
      this.graphicsSettings,
      this.isSoftwareGl
    );
    applyGraphicsToMaterials(this.materials, this.textures, this.graphicsSettings);
    this.effects.applySettings(
      this.graphicsSettings,
      this.dirLight,
      this.hemiLight,
      this.rimLight
    );
    this.envBuilder = new EnvironmentBuilder(this.materials);

    this.callbacks.onLoadProgress?.(72, 'Rigging explorers & Temple Guardian...');
    await yieldFrame();
    if (this.disposed) return;

    this.player = new PlayerCharacter(this.materials);
    this.player.setCharacter(this.characterId);
    this.scene.add(this.player.group);

    this.monster = new TempleMonster(this.materials);
    this.scene.add(this.monster.group);

    this.particleGeo = new THREE.OctahedronGeometry(0.11, 0);

    this.callbacks.onLoadProgress?.(88, 'Building ancient temple ruins...');
    await yieldFrame();
    if (this.disposed) return;

    this.resetWorld(true);

    this.callbacks.onLoadProgress?.(96, 'Warming up shaders...');
    if (!this.isSoftwareGl) {
      if (typeof this.renderer.compileAsync === 'function') {
        await this.renderer.compileAsync(this.scene, this.camera);
      } else {
        this.renderer.compile(this.scene, this.camera);
      }
    }
    if (this.disposed) return;

    this.effects.render();
    this.callbacks.onLoadProgress?.(100, 'Ready to run!');

    window.addEventListener('resize', this.handleResize);
    this.callbacks.onReady();
    this.clock.start();
    this.scheduleNextTick();
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
  };

  private handleContextRestored = (): void => {
    this.clock.start();
    this.scheduleNextTick();
  };

  private handleResize = (): void => {
    if (!this.renderer || !this.camera || !this.container) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.effects?.resize(w, h);
  };

  public applySettings(settings: GameSettings): void {
    this.settings = settings;
    this.audio.applySettings(settings);
  }

  public applyGraphicsSettings(settings: GraphicsSettings): void {
    this.graphicsSettings = { ...settings };
    if (this.materials && this.textures) {
      applyGraphicsToMaterials(this.materials, this.textures, this.graphicsSettings);
    }
    if (this.effects && this.dirLight && this.hemiLight && this.rimLight) {
      this.effects.applySettings(
        this.graphicsSettings,
        this.dirLight,
        this.hemiLight,
        this.rimLight
      );
    }
  }

  public setCharacterAndUpgrades(characterId: CharacterId, upgrades: UpgradeLevels): void {
    this.characterId = characterId;
    this.upgrades = upgrades;
    this.player?.setCharacter(characterId);
  }

  public setPhase(nextPhase: GamePhase): void {
    this.phase = nextPhase;
    if (nextPhase === 'PLAYING') {
      this.audio.startMusic();
    } else {
      this.audio.stopMusic();
    }
  }

  public startNewRun(): void {
    this.audio.unlock();
    this.resetWorld(false);
    this.phase = 'PLAYING';
    this.audio.startMusic();
    this.emitHud();
  }

  public revivePlayer(): void {
    this.audio.unlock();
    this.revivesUsed++;
    this.player.reset();

    this.playerY = 0;
    this.vy = 0;
    this.isGrounded = true;
    this.onZipline = false;
    this.invulnTimer = 2.6;
    this.monsterThreat = 0.24;
    this.deathReason = '';
    this.cameraTurnYaw = 0;

    // Clear nearby hazards & handle missed turn or pit recovery
    for (const chunk of this.chunks) {
      if (
        (chunk.special === 'TURN_LEFT' || chunk.special === 'TURN_RIGHT') &&
        !chunk.turnCompleted &&
        this.playerZ <= chunk.zStart &&
        this.playerZ >= chunk.zStart - CHUNK_LENGTH
      ) {
        chunk.turnCompleted = true;
        this.playerZ = chunk.zStart - CHUNK_LENGTH + 0.5;
        this.playerX = 0;
        this.targetLane = 1;
      }
      for (const obs of chunk.obstacles) {
        if (Math.abs(obs.worldZ - this.playerZ) < 14 && !obs.isPit) {
          obs.hitProcessed = true;
          obs.mesh.visible = false;
        }
      }
      for (const obs of chunk.obstacles) {
        if (obs.isPit && Math.abs(obs.worldZ - this.playerZ) < obs.halfDepth + 1.8) {
          this.playerZ = obs.worldZ - obs.halfDepth - 2.2;
        }
      }
    }

    this.updateChunkTurnVisibility();
    this.player.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.activatePowerUp('SHIELD');
    this.phase = 'PLAYING';
    this.audio.startMusic();
    this.audio.playPowerUp();
    this.emitHud();
  }

  public activateSignaturePower(): boolean {
    if (this.phase !== 'PLAYING') return false;
    if (this.powerMeterCoins < POWER_METER_COINS_REQUIRED) return false;
    this.powerMeterCoins = 0;
    this.skillsUsedInRun++;
    const sig = CHARACTERS[this.characterId].signaturePower;
    this.activatePowerUp(sig);
    this.audio.playPowerUp();
    this.spawnBurst(
      this.playerX,
      this.playerY + 1.2,
      this.playerZ,
      POWERUP_METADATA[sig].accentHex,
      14
    );
    this.emitHud();
    return true;
  }

  private activatePowerUp(type: PowerUpType): void {
    const dur = getUpgradedDuration(type, this.upgrades);
    this.activePowerUps.set(type, { remaining: dur, duration: dur });
  }

  public returnToMenu(): void {
    this.resetWorld(true);
    this.phase = 'MENU';
    this.audio.stopMusic();
  }

  private resetWorld(menuSafeMode: boolean): void {
    for (const chunk of this.chunks) {
      this.envBuilder.recycleChunk(chunk);
      this.scene.remove(chunk.group);
    }
    this.chunks = [];
    this.envBuilder.resetSequence();

    for (const p of this.activeParticles) {
      p.mesh.visible = false;
      this.scene.remove(p.mesh);
      this.particlePool.push(p.mesh);
    }
    this.activeParticles = [];

    this.targetLane = 1;
    this.playerX = 0;
    this.playerY = 0;
    this.playerZ = 0;
    this.vy = 0;
    this.isGrounded = true;
    this.onZipline = false;
    this.inMinecart = false;
    this.activeSpecialTracker = 'NONE';
    this.slideTimer = 0;
    this.jumpBufferTimer = 0;
    this.slideBufferTimer = 0;
    this.speed = BASE_SPEED;
    this.distance = 0;
    this.score = 0;
    this.coins = 0;
    this.gems = 0;
    this.powerMeterCoins = 0;
    this.monsterThreat = 0.24;
    this.invulnTimer = 0;
    this.shakeTimer = 0;
    this.cameraTurnYaw = 0;
    this.gameOverTimer = 0;
    this.deathMode = 'COLLISION';
    this.deathReason = '';
    this.revivesUsed = 0;
    this.nearMissCount = 0;
    this.nearMissBanner = null;
    this.nearMissBannerTimer = 0;
    this.skillsUsedInRun = 0;
    this.specialSectionsInRun = 0;
    this.activePowerUps.clear();

    const startBiome = BIOME_CONFIG.JUNGLE_TEMPLE;
    (this.scene.background as THREE.Color).setHex(startBiome.skyHex);
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.setHex(startBiome.fogHex);
    fog.density = startBiome.fogDensity;

    this.player.reset();
    this.player.setCharacter(this.characterId);
    this.player.group.position.set(0, 0, 0);
    this.monster.group.position.set(0, 0, 3.9);

    this.nextChunkZ = 12;
    for (let i = 0; i < CHUNKS_AHEAD + 1; i++) {
      this.spawnNextChunk(menuSafeMode);
    }
    this.updateChunkTurnVisibility();

    this.camera.position.set(0, 4.55, 9.2);
    this.camera.lookAt(0, 1.15, -10);
  }

  private spawnNextChunk(safeMode: boolean): void {
    const difficulty = THREE.MathUtils.clamp(
      (this.speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED),
      0,
      1
    );
    const chunk = this.envBuilder.createChunk(this.nextChunkZ, difficulty, safeMode);
    this.scene.add(chunk.group);
    this.chunks.push(chunk);
    this.nextChunkZ -= CHUNK_LENGTH;
  }

  private findActiveTurnChunk(direction: 'LEFT' | 'RIGHT'): TrackChunk | undefined {
    const targetSpecial = direction === 'LEFT' ? 'TURN_LEFT' : 'TURN_RIGHT';
    for (const chunk of this.chunks) {
      if (chunk.special === targetSpecial && !chunk.turnCompleted && chunk.turnZ !== undefined) {
        const dist = this.playerZ - chunk.turnZ;
        if (dist <= 4.2 && dist >= -4.2) {
          return chunk;
        }
      }
    }
    return undefined;
  }

  private executeCornerTurn(chunk: TrackChunk): void {
    chunk.turnCompleted = true;
    this.specialSectionsInRun++;
    this.monsterThreat = Math.max(0.24, this.monsterThreat - 0.08);

    // Whip camera 90° around corner while advancing cleanly onto next runway
    this.cameraTurnYaw =
      chunk.special === 'TURN_LEFT' ? Math.PI * 0.44 : -Math.PI * 0.44;
    this.playerZ = chunk.zStart - CHUNK_LENGTH + 0.5;
    this.playerX = 0;
    this.targetLane = 1;
    this.invulnTimer = Math.max(this.invulnTimer, 0.35);

    this.audio.playLaneSwitch();
    this.triggerShake(0.16, 0.18);
    this.spawnBurst(this.playerX, 0.5, this.playerZ, 0xfbbf24, 10);
    this.updateChunkTurnVisibility();
  }

  public moveLeft(): void {
    if (this.phase !== 'PLAYING') return;
    const turnChunk = this.findActiveTurnChunk('LEFT');
    if (turnChunk) {
      this.executeCornerTurn(turnChunk);
      return;
    }
    if (this.targetLane > 0) {
      this.targetLane--;
      this.audio.playLaneSwitch();
    }
  }

  public moveRight(): void {
    if (this.phase !== 'PLAYING') return;
    const turnChunk = this.findActiveTurnChunk('RIGHT');
    if (turnChunk) {
      this.executeCornerTurn(turnChunk);
      return;
    }
    if (this.targetLane < 2) {
      this.targetLane++;
      this.audio.playLaneSwitch();
    }
  }

  public jump(): void {
    if (this.phase !== 'PLAYING' || this.onZipline) return;
    this.jumpBufferTimer = 0.14;
  }

  public slide(): void {
    if (this.phase !== 'PLAYING' || this.onZipline) return;
    if (!this.isGrounded && !this.inMinecart) {
      this.vy = Math.min(this.vy, -24);
      this.slideBufferTimer = 0.25;
      return;
    }
    if (this.slideTimer <= 0) {
      this.slideTimer = SLIDE_DURATION;
      this.audio.playSlide();
    }
  }

  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    const elapsed = this.clock.elapsedTime;

    if (this.phase === 'MENU') {
      this.updateMenuShowcase(dt, elapsed);
    } else if (this.phase === 'PLAYING') {
      this.updateGameplay(dt, elapsed);
    } else if (this.phase === 'GAME_OVER') {
      this.updateGameOverCamera(dt, elapsed);
    }

    this.updateParticles(dt);
    const curChunk = this.getCurrentChunk();
    const curBiome: BiomeType = curChunk ? curChunk.biome : 'JUNGLE_TEMPLE';
    this.effects?.update(dt, elapsed, this.playerZ, this.speed, curBiome);
    this.effects?.render();
    this.scheduleNextTick();
  };

  private updateAtmosphereForBiome(biome: BiomeType, dt: number): void {
    const cfg = BIOME_CONFIG[biome];
    _targetBgColor.setHex(cfg.skyHex);
    _targetFogColor.setHex(cfg.fogHex);

    if (this.graphicsSettings.nightHdri) {
      _targetBgColor.multiplyScalar(0.55);
      _targetFogColor.multiplyScalar(0.62);
    }

    const bg = this.scene.background as THREE.Color;
    bg.lerp(_targetBgColor, Math.min(1, dt * 2.2));

    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.lerp(_targetFogColor, Math.min(1, dt * 2.2));
    const fogMult = this.effects ? this.effects.getFogMultiplier() : 1.0;
    fog.density = THREE.MathUtils.damp(fog.density, cfg.fogDensity * fogMult, 2.2, dt);
  }

  private updateChunkTurnVisibility(): void {
    let blockedByTurn = false;
    for (const chunk of this.chunks) {
      chunk.group.visible = !blockedByTurn;
      if (
        (chunk.special === 'TURN_LEFT' || chunk.special === 'TURN_RIGHT') &&
        !chunk.turnCompleted
      ) {
        blockedByTurn = true;
      }
    }
  }

  private updateMenuShowcase(dt: number, elapsed: number): void {
    const demoSpeed = 13.5;
    this.playerZ -= demoSpeed * dt;
    this.distance += demoSpeed * dt;

    const waveLane = Math.sin(elapsed * 0.65) * 1.3;
    this.playerX = THREE.MathUtils.damp(this.playerX, waveLane, 6, dt);
    this.player.group.position.set(this.playerX, 0, this.playerZ);
    this.player.update(dt, demoSpeed, true, false, 0, waveLane - this.playerX, 0, false, false);
    this.player.updatePowerUpVisuals(new Set(), elapsed);

    // Temple Guardian visibly stalking right behind in showcase
    this.monster.update(dt, demoSpeed, this.playerX * 0.72, this.playerZ + 4.4, false);

    this.maintainChunks(true);
    this.animateEnvironmentProps(dt, elapsed);

    const camX = this.playerX + Math.sin(elapsed * 0.35) * 2.9;
    const camY = 3.25 + Math.sin(elapsed * 0.5) * 0.28;
    const camZ = this.playerZ + 7.2;
    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(this.playerX * 0.4, 1.35, this.playerZ - 9);

    this.updateSunShadowTarget();
  }

  private updateGameplay(dt: number, elapsed: number): void {
    if (this.nearMissBannerTimer > 0) {
      this.nearMissBannerTimer -= dt;
      if (this.nearMissBannerTimer <= 0) {
        this.nearMissBanner = null;
      }
    }

    const activeSet = new Set<PowerUpType>();
    for (const [type, state] of this.activePowerUps.entries()) {
      const next = state.remaining - dt;
      if (next <= 0) {
        this.activePowerUps.delete(type);
      } else {
        state.remaining = next;
        activeSet.add(type);
      }
    }
    this.player.updatePowerUpVisuals(activeSet, elapsed);

    const hasSpeedSurge = activeSet.has('SPEED');
    const hasSuperJump = activeSet.has('SUPER_JUMP');
    const hasMagnet = activeSet.has('MAGNET');
    const hasShield = activeSet.has('SHIELD');
    const multiplier = activeSet.has('GEM_MULTIPLIER') ? 2 : 1;

    this.speed = Math.min(MAX_SPEED, this.speed + SPEED_ACCEL_PER_SEC * dt);
    const currentChunk = this.getCurrentChunk();
    const currentBiome: BiomeType = currentChunk?.biome ?? 'JUNGLE_TEMPLE';
    this.updateAtmosphereForBiome(currentBiome, dt);

    const currentSpecial: SpecialSectionType = currentChunk?.special ?? 'NONE';
    if (
      (this.activeSpecialTracker === 'ZIPLINE' || this.activeSpecialTracker === 'MINECART') &&
      currentSpecial !== this.activeSpecialTracker
    ) {
      this.specialSectionsInRun++;
      this.monsterThreat = Math.max(0.24, this.monsterThreat - 0.07);
    }
    this.activeSpecialTracker = currentSpecial;

    const isZiplineChunk = currentSpecial === 'ZIPLINE';
    this.inMinecart = currentSpecial === 'MINECART';

    const effectiveSpeed = isZiplineChunk
      ? Math.max(this.speed * 1.24, 24)
      : this.inMinecart
        ? Math.max(this.speed * 1.15, 22)
        : hasSpeedSurge
          ? Math.min(MAX_SPEED + 10, this.speed * 1.42)
          : this.speed;

    const dz = effectiveSpeed * dt;
    this.playerZ -= dz;
    this.distance += dz;
    this.score += dz * 2.4 * multiplier;

    // Check missed 90-degree sharp turn!
    if (
      currentChunk &&
      (currentChunk.special === 'TURN_LEFT' || currentChunk.special === 'TURN_RIGHT') &&
      !currentChunk.turnCompleted &&
      this.playerZ < currentChunk.zStart - CHUNK_LENGTH * 0.76
    ) {
      this.triggerGameOver('PIT', 'Missed the sharp temple turn and plunged off the cliff');
      return;
    }

    const desiredX = LANE_POSITIONS[this.targetLane];
    const laneDelta = desiredX - this.playerX;
    const laneSwitchDamp = currentChunk?.isSlippery ? 10.5 : LANE_SWITCH_SPEED;
    this.playerX = THREE.MathUtils.damp(this.playerX, desiredX, laneSwitchDamp, dt);

    const wasGrounded = this.isGrounded;

    // Zipline transition & physics
    if (isZiplineChunk) {
      if (!this.onZipline) {
        this.onZipline = true;
        this.slideTimer = 0;
        this.audio.playJump();
      }
      this.playerY = THREE.MathUtils.damp(this.playerY, 2.35, 14, dt);
      this.vy = 0;
      this.isGrounded = false;
    } else {
      if (this.onZipline) {
        this.onZipline = false;
        this.vy = -4;
      }

      if (this.jumpBufferTimer > 0) {
        this.jumpBufferTimer -= dt;
        if (this.isGrounded) {
          this.vy = hasSuperJump ? SUPER_JUMP_VELOCITY : JUMP_VELOCITY;
          this.isGrounded = false;
          this.slideTimer = 0;
          this.jumpBufferTimer = 0;
          this.audio.playJump();
        }
      }

      if (this.slideBufferTimer > 0) {
        this.slideBufferTimer -= dt;
        if (this.isGrounded) {
          this.slideTimer = SLIDE_DURATION;
          this.slideBufferTimer = 0;
          this.audio.playSlide();
        }
      }

      if (this.slideTimer > 0) {
        this.slideTimer = Math.max(0, this.slideTimer - dt);
      }

      const overPit = this.isOverPit(this.playerX, this.playerZ);

      if (!this.isGrounded || overPit) {
        this.vy += GRAVITY * dt;
        this.playerY += this.vy * dt;

        if (!overPit && this.playerY <= 0) {
          this.playerY = 0;
          this.vy = 0;
          this.isGrounded = true;
        }

        if (overPit && this.playerY < -2.1) {
          this.triggerGameOver('PIT', 'Plunged into a perilous temple chasm');
          return;
        }
      }
    }

    if (!wasGrounded && this.isGrounded && !this.onZipline) {
      this.player.triggerLanding();
      this.spawnBurst(this.playerX, 0.08, this.playerZ, 0xa8a29e, 5);
      this.audio.playFootstep(currentBiome === 'WATERFALL_CLIFFS' ? 'wood' : 'stone');
    }

    this.player.group.position.set(this.playerX, this.playerY, this.playerZ);

    const isSliding = this.slideTimer > 0 && (this.isGrounded || this.inMinecart) && !this.onZipline;
    const step = this.player.update(
      dt,
      effectiveSpeed,
      this.isGrounded,
      isSliding,
      this.vy,
      laneDelta,
      this.playerY,
      this.onZipline,
      this.inMinecart
    );
    if (step && !this.onZipline && !this.inMinecart) {
      this.audio.playFootstep(currentBiome === 'WATERFALL_CLIFFS' ? 'wood' : 'stone');
    }

    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    this.monsterThreat = Math.max(0.24, this.monsterThreat - dt * 0.045);

    // Keep Giant Temple Guardian continuously visible behind the explorer!
    const monsterDist = this.onZipline
      ? 5.8
      : THREE.MathUtils.lerp(3.9, 1.9, this.monsterThreat);
    this.monster.update(
      dt,
      effectiveSpeed,
      this.playerX * 0.72,
      this.playerZ + monsterDist,
      this.monsterThreat > 0.65
    );

    this.maintainChunks(false);
    this.animateEnvironmentProps(dt, elapsed);

    const playerBottom = this.playerY;
    const playerTop =
      this.playerY + (isSliding ? PLAYER_SLIDE_HEIGHT : PLAYER_STAND_HEIGHT);

    for (const chunk of this.chunks) {
      if (!chunk.group.visible) continue;

      // Animate collapsing wooden bridge planks
      for (const plank of chunk.collapsingPlanks) {
        const plankWorldZ = chunk.zStart + plank.position.z;
        if (this.playerZ - plankWorldZ < 9.5) {
          plank.position.y -= dt * 5.2;
          plank.rotation.x += dt * 1.1;
        }
      }

      for (const obs of chunk.obstacles) {
        const dynBounds = this.updateAndGetObstacleBounds(obs, chunk.zStart, dt, elapsed);

        if (obs.hitProcessed || obs.isPit) continue;

        const obsZ = obs.worldZ;
        if (Math.abs(this.playerZ - obsZ) < obs.halfDepth + PLAYER_COLLISION_RADIUS) {
          const dx = Math.abs(this.playerX - dynBounds.obsX);

          if (dx < obs.halfWidth + PLAYER_COLLISION_RADIUS * 0.72) {
            if (playerTop > dynBounds.minY + 0.08 && playerBottom < dynBounds.maxY - 0.08) {
              obs.hitProcessed = true;

              if (this.invulnTimer > 0) continue;

              if (hasSpeedSurge) {
                obs.mesh.visible = false;
                this.score += 60 * multiplier;
                this.spawnBurst(dynBounds.obsX, 1.0, obsZ, 0xfb7185, 10);
                this.triggerShake(0.18, 0.25);
                this.audio.playCollision();
                continue;
              }

              if (hasShield) {
                this.activePowerUps.delete('SHIELD');
                this.invulnTimer = 0.9;
                obs.mesh.visible = false;
                this.spawnBurst(this.playerX, this.playerY + 1.1, this.playerZ, 0x06b6d4, 14);
                this.triggerShake(0.24, 0.32);
                this.audio.playShieldBreak();
                continue;
              }

              // Stumble & Monster Surge when clipping outer edge or first mistake!
              const canStumble =
                obs.type !== 'LOW_ARCH' &&
                obs.type !== 'ZIPLINE_HAZARD' &&
                this.monsterThreat < 0.65 &&
                dx > obs.halfWidth * 0.45;

              if (canStumble) {
                this.monsterThreat = Math.min(0.95, this.monsterThreat + 0.56);
                this.invulnTimer = 0.7;
                this.speed = Math.max(BASE_SPEED, this.speed * 0.84);
                this.player.triggerStumble();
                this.monster.triggerRoar();
                this.triggerShake(0.32, 0.38);
                this.audio.playCollision();
                this.audio.playMonsterRoar();
              } else {
                const reasonMap: Record<string, string> = {
                  FALLEN_PILLAR: 'Crashed into a fallen temple pillar',
                  WOODEN_BARRIER: 'Smashed into a wooden barricade',
                  ROLLING_BOULDER: 'Crushed by a rolling temple boulder',
                  SPIKED_LOG: 'Run down by a spiked timber roller',
                  SPINNING_SPIKES: 'Impaled by a spinning spike cylinder',
                  SWINGING_AXE: 'Struck by a swinging execution axe',
                  MOVING_WALL: 'Crushed by a sliding stone monolith',
                  FALLING_PILLAR: 'Flattened by a collapsing temple pillar',
                  FIRE_TRAP: 'Scorched by an ancient fire grate',
                  FIRE_STATUE: 'Blasted by a fire-breathing idol statue',
                  MOVING_BLADE: 'Struck by a swinging pendulum blade',
                  SAW_WHEEL: 'Sliced by a temple saw-blade wheel',
                  LOW_ARCH: 'Failed to duck beneath a low stone beam',
                  HANGING_CAGE: 'Collided with a suspended iron cage',
                  ZIPLINE_HAZARD: 'Struck a suspended canyon fire cage',
                  MINECART_BARRIER: 'Wrecked against a railway barricade',
                };
                this.monsterThreat = 1.0;
                this.monster.triggerRoar();
                this.triggerGameOver(
                  'COLLISION',
                  reasonMap[obs.type] ?? 'Caught by the Temple Guardian'
                );
                return;
              }
            }
          }
        } else if (
          !obs.nearMissAwarded &&
          this.playerZ < obsZ - obs.halfDepth - 0.35
        ) {
          obs.nearMissAwarded = true;
          const dx = Math.abs(this.playerX - dynBounds.obsX);
          if (dx < obs.halfWidth + 1.15) {
            this.nearMissCount++;
            const bonus = 50 * multiplier;
            this.score += bonus;
            this.nearMissBanner = `NEAR MISS! +${bonus}`;
            this.nearMissBannerTimer = 1.1;
            this.monsterThreat = Math.max(0.24, this.monsterThreat - 0.06);
            this.triggerShake(0.12, 0.14);
            this.audio.playLaneSwitch();
          }
        }
      }

      for (const col of chunk.collectibles) {
        if (col.collected) continue;

        col.mesh.rotation.y += dt * 3.2;

        if (hasMagnet && (col.kind === 'COIN' || col.kind === 'GEM')) {
          const distSq =
            Math.pow(col.worldX - this.playerX, 2) +
            Math.pow(col.worldY - (this.playerY + 1.0), 2) +
            Math.pow(col.worldZ - this.playerZ, 2);
          if (distSq < 140) {
            col.magnetized = true;
          }
        }

        if (col.magnetized) {
          const pullRate = 14.5;
          col.worldX = THREE.MathUtils.damp(col.worldX, this.playerX, pullRate, dt);
          col.worldY = THREE.MathUtils.damp(col.worldY, this.playerY + 0.95, pullRate, dt);
          col.worldZ = THREE.MathUtils.damp(col.worldZ, this.playerZ, pullRate, dt);
          col.mesh.position.set(col.worldX, col.worldY, col.worldZ - chunk.zStart);
        }

        const dx = Math.abs(col.worldX - this.playerX);
        const dzCol = Math.abs(col.worldZ - this.playerZ);
        const dy = Math.abs(col.worldY - (this.playerY + 0.95));

        if (dx < 0.98 && dzCol < 1.08 && dy < 1.35) {
          col.collected = true;
          col.mesh.visible = false;

          if (col.kind === 'COIN') {
            this.coins += 1;
            this.powerMeterCoins = Math.min(POWER_METER_COINS_REQUIRED, this.powerMeterCoins + 1);
            this.score += 15 * multiplier;
            this.audio.playCoin();
            this.spawnBurst(col.worldX, col.worldY, col.worldZ, 0xfbbf24, 5);
          } else if (col.kind === 'GEM') {
            this.gems += multiplier;
            this.score += 100 * multiplier;
            this.audio.playGem();
            this.spawnBurst(col.worldX, col.worldY, col.worldZ, 0x10b981, 9);
          } else if (col.kind === 'POWERUP' && col.powerUpType) {
            const meta = POWERUP_METADATA[col.powerUpType];
            this.activatePowerUp(col.powerUpType);
            this.score += 75 * multiplier;
            this.audio.playPowerUp();
            this.spawnBurst(col.worldX, col.worldY, col.worldZ, meta.accentHex, 12);
          }
        }
      }
    }

    const baseFov =
      hasSpeedSurge || this.onZipline || this.inMinecart
        ? 72
        : 62 + ((effectiveSpeed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED)) * 7;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, baseFov, 7, dt);
    this.camera.updateProjectionMatrix();

    this.cameraTurnYaw = THREE.MathUtils.damp(this.cameraTurnYaw, 0, 8.5, dt);

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      if (this.settings.cameraShake) {
        const mag = this.shakeIntensity * (this.shakeTimer / 0.35);
        shakeX = (Math.random() - 0.5) * mag;
        shakeY = (Math.random() - 0.5) * mag;
      }
    }

    const camDist = 9.2;
    const camOffX = Math.sin(this.cameraTurnYaw) * camDist;
    const camOffZ = Math.cos(this.cameraTurnYaw) * camDist;

    _camTargetPos.set(
      this.playerX * 0.72 + camOffX + shakeX,
      4.55 + this.playerY * 0.52 + shakeY,
      this.playerZ + camOffZ
    );
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, 12, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, 10, dt);
    this.camera.position.z = _camTargetPos.z;

    _camLookAt.set(
      this.playerX * 0.42,
      1.15 + this.playerY * 0.45,
      this.playerZ - 10
    );
    this.camera.lookAt(_camLookAt);
    this.camera.rotation.z = THREE.MathUtils.damp(
      this.camera.rotation.z,
      -laneDelta * 0.032,
      10,
      dt
    );

    this.updateSunShadowTarget();

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.05) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private updateAndGetObstacleBounds(
    obs: ObstacleInstance,
    chunkZStart: number,
    dt: number,
    elapsed: number
  ): { obsX: number; minY: number; maxY: number } {
    let obsX = obs.mesh.position.x;
    let minY = obs.minY;
    let maxY = obs.maxY;

    if (obs.type === 'ROLLING_BOULDER' || obs.type === 'SPIKED_LOG') {
      obs.mesh.position.z += obs.moveSpeedZ * dt;
      obs.worldZ = chunkZStart + obs.mesh.position.z;
      if (obs.boulderMesh) {
        obs.boulderMesh.rotation.x += obs.moveSpeedZ * dt * 1.1;
      }
    } else if (obs.type === 'SPINNING_SPIKES' && obs.boulderMesh) {
      obs.boulderMesh.rotation.x += dt * 6.5;
    } else if (obs.type === 'MOVING_BLADE' && obs.bladeMesh) {
      obsX = Math.sin(elapsed * obs.oscSpeed + obs.oscPhase) * (LANE_POSITIONS[2] * 1.05);
      obs.bladeMesh.position.x = obsX;
      obs.bladeMesh.rotation.z += dt * 8.5;
    } else if (obs.type === 'SAW_WHEEL' && obs.bladeMesh) {
      obsX = Math.sin(elapsed * obs.oscSpeed + obs.oscPhase) * (LANE_POSITIONS[2] * 1.0);
      obs.bladeMesh.position.x = obsX;
      obs.bladeMesh.rotation.x -= dt * 12;
    } else if (obs.type === 'SWINGING_AXE' && obs.axePivot) {
      const swingAngle = Math.sin(elapsed * obs.oscSpeed + obs.oscPhase) * 1.05;
      obs.axePivot.rotation.z = swingAngle;
      obsX = Math.sin(swingAngle) * 3.1;
      const axeCenterY = 4.0 - Math.cos(swingAngle) * 3.1;
      minY = Math.max(0, axeCenterY - 0.55);
      maxY = axeCenterY + 0.55;
    } else if (obs.type === 'MOVING_WALL' && obs.wallMesh) {
      obsX = Math.sin(elapsed * obs.oscSpeed + obs.oscPhase) * (LANE_POSITIONS[2] * 0.92);
      obs.wallMesh.position.x = obsX;
    } else if (obs.type === 'FALLING_PILLAR' && obs.fallingMesh) {
      if (this.playerZ - obs.worldZ < 20 && (obs.dropProgress ?? 0) < 1) {
        const prev = obs.dropProgress ?? 0;
        const next = Math.min(1, prev + dt * 2.3);
        obs.dropProgress = next;
        obs.fallingMesh.position.y = 7.5 * (1 - next * next);
        if (next >= 1 && prev < 1) {
          this.triggerShake(0.18, 0.22);
          this.spawnBurst(obsX, 0.2, obs.worldZ, 0x78716c, 8);
        }
      }
    } else if ((obs.type === 'FIRE_TRAP' || obs.type === 'FIRE_STATUE') && obs.flameMesh) {
      const pulse = 0.86 + Math.sin(elapsed * 17 + obs.oscPhase) * 0.18;
      obs.flameMesh.scale.set(1, pulse, 1);
    } else if (obs.type === 'ZIPLINE_HAZARD' && obs.flameMesh) {
      obs.flameMesh.rotation.y += dt * 3.5;
    }

    return { obsX, minY, maxY };
  }

  private triggerGameOver(mode: 'COLLISION' | 'PIT', reason: string): void {
    this.phase = 'GAME_OVER';
    this.deathMode = mode;
    this.deathReason = reason;
    this.gameOverTimer = 0;
    this.player.triggerDeath(mode);
    this.triggerShake(0.45, 0.6);
    this.audio.stopMusic();
    this.audio.playCollision();
    this.audio.playMonsterRoar();
    this.audio.playGameOver();

    this.spawnBurst(this.playerX, this.playerY + 1.0, this.playerZ, 0xef4444, 16);
    this.callbacks.onGameOver(this.buildSnapshot());
  }

  private updateGameOverCamera(dt: number, _elapsed: number): void {
    this.gameOverTimer += dt;

    if (this.deathMode === 'PIT') {
      this.vy += GRAVITY * dt;
      this.playerY = Math.max(-11, this.playerY + this.vy * dt);
      this.player.group.position.set(this.playerX, this.playerY, this.playerZ);
    }

    this.player.update(dt, 0, true, false, 0, 0, this.playerY, false, false);
    this.monster.update(dt, 14, this.playerX, this.playerZ + 1.65, true);

    const angle = this.gameOverTimer * 0.65;
    const radius = 5.8;
    const camX = this.playerX + Math.sin(angle) * radius;
    const camZ = this.playerZ + Math.cos(angle) * radius;
    const camY = Math.max(1.8, 3.6 + this.playerY * 0.4);

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camX, 4.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camY, 4.5, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camZ, 4.5, dt);
    this.camera.lookAt(this.playerX, Math.max(-3, this.playerY + 1.0), this.playerZ);
  }

  private isOverPit(x: number, z: number): boolean {
    for (const chunk of this.chunks) {
      if (!chunk.group.visible) continue;
      for (const obs of chunk.obstacles) {
        if (obs.isPit && Math.abs(z - obs.worldZ) < obs.halfDepth) {
          if (obs.pitLane === undefined) return true;
          const laneCenter = LANE_POSITIONS[obs.pitLane];
          if (Math.abs(x - laneCenter) < obs.halfWidth) return true;
        }
      }
    }
    return false;
  }

  private getCurrentChunk(): TrackChunk | undefined {
    for (const chunk of this.chunks) {
      if (this.playerZ <= chunk.zStart && this.playerZ >= chunk.zStart - CHUNK_LENGTH) {
        return chunk;
      }
    }
    return undefined;
  }

  private maintainChunks(safeMode: boolean): void {
    while (this.nextChunkZ > this.playerZ - CHUNKS_AHEAD * CHUNK_LENGTH) {
      this.spawnNextChunk(safeMode);
    }

    while (
      this.chunks.length > 0 &&
      this.chunks[0].zStart - CHUNK_LENGTH > this.playerZ + CHUNKS_BEHIND * CHUNK_LENGTH
    ) {
      const old = this.chunks.shift()!;
      this.envBuilder.recycleChunk(old);
      this.scene.remove(old.group);
    }

    this.updateChunkTurnVisibility();
  }

  private animateEnvironmentProps(dt: number, elapsed: number): void {
    this.textures.waterfall.offset.y -= dt * 1.65;
    for (const chunk of this.chunks) {
      if (!chunk.group.visible) continue;
      for (const torch of chunk.torches) {
        const flicker = 0.85 + Math.sin(elapsed * 18 + torch.position.z) * 0.2;
        torch.scale.set(1, flicker, 1);
      }
    }
  }

  private updateSunShadowTarget(): void {
    this.dirLight.position.set(14, 24, this.playerZ + 12);
    this.dirLight.target.position.set(0, 0, this.playerZ - 12);
    this.dirLight.target.updateMatrixWorld();
  }

  private triggerShake(duration: number, intensity: number): void {
    this.shakeTimer = duration;
    this.shakeIntensity = intensity;
  }

  private spawnBurst(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    count: number
  ): void {
    for (let i = 0; i < count; i++) {
      let mesh = this.particlePool.pop();
      if (!mesh) {
        const mat = new THREE.MeshBasicMaterial({ color: colorHex });
        mesh = new THREE.Mesh(this.particleGeo, mat);
      } else {
        (mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
      }

      mesh.position.set(x, y, z);
      mesh.scale.setScalar(1);
      mesh.visible = true;
      this.scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 4.5;
      this.activeParticles.push({
        mesh,
        vx: Math.cos(angle) * spd,
        vy: 2.0 + Math.random() * 4.5,
        vz: Math.sin(angle) * spd,
        life: 0.45,
        maxLife: 0.45,
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.activeParticles.length - 1; i >= 0; i--) {
      const p = this.activeParticles[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        this.scene.remove(p.mesh);
        this.particlePool.push(p.mesh);
        this.activeParticles.splice(i, 1);
        continue;
      }
      p.vy -= 14 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 8;
      p.mesh.rotation.y += dt * 8;
      p.mesh.scale.setScalar(p.life / p.maxLife);
    }
  }

  private getTurnPrompt(): 'LEFT' | 'RIGHT' | null {
    for (const chunk of this.chunks) {
      if (
        (chunk.special === 'TURN_LEFT' || chunk.special === 'TURN_RIGHT') &&
        !chunk.turnCompleted &&
        chunk.turnZ !== undefined
      ) {
        const dist = this.playerZ - chunk.turnZ;
        if (dist <= 15.5 && dist >= -4.0) {
          return chunk.special === 'TURN_LEFT' ? 'LEFT' : 'RIGHT';
        }
      }
    }
    return null;
  }

  private buildSnapshot(): HudSnapshot {
    const activePowerUps: ActivePowerUp[] = [];
    for (const [type, state] of this.activePowerUps.entries()) {
      activePowerUps.push({
        type,
        remaining: state.remaining,
        duration: state.duration,
      });
    }

    const cur = this.getCurrentChunk();
    const biome: BiomeType = cur ? cur.biome : 'JUNGLE_TEMPLE';
    const biomeLabel = BIOME_CONFIG[biome].label;
    const reviveCost = Math.pow(2, this.revivesUsed + 1);

    const monsterStatusLabel =
      this.monsterThreat < 0.4
        ? 'Safe Distance'
        : this.monsterThreat < 0.72
          ? 'Closing In'
          : 'Right Behind!';

    return {
      score: Math.floor(this.score),
      distance: Math.floor(this.distance),
      coins: this.coins,
      gems: this.gems,
      speed: Math.round(this.speed),
      multiplier: this.activePowerUps.has('GEM_MULTIPLIER') ? 2 : 1,
      monsterProximity: this.monsterThreat,
      monsterStatusLabel,
      powerMeter: Math.round((this.powerMeterCoins / POWER_METER_COINS_REQUIRED) * 100),
      powerMeterReady: this.powerMeterCoins >= POWER_METER_COINS_REQUIRED,
      onZipline: this.onZipline,
      inMinecart: this.inMinecart,
      turnPrompt: this.getTurnPrompt(),
      nearMissCount: this.nearMissCount,
      nearMissBanner: this.nearMissBanner,
      biome,
      biomeLabel,
      activePowerUps,
      deathReason: this.deathReason,
      reviveCost,
      canRevive: this.revivesUsed < 3,
      skillsUsedInRun: this.skillsUsedInRun,
      specialSectionsInRun: this.specialSectionsInRun,
    };
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate(this.buildSnapshot());
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    if (this.renderer?.domElement) {
      this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
      this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
    }

    this.audio.dispose();

    for (const chunk of this.chunks) {
      this.envBuilder.recycleChunk(chunk);
    }
    this.chunks = [];

    this.player?.dispose();
    this.monster?.dispose();
    this.envBuilder?.dispose();
    this.particleGeo?.dispose();

    for (const m of this.particlePool) {
      (m.material as THREE.Material).dispose();
    }
    for (const p of this.activeParticles) {
      (p.mesh.material as THREE.Material).dispose();
    }

    this.effects?.dispose();
    if (this.materials) disposeMaterialLibrary(this.materials);
    if (this.textures) disposeProceduralTextures(this.textures);

    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement.parentNode === this.container) {
        this.container.removeChild(this.renderer.domElement);
      }
    }
  }
}

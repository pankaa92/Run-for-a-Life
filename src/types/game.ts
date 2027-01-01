export type GamePhase = 'LOADING' | 'MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type CharacterId = 'jack' | 'elena' | 'kaito' | 'zara';

export type PowerUpType =
  | 'MAGNET'
  | 'SHIELD'
  | 'SPEED'
  | 'SUPER_JUMP'
  | 'GEM_MULTIPLIER';

export type ObstacleType =
  | 'FALLEN_PILLAR'
  | 'WOODEN_BARRIER'
  | 'ROLLING_BOULDER'
  | 'SPIKED_LOG'
  | 'SPINNING_SPIKES'
  | 'SWINGING_AXE'
  | 'MOVING_WALL'
  | 'FALLING_PILLAR'
  | 'FIRE_TRAP'
  | 'FIRE_STATUE'
  | 'COLLAPSING_BRIDGE'
  | 'BROKEN_BRIDGE'
  | 'DEEP_HOLE'
  | 'MOVING_BLADE'
  | 'SAW_WHEEL'
  | 'LOW_ARCH'
  | 'HANGING_CAGE'
  | 'COLLAPSED_LANE'
  | 'ZIPLINE_HAZARD'
  | 'MINECART_BARRIER';

export type BiomeType =
  | 'JUNGLE_TEMPLE'
  | 'LAVA_KINGDOM'
  | 'DARK_TEMPLE'
  | 'WATERFALL_CLIFFS'
  | 'UNDERGROUND_MINE';

export type SpecialSectionType = 'NONE' | 'ZIPLINE' | 'MINECART' | 'TURN_LEFT' | 'TURN_RIGHT';

export interface CharacterDef {
  id: CharacterId;
  name: string;
  title: string;
  description: string;
  signaturePower: PowerUpType;
  unlockCostType: 'FREE' | 'COINS' | 'GEMS';
  unlockCost: number;
  primaryColor: string;
  accentColor: string;
}

export interface UpgradeLevels {
  MAGNET: number;
  SHIELD: number;
  SPEED: number;
  SUPER_JUMP: number;
  GEM_MULTIPLIER: number;
}

export interface HighScoreRecord {
  score: number;
  distance: number;
  coins: number;
  characterId: CharacterId;
  date: string;
}

export interface MissionProgress {
  distanceSingleRun: number;
  totalCoinsCollected: number;
  totalNearMisses: number;
  totalSkillsUsed: number;
  specialSectionsCleared: number;
  claimedMissionIds: string[];
}

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  target: number;
  metric: keyof Omit<MissionProgress, 'claimedMissionIds'>;
  rewardType: 'COINS' | 'GEMS';
  rewardAmount: number;
}

export interface PlayerProgress {
  bestScore: number;
  bestDistance: number;
  walletCoins: number;
  walletGems: number;
  totalCoins: number;
  totalGems: number;
  runsPlayed: number;
  selectedCharacter: CharacterId;
  unlockedCharacters: CharacterId[];
  upgrades: UpgradeLevels;
  highScores: HighScoreRecord[];
  missions: MissionProgress;
}

export interface ActivePowerUp {
  type: PowerUpType;
  remaining: number;
  duration: number;
}

export interface HudSnapshot {
  score: number;
  distance: number;
  coins: number;
  gems: number;
  speed: number;
  multiplier: number;
  monsterProximity: number; // 0 (far) to 1 (right on heels)
  monsterStatusLabel: string;
  powerMeter: number; // 0 to 100
  powerMeterReady: boolean;
  onZipline: boolean;
  inMinecart: boolean;
  turnPrompt: 'LEFT' | 'RIGHT' | null;
  nearMissCount: number;
  nearMissBanner: string | null;
  biome: BiomeType;
  biomeLabel: string;
  activePowerUps: ActivePowerUp[];
  deathReason?: string;
  reviveCost: number;
  canRevive: boolean;
  skillsUsedInRun: number;
  specialSectionsInRun: number;
}

export interface GameSettings {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicVolume: number;
  sfxVolume: number;
  showTouchControls: boolean;
  cameraShake: boolean;
}

export interface PowerUpMeta {
  id: PowerUpType;
  label: string;
  shortLabel: string;
  description: string;
  color: string;
  accentHex: number;
  duration: number;
}

export type GraphicsPresetId = 'balanced' | 'nightSteam' | 'wetRuins' | 'custom';

export interface GraphicsSettings {
  preset: GraphicsPresetId;
  // Core 12 Graphics Effects
  proceduralNoise: boolean;
  normalMaps: boolean;
  roughnessMap: boolean;
  ambientOcclusion: boolean;
  hdri: boolean;
  softShadows: boolean;
  planarReflection: boolean;
  subsurfaceScattering: boolean;
  particles: boolean;
  volumetricLight: boolean;
  motionBlur: boolean;
  colorGrade: boolean;
  // Stack-specific Effects (Night Steam & Wet Ruins)
  highPolyGeometry: boolean;
  nightHdri: boolean;
  practicalLights: boolean;
  volumetricSteam: boolean;
  rainParticles: boolean;
  wetReflections: boolean;
  bloom: boolean;
  volumetricFog: boolean;
  // Tuning Sliders (0..1)
  bloomStrength: number;
  colorGradeStrength: number;
  rainIntensity: number;
}


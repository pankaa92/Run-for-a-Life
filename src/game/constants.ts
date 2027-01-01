import {
  BiomeType,
  CharacterDef,
  CharacterId,
  GameSettings,
  GraphicsPresetId,
  GraphicsSettings,
  MissionDef,
  PlayerProgress,
  PowerUpMeta,
  PowerUpType,
  UpgradeLevels,
} from '../types/game';

export const LANE_WIDTH = 2.55;
export const LANE_POSITIONS = [-LANE_WIDTH, 0, LANE_WIDTH] as const;
export const TRACK_WIDTH = 8.4;
export const CHUNK_LENGTH = 24;
export const CHUNKS_AHEAD = 5;
export const CHUNKS_BEHIND = 2;

export const BASE_SPEED = 17.5;
export const MAX_SPEED = 40.0;
export const SPEED_ACCEL_PER_SEC = 0.25;

export const GRAVITY = -43.0;
export const JUMP_VELOCITY = 15.4;
export const SUPER_JUMP_VELOCITY = 20.2;

export const SLIDE_DURATION = 0.72;
export const LANE_SWITCH_SPEED = 16.0;

export const PLAYER_COLLISION_RADIUS = 0.4;
export const PLAYER_STAND_HEIGHT = 1.75;
export const PLAYER_SLIDE_HEIGHT = 0.72;

export const POWER_METER_COINS_REQUIRED = 16;
export const MAX_UPGRADE_LEVEL = 5;

export const BIOME_CONFIG: Record<
  BiomeType,
  { label: string; skyHex: number; fogHex: number; fogDensity: number }
> = {
  JUNGLE_TEMPLE: {
    label: 'Ancient Jungle Temple',
    skyHex: 0x0b1f18,
    fogHex: 0x0b1f18,
    fogDensity: 0.0145,
  },
  LAVA_KINGDOM: {
    label: 'Lava Kingdom',
    skyHex: 0x240c08,
    fogHex: 0x290e09,
    fogDensity: 0.016,
  },
  DARK_TEMPLE: {
    label: 'Dark Temple',
    skyHex: 0x080a12,
    fogHex: 0x090c16,
    fogDensity: 0.019,
  },
  WATERFALL_CLIFFS: {
    label: 'Waterfall Cliffs',
    skyHex: 0x0a1c26,
    fogHex: 0x0c222e,
    fogDensity: 0.015,
  },
  UNDERGROUND_MINE: {
    label: 'Underground Mine',
    skyHex: 0x140e0a,
    fogHex: 0x18110c,
    fogDensity: 0.0185,
  },
};

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  jack: {
    id: 'jack',
    name: 'Jack Sterling',
    title: 'Relic Explorer',
    description:
      'Rugged expeditionist wearing a weathered khaki vest, wide-brim hat, leather pack, and crimson trail scarf.',
    signaturePower: 'SHIELD',
    unlockCostType: 'FREE',
    unlockCost: 0,
    primaryColor: '#1E564B',
    accentColor: '#F59E0B',
  },
  elena: {
    id: 'elena',
    name: 'Elena Vance',
    title: 'Crimson Trailblazer',
    description:
      'Fearless ruin climber in a fitted crimson expedition jacket with braided ponytail and brass grapple gear.',
    signaturePower: 'MAGNET',
    unlockCostType: 'COINS',
    unlockCost: 150,
    primaryColor: '#9F1239',
    accentColor: '#FBBF24',
  },
  kaito: {
    id: 'kaito',
    name: 'Kaito Sato',
    title: 'Shadow Stalker',
    description:
      'Swift temple scout clad in midnight indigo armor, woven kasa hat, and twin relic scabbards.',
    signaturePower: 'SPEED',
    unlockCostType: 'COINS',
    unlockCost: 350,
    primaryColor: '#1E1B4B',
    accentColor: '#38BDF8',
  },
  zara: {
    id: 'zara',
    name: 'Zara Thorne',
    title: 'Sunlit Guardian',
    description:
      'Ancient scholar in gilded ivory robes, emerald relic amulet, and flowing expedition cloak.',
    signaturePower: 'SUPER_JUMP',
    unlockCostType: 'GEMS',
    unlockCost: 8,
    primaryColor: '#B45309',
    accentColor: '#10B981',
  },
};

export const CHARACTER_ORDER: CharacterId[] = ['jack', 'elena', 'kaito', 'zara'];

export const POWERUP_METADATA: Record<PowerUpType, PowerUpMeta> = {
  MAGNET: {
    id: 'MAGNET',
    label: 'Coin Magnet',
    shortLabel: 'Magnet',
    description: 'Pulls nearby coins and emerald gems straight to you.',
    color: '#F59E0B',
    accentHex: 0xf59e0b,
    duration: 10,
  },
  SHIELD: {
    id: 'SHIELD',
    label: 'Aegis Shield',
    shortLabel: 'Shield',
    description: 'Absorbs one lethal trap or obstacle hit before shattering.',
    color: '#06B6D4',
    accentHex: 0x06b6d4,
    duration: 14,
  },
  SPEED: {
    id: 'SPEED',
    label: 'Solar Surge',
    shortLabel: 'Surge',
    description: 'Surges forward at blazing speed and smashes barriers.',
    color: '#FB7185',
    accentHex: 0xfb7185,
    duration: 6.5,
  },
  SUPER_JUMP: {
    id: 'SUPER_JUMP',
    label: 'Sky Leap',
    shortLabel: 'Jump',
    description: 'Boosts jump arc to clear wide chasms and tall hazards.',
    color: '#10B981',
    accentHex: 0x10b981,
    duration: 11,
  },
  GEM_MULTIPLIER: {
    id: 'GEM_MULTIPLIER',
    label: '2x Relic Boost',
    shortLabel: '2x Boost',
    description: 'Doubles all coin, gem, and distance points.',
    color: '#A855F7',
    accentHex: 0xa855f7,
    duration: 12,
  },
};

export const MISSIONS: MissionDef[] = [
  {
    id: 'm_dist_500',
    title: 'Temple Survivor',
    description: 'Run 500 meters in a single expedition.',
    target: 500,
    metric: 'distanceSingleRun',
    rewardType: 'COINS',
    rewardAmount: 120,
  },
  {
    id: 'm_coins_150',
    title: 'Relic Collector',
    description: 'Collect 150 gold coins across all runs.',
    target: 150,
    metric: 'totalCoinsCollected',
    rewardType: 'COINS',
    rewardAmount: 180,
  },
  {
    id: 'm_nearmiss_6',
    title: 'Edge Dancer',
    description: 'Pull off 6 narrow near-misses past deadly hazards.',
    target: 6,
    metric: 'totalNearMisses',
    rewardType: 'GEMS',
    rewardAmount: 3,
  },
  {
    id: 'm_special_4',
    title: 'Thrill Seeker',
    description: 'Clear 4 zipline, minecart, or sharp turn gauntlets.',
    target: 4,
    metric: 'specialSectionsCleared',
    rewardType: 'GEMS',
    rewardAmount: 4,
  },
  {
    id: 'm_skills_5',
    title: 'Relic Awakened',
    description: 'Activate your runner signature skill 5 times.',
    target: 5,
    metric: 'totalSkillsUsed',
    rewardType: 'COINS',
    rewardAmount: 250,
  },
  {
    id: 'm_dist_1500',
    title: 'Master of Ruins',
    description: 'Reach 1,500 meters in a single run.',
    target: 1500,
    metric: 'distanceSingleRun',
    rewardType: 'GEMS',
    rewardAmount: 6,
  },
];

export function getUpgradedDuration(type: PowerUpType, upgrades: UpgradeLevels): number {
  const base = POWERUP_METADATA[type].duration;
  const lvl = upgrades[type] ?? 0;
  return base + lvl * 2.2;
}

export function getUpgradeCost(currentLevel: number): number {
  return 100 + currentLevel * 120;
}

export const DEFAULT_SETTINGS: GameSettings = {
  musicEnabled: true,
  sfxEnabled: true,
  musicVolume: 0.45,
  sfxVolume: 0.75,
  showTouchControls: false,
  cameraShake: true,
};

export const DEFAULT_PROGRESS: PlayerProgress = {
  bestScore: 0,
  bestDistance: 0,
  walletCoins: 0,
  walletGems: 4,
  totalCoins: 0,
  totalGems: 0,
  runsPlayed: 0,
  selectedCharacter: 'jack',
  unlockedCharacters: ['jack'],
  upgrades: {
    MAGNET: 0,
    SHIELD: 0,
    SPEED: 0,
    SUPER_JUMP: 0,
    GEM_MULTIPLIER: 0,
  },
  highScores: [],
  missions: {
    distanceSingleRun: 0,
    totalCoinsCollected: 0,
    totalNearMisses: 0,
    totalSkillsUsed: 0,
    specialSectionsCleared: 0,
    claimedMissionIds: [],
  },
};

export const SETTINGS_STORAGE_KEY = 'run_for_a_life_settings_v3';
export const PROGRESS_STORAGE_KEY = 'run_for_a_life_progress_v3';
export const GRAPHICS_STORAGE_KEY = 'run_for_a_life_graphics_v1';

export const GRAPHICS_PRESETS: Record<
  Exclude<GraphicsPresetId, 'custom'>,
  { name: string; subtitle: string; settings: GraphicsSettings }
> = {
  balanced: {
    name: 'Balanced',
    subtitle: 'Fast startup & crisp PBR materials',
    settings: {
      preset: 'balanced',
      proceduralNoise: true,
      normalMaps: true,
      roughnessMap: true,
      ambientOcclusion: true,
      hdri: true,
      softShadows: true,
      planarReflection: false,
      subsurfaceScattering: false,
      particles: true,
      volumetricLight: false,
      motionBlur: false,
      colorGrade: false,
      highPolyGeometry: false,
      nightHdri: false,
      practicalLights: false,
      volumetricSteam: false,
      rainParticles: false,
      wetReflections: false,
      bloom: false,
      volumetricFog: false,
      bloomStrength: 0.45,
      colorGradeStrength: 0.55,
      rainIntensity: 0.65,
    },
  },
  nightSteam: {
    name: 'Night Steam',
    subtitle: '8-stage atmospheric night stack',
    settings: {
      preset: 'nightSteam',
      proceduralNoise: true,
      normalMaps: true,
      roughnessMap: true,
      ambientOcclusion: true,
      hdri: true,
      softShadows: true,
      planarReflection: true,
      subsurfaceScattering: true,
      particles: true,
      volumetricLight: true,
      motionBlur: true,
      colorGrade: true,
      highPolyGeometry: true,
      nightHdri: true,
      practicalLights: true,
      volumetricSteam: true,
      rainParticles: true,
      wetReflections: true,
      bloom: true,
      volumetricFog: true,
      bloomStrength: 0.58,
      colorGradeStrength: 0.72,
      rainIntensity: 0.75,
    },
  },
  wetRuins: {
    name: 'Wet Ruins',
    subtitle: '6-stage rain-soaked temple stack',
    settings: {
      preset: 'wetRuins',
      proceduralNoise: true,
      normalMaps: true,
      roughnessMap: true,
      ambientOcclusion: true,
      hdri: true,
      softShadows: true,
      planarReflection: true,
      subsurfaceScattering: true,
      particles: true,
      volumetricLight: true,
      motionBlur: false,
      colorGrade: true,
      highPolyGeometry: true,
      nightHdri: false,
      practicalLights: true,
      volumetricSteam: false,
      rainParticles: true,
      wetReflections: true,
      bloom: true,
      volumetricFog: true,
      bloomStrength: 0.52,
      colorGradeStrength: 0.65,
      rainIntensity: 0.85,
    },
  },
};

export const DEFAULT_GRAPHICS_SETTINGS: GraphicsSettings = {
  ...GRAPHICS_PRESETS.balanced.settings,
};


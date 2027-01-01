/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { CharactersModal } from './components/CharactersModal';
import { GameHUD } from './components/GameHUD';
import { GameOverModal } from './components/GameOverModal';
import { GraphicsPanel } from './components/GraphicsPanel';
import { HighScoresModal } from './components/HighScoresModal';
import { HowToPlayModal } from './components/HowToPlayModal';
import { LoadingScreen } from './components/LoadingScreen';
import { MainMenu } from './components/MainMenu';
import { MissionsModal } from './components/MissionsModal';
import { PauseModal } from './components/PauseModal';
import { SettingsModal } from './components/SettingsModal';
import { WebGLFallback } from './components/WebGLFallback';
import {
  CHARACTERS,
  DEFAULT_GRAPHICS_SETTINGS,
  DEFAULT_PROGRESS,
  DEFAULT_SETTINGS,
  GRAPHICS_STORAGE_KEY,
  MAX_UPGRADE_LEVEL,
  MISSIONS,
  PROGRESS_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
  getUpgradeCost,
} from './game/constants';
import { GameEngine } from './game/GameEngine';
import {
  CharacterId,
  GamePhase,
  GameSettings,
  GraphicsSettings,
  HighScoreRecord,
  HudSnapshot,
  PlayerProgress,
  PowerUpType,
} from './types/game';

const INITIAL_HUD: HudSnapshot = {
  score: 0,
  distance: 0,
  coins: 0,
  gems: 0,
  speed: 17,
  multiplier: 1,
  monsterProximity: 0.24,
  monsterStatusLabel: 'Safe Distance',
  powerMeter: 0,
  powerMeterReady: false,
  onZipline: false,
  inMinecart: false,
  turnPrompt: null,
  nearMissCount: 0,
  nearMissBanner: null,
  biome: 'JUNGLE_TEMPLE',
  biomeLabel: 'Ancient Jungle Temple',
  activePowerUps: [],
  reviveCost: 2,
  canRevive: true,
  skillsUsedInRun: 0,
  specialSectionsInRun: 0,
};

function loadStoredSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadStoredGraphics(): GraphicsSettings {
  try {
    const raw = localStorage.getItem(GRAPHICS_STORAGE_KEY);
    if (!raw) return DEFAULT_GRAPHICS_SETTINGS;
    return { ...DEFAULT_GRAPHICS_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_GRAPHICS_SETTINGS;
  }
}

function loadStoredProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      upgrades: { ...DEFAULT_PROGRESS.upgrades, ...(parsed.upgrades || {}) },
      unlockedCharacters: Array.isArray(parsed.unlockedCharacters)
        ? parsed.unlockedCharacters
        : DEFAULT_PROGRESS.unlockedCharacters,
      highScores: Array.isArray(parsed.highScores)
        ? parsed.highScores
        : DEFAULT_PROGRESS.highScores,
      missions: {
        ...DEFAULT_PROGRESS.missions,
        ...(parsed.missions || {}),
        claimedMissionIds: Array.isArray(parsed.missions?.claimedMissionIds)
          ? parsed.missions.claimedMissionIds
          : DEFAULT_PROGRESS.missions.claimedMissionIds,
      },
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [phase, setPhase] = useState<GamePhase>('LOADING');
  const [loadProgress, setLoadProgress] = useState(10);
  const [loadStage, setLoadStage] = useState('Initializing 3D temple engine...');
  const [webGLError, setWebGLError] = useState<string | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [gameOverSummary, setGameOverSummary] = useState<HudSnapshot>(INITIAL_HUD);
  const [isNewBest, setIsNewBest] = useState(false);

  const [settings, setSettings] = useState<GameSettings>(() => loadStoredSettings());
  const [graphicsSettings, setGraphicsSettings] = useState<GraphicsSettings>(() =>
    loadStoredGraphics()
  );
  const [progress, setProgress] = useState<PlayerProgress>(() => loadStoredProgress());

  const [characterDrawerTab, setCharacterDrawerTab] = useState<'CHARACTERS' | 'UPGRADES' | null>(null);
  const [showMissions, setShowMissions] = useState(false);
  const [showHighScores, setShowHighScores] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showGraphics, setShowGraphics] = useState(false);
  const [showAbout, setShowAbout] = useState(false);

  const phaseRef = useRef<GamePhase>(phase);
  phaseRef.current = phase;
  const progressRef = useRef<PlayerProgress>(progress);
  progressRef.current = progress;
  const runCreditedRef = useRef(false);
  const creditedTotalsRef = useRef({
    coins: 0,
    gems: 0,
    nearMisses: 0,
    skills: 0,
    specials: 0,
    runTimestamp: '',
  });

  const swipeOriginRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const lastTapTimeRef = useRef<number>(0);

  const saveProgress = useCallback((next: PlayerProgress) => {
    setProgress(next);
    progressRef.current = next;
    engineRef.current?.setCharacterAndUpgrades(next.selectedCharacter, next.upgrades);
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const engine = new GameEngine(
      container,
      settings,
      graphicsSettings,
      progress.selectedCharacter,
      progress.upgrades,
      {
        onHudUpdate: (snapshot) => {
          setHud(snapshot);
        },
        onGameOver: (summary) => {
          setGameOverSummary(summary);
          setPhase('GAME_OVER');

          const prev = progressRef.current;
          const beatBest = summary.score > prev.bestScore;
          setIsNewBest(beatBest);

          const isFirstStopInRun = !runCreditedRef.current;
          if (isFirstStopInRun) {
            runCreditedRef.current = true;
            creditedTotalsRef.current.runTimestamp = new Date().toLocaleDateString();
          }

          const deltaCoins = Math.max(0, summary.coins - creditedTotalsRef.current.coins);
          const deltaGems = Math.max(0, summary.gems - creditedTotalsRef.current.gems);
          const deltaNearMisses = Math.max(
            0,
            summary.nearMissCount - creditedTotalsRef.current.nearMisses
          );
          const deltaSkills = Math.max(
            0,
            summary.skillsUsedInRun - creditedTotalsRef.current.skills
          );
          const deltaSpecials = Math.max(
            0,
            summary.specialSectionsInRun - creditedTotalsRef.current.specials
          );

          creditedTotalsRef.current.coins += deltaCoins;
          creditedTotalsRef.current.gems += deltaGems;
          creditedTotalsRef.current.nearMisses += deltaNearMisses;
          creditedTotalsRef.current.skills += deltaSkills;
          creditedTotalsRef.current.specials += deltaSpecials;

          const newRecord: HighScoreRecord = {
            score: summary.score,
            distance: summary.distance,
            coins: summary.coins,
            characterId: prev.selectedCharacter,
            date: creditedTotalsRef.current.runTimestamp,
          };

          const updatedScores = [...(prev.highScores || []), newRecord]
            .sort((a, b) => b.score - a.score)
            .slice(0, 5);

          saveProgress({
            ...prev,
            bestScore: Math.max(prev.bestScore, summary.score),
            bestDistance: Math.max(prev.bestDistance, summary.distance),
            walletCoins: prev.walletCoins + deltaCoins,
            walletGems: prev.walletGems + deltaGems,
            totalCoins: prev.totalCoins + deltaCoins,
            totalGems: prev.totalGems + deltaGems,
            runsPlayed: prev.runsPlayed + (isFirstStopInRun ? 1 : 0),
            highScores: updatedScores,
            missions: {
              ...prev.missions,
              distanceSingleRun: Math.max(
                prev.missions.distanceSingleRun,
                summary.distance
              ),
              totalCoinsCollected: prev.missions.totalCoinsCollected + deltaCoins,
              totalNearMisses: prev.missions.totalNearMisses + deltaNearMisses,
              totalSkillsUsed: prev.missions.totalSkillsUsed + deltaSkills,
              specialSectionsCleared: prev.missions.specialSectionsCleared + deltaSpecials,
            },
          });
        },
        onLoadProgress: (percent, stage) => {
          setLoadProgress(percent);
          setLoadStage(stage);
        },
        onReady: () => {
          setPhase('MENU');
        },
        onWebGLError: (reason) => {
          setWebGLError(reason);
          setPhase('MENU');
        },
      }
    );

    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSettingsChange = useCallback((next: GameSettings) => {
    setSettings(next);
    engineRef.current?.applySettings(next);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }, []);

  const handleGraphicsChange = useCallback((next: GraphicsSettings) => {
    setGraphicsSettings(next);
    engineRef.current?.applyGraphicsSettings(next);
    try {
      localStorage.setItem(GRAPHICS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }, []);

  const handleResetHighScore = useCallback(() => {
    saveProgress(DEFAULT_PROGRESS);
  }, [saveProgress]);

  const handleSelectCharacter = useCallback(
    (id: CharacterId) => {
      const prev = progressRef.current;
      if (!prev.unlockedCharacters.includes(id)) return;
      saveProgress({ ...prev, selectedCharacter: id });
    },
    [saveProgress]
  );

  const handleUnlockCharacter = useCallback(
    (id: CharacterId) => {
      const prev = progressRef.current;
      const def = CHARACTERS[id];
      if (prev.unlockedCharacters.includes(id)) return;

      if (def.unlockCostType === 'COINS') {
        if (prev.walletCoins < def.unlockCost) return;
        saveProgress({
          ...prev,
          walletCoins: prev.walletCoins - def.unlockCost,
          unlockedCharacters: [...prev.unlockedCharacters, id],
          selectedCharacter: id,
        });
      } else if (def.unlockCostType === 'GEMS') {
        if (prev.walletGems < def.unlockCost) return;
        saveProgress({
          ...prev,
          walletGems: prev.walletGems - def.unlockCost,
          unlockedCharacters: [...prev.unlockedCharacters, id],
          selectedCharacter: id,
        });
      }
      engineRef.current?.audio.playPowerUp();
    },
    [saveProgress]
  );

  const handleUpgradePower = useCallback(
    (type: PowerUpType) => {
      const prev = progressRef.current;
      const lvl = prev.upgrades[type] ?? 0;
      if (lvl >= MAX_UPGRADE_LEVEL) return;
      const cost = getUpgradeCost(lvl);
      if (prev.walletCoins < cost) return;

      saveProgress({
        ...prev,
        walletCoins: prev.walletCoins - cost,
        upgrades: { ...prev.upgrades, [type]: lvl + 1 },
      });
      engineRef.current?.audio.playPowerUp();
    },
    [saveProgress]
  );

  const handleClaimMission = useCallback(
    (missionId: string) => {
      const prev = progressRef.current;
      const def = MISSIONS.find((m) => m.id === missionId);
      if (!def) return;
      if (prev.missions.claimedMissionIds.includes(missionId)) return;
      if ((prev.missions[def.metric] ?? 0) < def.target) return;

      saveProgress({
        ...prev,
        walletCoins:
          def.rewardType === 'COINS' ? prev.walletCoins + def.rewardAmount : prev.walletCoins,
        walletGems:
          def.rewardType === 'GEMS' ? prev.walletGems + def.rewardAmount : prev.walletGems,
        missions: {
          ...prev.missions,
          claimedMissionIds: [...prev.missions.claimedMissionIds, missionId],
        },
      });
      engineRef.current?.audio.playPowerUp();
    },
    [saveProgress]
  );

  const handlePlay = useCallback(() => {
    setCharacterDrawerTab(null);
    setShowMissions(false);
    setShowHighScores(false);
    setShowHowToPlay(false);
    setShowSettings(false);
    setShowGraphics(false);
    setShowAbout(false);
    setIsNewBest(false);
    runCreditedRef.current = false;
    creditedTotalsRef.current = {
      coins: 0,
      gems: 0,
      nearMisses: 0,
      skills: 0,
      specials: 0,
      runTimestamp: '',
    };
    setHud(INITIAL_HUD);
    setPhase('PLAYING');
    engineRef.current?.startNewRun();
  }, []);

  const handleSaveMe = useCallback(() => {
    const prev = progressRef.current;
    const cost = gameOverSummary.reviveCost;
    if (!gameOverSummary.canRevive || prev.walletGems < cost) return;

    saveProgress({
      ...prev,
      walletGems: prev.walletGems - cost,
    });
    setPhase('PLAYING');
    engineRef.current?.revivePlayer();
  }, [gameOverSummary.canRevive, gameOverSummary.reviveCost, saveProgress]);

  const handlePause = useCallback(() => {
    if (phaseRef.current !== 'PLAYING') return;
    setPhase('PAUSED');
    engineRef.current?.setPhase('PAUSED');
  }, []);

  const handleResume = useCallback(() => {
    if (phaseRef.current !== 'PAUSED') return;
    setShowSettings(false);
    setShowGraphics(false);
    setPhase('PLAYING');
    engineRef.current?.setPhase('PLAYING');
  }, []);

  const handleReturnToMenu = useCallback(() => {
    setShowSettings(false);
    setShowGraphics(false);
    setShowHowToPlay(false);
    setShowMissions(false);
    setShowHighScores(false);
    setShowAbout(false);
    setCharacterDrawerTab(null);
    setPhase('MENU');
    engineRef.current?.returnToMenu();
  }, []);

  // Desktop keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;

      if (e.code === 'Escape') {
        if (characterDrawerTab) {
          setCharacterDrawerTab(null);
          return;
        }
        if (showMissions) {
          setShowMissions(false);
          return;
        }
        if (showHighScores) {
          setShowHighScores(false);
          return;
        }
        if (showGraphics) {
          setShowGraphics(false);
          return;
        }
        if (showSettings) {
          setShowSettings(false);
          return;
        }
        if (showHowToPlay) {
          setShowHowToPlay(false);
          return;
        }
        if (showAbout) {
          setShowAbout(false);
          return;
        }
        if (phaseRef.current === 'PLAYING') {
          handlePause();
        } else if (phaseRef.current === 'PAUSED') {
          handleResume();
        }
        return;
      }

      if (phaseRef.current !== 'PLAYING') return;

      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          e.preventDefault();
          engineRef.current?.moveLeft();
          break;
        case 'ArrowRight':
        case 'KeyD':
          e.preventDefault();
          engineRef.current?.moveRight();
          break;
        case 'Space':
        case 'ArrowUp':
        case 'KeyW':
          e.preventDefault();
          engineRef.current?.jump();
          break;
        case 'ArrowDown':
        case 'KeyS':
          e.preventDefault();
          engineRef.current?.slide();
          break;
        case 'KeyE':
        case 'ShiftLeft':
        case 'ShiftRight':
          e.preventDefault();
          engineRef.current?.activateSignaturePower();
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    characterDrawerTab,
    handlePause,
    handleResume,
    showAbout,
    showGraphics,
    showHighScores,
    showHowToPlay,
    showMissions,
    showSettings,
  ]);

  // Mobile swipe + double-tap activation
  const onTouchStart = useCallback((e: React.TouchEvent) => {
    if (phaseRef.current !== 'PLAYING' || e.touches.length === 0) return;
    const now = performance.now();
    if (now - lastTapTimeRef.current < 260) {
      engineRef.current?.activateSignaturePower();
      lastTapTimeRef.current = 0;
    } else {
      lastTapTimeRef.current = now;
    }

    const t = e.touches[0];
    swipeOriginRef.current = { x: t.clientX, y: t.clientY, active: true };
  }, []);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    if (
      phaseRef.current !== 'PLAYING' ||
      !swipeOriginRef.current.active ||
      e.touches.length === 0
    ) {
      return;
    }

    const t = e.touches[0];
    const dx = t.clientX - swipeOriginRef.current.x;
    const dy = t.clientY - swipeOriginRef.current.y;
    const threshold = 28;

    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    swipeOriginRef.current.active = false;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) engineRef.current?.moveLeft();
      else engineRef.current?.moveRight();
    } else {
      if (dy < 0) engineRef.current?.jump();
      else engineRef.current?.slide();
    }
  }, []);

  const onTouchEnd = useCallback(() => {
    swipeOriginRef.current.active = false;
  }, []);

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#080d0b]"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      <div
        ref={canvasMountRef}
        className="absolute inset-0 h-full w-full"
        aria-label="3D Temple Runner Viewport"
      />

      {webGLError && <WebGLFallback reason={webGLError} />}

      {!webGLError && phase === 'LOADING' && (
        <LoadingScreen progress={loadProgress} stage={loadStage} />
      )}

      {!webGLError && phase === 'MENU' && (
        <MainMenu
          progress={progress}
          onPlay={handlePlay}
          onOpenCharacters={() => setCharacterDrawerTab('CHARACTERS')}
          onOpenUpgrades={() => setCharacterDrawerTab('UPGRADES')}
          onOpenMissions={() => setShowMissions(true)}
          onOpenHighScores={() => setShowHighScores(true)}
          onOpenHowToPlay={() => setShowHowToPlay(true)}
          onOpenSettings={() => setShowSettings(true)}
          onOpenGraphics={() => setShowGraphics(true)}
          onOpenAbout={() => setShowAbout(true)}
        />
      )}

      {!webGLError && phase === 'PLAYING' && (
        <GameHUD
          hud={hud}
          characterId={progress.selectedCharacter}
          showTouchControls={settings.showTouchControls}
          onPause={handlePause}
          onOpenGraphics={() => setShowGraphics((v) => !v)}
          onActivateSkill={() => engineRef.current?.activateSignaturePower()}
          onMoveLeft={() => engineRef.current?.moveLeft()}
          onMoveRight={() => engineRef.current?.moveRight()}
          onJump={() => engineRef.current?.jump()}
          onSlide={() => engineRef.current?.slide()}
        />
      )}

      {!webGLError && phase === 'PAUSED' && (
        <PauseModal
          onResume={handleResume}
          onRestart={handlePlay}
          onGraphics={() => setShowGraphics(true)}
          onSettings={() => setShowSettings(true)}
          onMainMenu={handleReturnToMenu}
        />
      )}

      {!webGLError && phase === 'GAME_OVER' && (
        <GameOverModal
          summary={gameOverSummary}
          bestScore={progress.bestScore}
          walletGems={progress.walletGems}
          isNewBest={isNewBest}
          onSaveMe={handleSaveMe}
          onRestart={handlePlay}
          onMainMenu={handleReturnToMenu}
        />
      )}

      {characterDrawerTab && (
        <CharactersModal
          initialTab={characterDrawerTab}
          progress={progress}
          onSelectCharacter={handleSelectCharacter}
          onUnlockCharacter={handleUnlockCharacter}
          onUpgradePower={handleUpgradePower}
          onClose={() => setCharacterDrawerTab(null)}
        />
      )}

      {showMissions && (
        <MissionsModal
          progress={progress}
          onClaimMission={handleClaimMission}
          onClose={() => setShowMissions(false)}
        />
      )}

      {showHighScores && (
        <HighScoresModal
          progress={progress}
          onClose={() => setShowHighScores(false)}
        />
      )}

      {showHowToPlay && (
        <HowToPlayModal onClose={() => setShowHowToPlay(false)} />
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          onChange={handleSettingsChange}
          onResetHighScore={handleResetHighScore}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showGraphics && (
        <GraphicsPanel
          settings={graphicsSettings}
          onChange={handleGraphicsChange}
          onClose={() => setShowGraphics(false)}
        />
      )}

      {showAbout && <AboutModal onClose={() => setShowAbout(false)} />}
    </div>
  );
}

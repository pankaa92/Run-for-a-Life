import React from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Coins,
  Gem,
  Info,
  Play,
  Settings,
  Sparkles,
  Target,
  Trophy,
  User,
} from 'lucide-react';
import { CHARACTERS, MISSIONS, POWERUP_METADATA } from '../game/constants';
import { PlayerProgress } from '../types/game';

interface MainMenuProps {
  progress: PlayerProgress;
  onPlay: () => void;
  onOpenCharacters: () => void;
  onOpenUpgrades: () => void;
  onOpenMissions: () => void;
  onOpenHighScores: () => void;
  onOpenHowToPlay: () => void;
  onOpenSettings: () => void;
  onOpenGraphics: () => void;
  onOpenAbout: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  progress,
  onPlay,
  onOpenCharacters,
  onOpenUpgrades,
  onOpenMissions,
  onOpenHighScores,
  onOpenHowToPlay,
  onOpenSettings,
  onOpenGraphics,
  onOpenAbout,
}) => {
  const activeChar = CHARACTERS[progress.selectedCharacter];
  const sigPower = POWERUP_METADATA[activeChar.signaturePower];

  const claimableMissions = MISSIONS.filter((m) => {
    const val = progress.missions[m.metric] ?? 0;
    return val >= m.target && !progress.missions.claimedMissionIds.includes(m.id);
  }).length;

  return (
    <div className="pointer-events-auto fixed inset-0 z-20 flex flex-col justify-between bg-gradient-to-t from-[#080d0b]/92 via-[#080d0b]/18 to-[#080d0b]/75 p-5 sm:p-9">
      {/* Top Row: Brand & Persistent Currency / High Score */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-500/35 bg-[#0e1915]/95">
            <svg width="24" height="24" viewBox="0 0 36 36" fill="none" aria-hidden="true">
              <path
                d="M18 3L31 11V25L18 33L5 25V11L18 3Z"
                stroke="#F59E0B"
                strokeWidth="2.4"
              />
              <path d="M18 10L24 18L18 26L12 18L18 10Z" fill="#06B6D4" />
            </svg>
          </div>
          <div>
            <span className="font-display text-lg font-bold tracking-wide text-white">
              Run for a Life
            </span>
            <p className="text-xs text-slate-300/85">Ancient Temple Expedition Runner</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-4 rounded-xl border border-white/12 bg-[#0c1512]/92 px-4 py-2.5">
            <div className="flex items-center gap-1.5">
              <Coins className="h-4 w-4 text-amber-400" />
              <span className="font-mono-num text-sm font-bold text-white">
                {progress.walletCoins.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Gem className="h-4 w-4 text-emerald-400" />
              <span className="font-mono-num text-sm font-bold text-white">
                {progress.walletGems.toLocaleString()}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenHighScores}
            className="cursor-pointer rounded-xl border border-white/12 bg-[#0c1512]/92 px-4 py-2 text-right transition-colors hover:border-amber-400/50"
          >
            <div className="flex items-center justify-end gap-1.5 text-[11px] font-medium text-amber-400">
              <Trophy className="h-3.5 w-3.5" />
              <span>Best Score</span>
            </div>
            <div className="font-mono-num text-base font-bold text-white">
              {progress.bestScore.toLocaleString()}
            </div>
          </button>
        </div>
      </div>

      {/* Bottom Focal Action Dock (Unobstructed Center 3D Runner & Guardian Showcase) */}
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center text-center">
        <h1 className="font-display text-balance text-4xl font-bold tracking-tight text-white sm:text-6xl">
          Run for a Life
        </h1>
        <p className="mt-2 text-xs text-slate-200/90 sm:text-sm">
          Active Runner: <span className="font-semibold text-amber-300">{activeChar.name}</span>
          <span className="mx-2 text-slate-400">·</span>
          <span>Relic Skill: {sigPower.label}</span>
        </p>

        <div className="mt-5 flex w-full max-w-2xl flex-col items-center gap-3">
          <button
            type="button"
            onClick={onPlay}
            className="flex min-h-[54px] w-full max-w-md cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-amber-500 px-6 py-3.5 font-display text-xl font-bold text-slate-950 transition-transform duration-150 hover:bg-amber-400 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            <Play className="h-5 w-5 fill-current" />
            <span className="whitespace-nowrap">Run Now</span>
          </button>

          <div className="flex w-full flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onOpenCharacters}
              className="flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#0e1915]/92 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-amber-400/50 hover:bg-[#15241f]"
            >
              <User className="h-4 w-4 text-amber-400" />
              <span className="whitespace-nowrap">Runners</span>
            </button>

            <button
              type="button"
              onClick={onOpenMissions}
              className="flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#0e1915]/92 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-amber-400/50 hover:bg-[#15241f]"
            >
              <Target className="h-4 w-4 text-rose-400" />
              <span className="whitespace-nowrap">
                Missions{claimableMissions > 0 ? ` (${claimableMissions})` : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenUpgrades}
              className="flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#0e1915]/92 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-emerald-400/50 hover:bg-[#15241f]"
            >
              <ArrowUpRight className="h-4 w-4 text-emerald-400" />
              <span className="whitespace-nowrap">Upgrades</span>
            </button>

            <button
              type="button"
              onClick={onOpenHighScores}
              className="flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#0e1915]/92 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-amber-400/50 hover:bg-[#15241f]"
            >
              <Trophy className="h-4 w-4 text-amber-400" />
              <span className="whitespace-nowrap">Scores</span>
            </button>

            <button
              type="button"
              onClick={onOpenHowToPlay}
              className="flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#0e1915]/92 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-cyan-400/50 hover:bg-[#15241f]"
            >
              <BookOpen className="h-4 w-4 text-cyan-400" />
              <span className="whitespace-nowrap">Guide</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#0e1915]/92 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-white/35 hover:bg-[#15241f]"
            >
              <Settings className="h-4 w-4 text-slate-300" />
              <span className="whitespace-nowrap">Settings</span>
            </button>

            <button
              type="button"
              onClick={onOpenGraphics}
              className="flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-500/35 bg-[#0e1915]/92 px-3.5 py-2 text-xs font-semibold text-amber-200 transition-colors hover:border-amber-400 hover:bg-[#15241f]"
            >
              <Sparkles className="h-4 w-4 text-amber-400" />
              <span className="whitespace-nowrap">Graphics</span>
            </button>

            <button
              type="button"
              onClick={onOpenAbout}
              className="flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#0e1915]/92 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-cyan-400/50 hover:bg-[#15241f]"
            >
              <Info className="h-4 w-4 text-cyan-400" />
              <span className="whitespace-nowrap">About</span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-300/80">
          <span className="font-mono-num">Runs: {progress.runsPlayed}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">
            Best Distance: {progress.bestDistance.toLocaleString()} m
          </span>
        </div>
      </div>
    </div>
  );
};

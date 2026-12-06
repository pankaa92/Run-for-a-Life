import React from 'react';
import {
  Coins,
  Gem,
  HeartPulse,
  Home,
  RotateCcw,
  Route,
  Trophy,
} from 'lucide-react';
import { HudSnapshot } from '../types/game';

interface GameOverModalProps {
  summary: HudSnapshot;
  bestScore: number;
  walletGems: number;
  isNewBest: boolean;
  onSaveMe: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  summary,
  bestScore,
  walletGems,
  isNewBest,
  onSaveMe,
  onRestart,
  onMainMenu,
}) => {
  const canAffordRevive = summary.canRevive && walletGems >= summary.reviveCost;

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#060a08]/72 p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0e1714]/96 p-6 shadow-2xl sm:p-7">
        <div className="text-center">
          <h2 className="font-display text-3xl font-bold text-white">Run Ended</h2>
          <p className="mt-1.5 text-sm text-rose-300">
            {summary.deathReason || 'Caught by the Temple Guardian'}
          </p>
        </div>

        <div className="mt-5 rounded-xl border border-amber-500/25 bg-[#121f1b] p-4 text-center">
          <div className="text-xs font-medium text-slate-300">
            Final Score{isNewBest ? ' · New Best Record' : ''}
          </div>
          <div className="font-mono-num mt-1 text-4xl font-bold text-amber-400">
            {summary.score.toLocaleString()}
          </div>
          {summary.nearMissCount > 0 && (
            <div className="mt-1 text-[11px] text-cyan-300">
              <span className="font-mono-num font-bold">{summary.nearMissCount}</span> Near-Miss
              Dodges Recorded
            </div>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-white/10 bg-[#121f1b] p-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Route className="h-3.5 w-3.5 text-cyan-400" />
              <span>Total Distance</span>
            </div>
            <div className="font-mono-num mt-1 text-lg font-bold text-white">
              {summary.distance.toLocaleString()} m
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#121f1b] p-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Trophy className="h-3.5 w-3.5 text-amber-400" />
              <span>Best Score</span>
            </div>
            <div className="font-mono-num mt-1 text-lg font-bold text-white">
              {bestScore.toLocaleString()}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#121f1b] p-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Coins className="h-3.5 w-3.5 text-amber-400" />
              <span>Coins Earned</span>
            </div>
            <div className="font-mono-num mt-1 text-lg font-bold text-white">
              +{summary.coins.toLocaleString()}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#121f1b] p-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Gem className="h-3.5 w-3.5 text-emerald-400" />
              <span>Gems Earned</span>
            </div>
            <div className="font-mono-num mt-1 text-lg font-bold text-white">
              +{summary.gems.toLocaleString()}
            </div>
          </div>
        </div>

        {summary.canRevive && (
          <button
            type="button"
            disabled={!canAffordRevive}
            onClick={onSaveMe}
            className={`mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 font-display text-base font-bold transition-colors ${
              canAffordRevive
                ? 'cursor-pointer bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                : 'cursor-not-allowed border border-white/10 bg-[#13201c] text-slate-500'
            }`}
          >
            <HeartPulse className="h-5 w-5" />
            <span>Save Me · {summary.reviveCost}</span>
            <Gem className="h-4 w-4" />
            <span className="font-mono-num text-xs opacity-80">
              (Wallet: {walletGems})
            </span>
          </button>
        )}

        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onRestart}
            className="flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 font-display text-base font-bold text-slate-950 transition-colors hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <RotateCcw className="h-4 w-4" />
            <span className="whitespace-nowrap">Play Again</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#13201c] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1a2b26]"
          >
            <Home className="h-4 w-4" />
            <span className="whitespace-nowrap">Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};

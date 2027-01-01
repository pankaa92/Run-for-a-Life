import React from 'react';
import { Home, Play, RotateCcw, Settings, Sparkles } from 'lucide-react';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onGraphics: () => void;
  onSettings: () => void;
  onMainMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestart,
  onGraphics,
  onSettings,
  onMainMenu,
}) => {
  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#060a08]/80 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#0e1714] p-6 shadow-2xl">
        <h2 className="font-display text-center text-2xl font-bold text-white">
          Run Paused
        </h2>
        <p className="mt-1 text-center text-sm text-slate-400">
          Catch your breath before the temple claims you.
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={onResume}
            className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 font-display text-base font-bold text-slate-950 transition-colors hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Resume</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#13201c] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1a2b26]"
          >
            <RotateCcw className="h-4 w-4 text-cyan-400" />
            <span>Restart Run</span>
          </button>

          <button
            type="button"
            onClick={onGraphics}
            className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-500/35 bg-[#13201c] px-5 py-2.5 text-sm font-semibold text-amber-200 transition-colors hover:bg-[#1a2b26]"
          >
            <Sparkles className="h-4 w-4 text-amber-400" />
            <span>Graphics &amp; FX</span>
          </button>

          <button
            type="button"
            onClick={onSettings}
            className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#13201c] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1a2b26]"
          >
            <Settings className="h-4 w-4 text-amber-400" />
            <span>Settings</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/10 bg-transparent px-5 py-2.5 text-sm font-semibold text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
          >
            <Home className="h-4 w-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};

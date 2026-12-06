import React from 'react';
import { Coins, Route, Trophy, X } from 'lucide-react';
import { CHARACTERS } from '../game/constants';
import { PlayerProgress } from '../types/game';

interface HighScoresModalProps {
  progress: PlayerProgress;
  onClose: () => void;
}

export const HighScoresModal: React.FC<HighScoresModalProps> = ({ progress, onClose }) => {
  const records = [...(progress.highScores || [])].sort((a, b) => b.score - a.score);

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#060a08]/78 p-4">
      <div className="flex max-h-[88vh] w-full max-w-lg flex-col rounded-2xl border border-white/15 bg-[#0c1512] shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-amber-400" />
            <h2 className="font-display text-xl font-bold text-white">High Scores</h2>
          </div>

          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-[#14221d] text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-white/10 bg-[#101c18] p-3 text-center">
              <div className="text-[11px] text-slate-400">Best Score</div>
              <div className="font-mono-num mt-1 text-lg font-bold text-amber-400">
                {progress.bestScore.toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#101c18] p-3 text-center">
              <div className="text-[11px] text-slate-400">Best Distance</div>
              <div className="font-mono-num mt-1 text-lg font-bold text-cyan-400">
                {progress.bestDistance.toLocaleString()} m
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#101c18] p-3 text-center">
              <div className="text-[11px] text-slate-400">Total Runs</div>
              <div className="font-mono-num mt-1 text-lg font-bold text-white">
                {progress.runsPlayed.toLocaleString()}
              </div>
            </div>
          </div>

          <h3 className="mt-5 font-display text-sm font-bold text-slate-200">
            Top Local Expeditions
          </h3>

          {records.length === 0 ? (
            <div className="mt-3 rounded-xl border border-white/10 bg-[#101c18] p-6 text-center text-xs text-slate-400">
              Complete your first run to record a score on the temple leaderboard.
            </div>
          ) : (
            <div className="mt-3 space-y-2.5">
              {records.map((rec, idx) => {
                const char = CHARACTERS[rec.characterId] ?? CHARACTERS.jack;
                return (
                  <div
                    key={`${rec.date}-${idx}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#101c18] px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`font-mono-num text-sm font-bold ${
                          idx === 0
                            ? 'text-amber-400'
                            : idx === 1
                              ? 'text-slate-200'
                              : idx === 2
                                ? 'text-amber-600'
                                : 'text-slate-400'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <div>
                        <div className="text-sm font-semibold text-white">{char.name}</div>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-400">
                          <span className="font-mono-num flex items-center gap-1">
                            <Route className="h-3 w-3 text-cyan-400" />
                            {rec.distance.toLocaleString()} m
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num flex items-center gap-1">
                            <Coins className="h-3 w-3 text-amber-400" />
                            {rec.coins.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-mono-num text-base font-bold text-amber-300">
                        {rec.score.toLocaleString()}
                      </div>
                      <div className="text-[11px] text-slate-500">{rec.date}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
